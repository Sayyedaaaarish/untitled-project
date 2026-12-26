/**
 * JSON handling for AI output.
 *
 * Everything here is pure: no environment variables, no network, no clock.
 * That keeps the parts that decide whether a model answer is usable
 * testable on their own.
 *
 * The rules it enforces exist because of a real failure: a provider that
 * answers with JSON in roughly the right shape, but with the wrong types or
 * with only part of the object, used to reach the screen as if it were a
 * finished result.
 */

export type JsonSchema = Record<string, unknown>;

export type SchemaIssue = {
  /** Dotted path of the field, for example `pricingStrategy[0].price`. */
  path: string;
  /** What is wrong, in plain words. */
  message: string;
  severity: "error" | "warning";
};

type SchemaNode = {
  type?: string;
  enum?: unknown[];
  required?: string[];
  properties?: Record<string, SchemaNode>;
  items?: SchemaNode;
};

const MAX_ISSUES = 40;

function asSchemaNode(value: unknown): SchemaNode | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const node = value as SchemaNode;
  if (!node.type && !node.properties && !node.items) return null;
  return node;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function join(path: string, key: string): string {
  return path ? `${path}.${key}` : key;
}

/**
 * Checks a value against a schema.
 *
 * Missing keys and wrong types are errors. An empty string is only a
 * warning: it is a thin answer, but it is not a broken one, and rejecting it
 * would push the pipeline into pointless repair loops.
 */
export function validateAgainstSchema(
  value: unknown,
  schema: unknown,
  path = "",
): SchemaIssue[] {
  const node = asSchemaNode(schema);
  if (!node) return [];

  const issues: SchemaIssue[] = [];
  const push = (issue: SchemaIssue) => {
    if (issues.length < MAX_ISSUES) issues.push(issue);
  };

  if (node.type === "object" || node.properties) {
    if (!isPlainObject(value)) {
      push({
        path: path || "root",
        message: `expected an object but got ${describeType(value)}`,
        severity: "error",
      });
      return issues;
    }
    for (const key of node.required ?? []) {
      const child = node.properties?.[key];
      const present = key in value && value[key] !== null && value[key] !== undefined;
      if (!present) {
        push({
          path: join(path, key),
          message: "required key is missing",
          severity: "error",
        });
        continue;
      }
      if (child) {
        issues.push(...validateAgainstSchema(value[key], child, join(path, key)));
      }
    }
    // Keys that are present but not required are still type checked, because a
    // wrong type there breaks the screen that renders it.
    for (const [key, child] of Object.entries(node.properties ?? {})) {
      if ((node.required ?? []).includes(key)) continue;
      if (!(key in value) || value[key] === null || value[key] === undefined) continue;
      issues.push(...validateAgainstSchema(value[key], child, join(path, key)));
    }
    return issues;
  }

  if (node.type === "array") {
    if (!Array.isArray(value)) {
      push({
        path: path || "root",
        message: `expected an array but got ${describeType(value)}`,
        severity: "error",
      });
      return issues;
    }
    if (!node.items) return issues;
    for (let index = 0; index < value.length; index += 1) {
      issues.push(
        ...validateAgainstSchema(value[index], node.items, `${path || "root"}[${index}]`),
      );
      if (issues.length >= MAX_ISSUES) break;
    }
    return issues;
  }

  if (node.type === "string") {
    if (typeof value !== "string") {
      push({
        path: path || "root",
        message: `expected text but got ${describeType(value)}`,
        severity: "error",
      });
      return issues;
    }
    if (Array.isArray(node.enum) && node.enum.length) {
      if (!node.enum.includes(value)) {
        push({
          path: path || "root",
          message: `expected one of ${node.enum.map((v) => JSON.stringify(v)).join(", ")}`,
          severity: "error",
        });
      }
      return issues;
    }
    if (!value.trim()) {
      push({ path: path || "root", message: "the text is empty", severity: "warning" });
    }
    return issues;
  }

  if (node.type === "number" || node.type === "integer") {
    if (typeof value !== "number" || Number.isNaN(value)) {
      push({
        path: path || "root",
        message: `expected a number but got ${describeType(value)}`,
        severity: "error",
      });
    }
    return issues;
  }

  if (node.type === "boolean") {
    if (typeof value !== "boolean") {
      push({
        path: path || "root",
        message: `expected true or false but got ${describeType(value)}`,
        severity: "error",
      });
    }
    return issues;
  }

  return issues;
}

function describeType(value: unknown): string {
  if (value === null) return "null";
  if (Array.isArray(value)) return "a list";
  const type = typeof value;
  if (type === "object") return "an object";
  if (type === "string") return "text";
  if (type === "number") return "a number";
  if (type === "boolean") return "true or false";
  return type;
}

/** True when nothing that would break a screen is wrong with the value. */
export function isUsable(value: unknown, schema: unknown): boolean {
  return validateAgainstSchema(value, schema).every((issue) => issue.severity !== "error");
}

/** The error-level issues only, as short sentences for a repair prompt. */
export function describeIssues(issues: SchemaIssue[]): string {
  return issues
    .filter((issue) => issue.severity === "error")
    .slice(0, 20)
    .map((issue) => `${issue.path || "root"}: ${issue.message}`)
    .join("; ");
}

/**
 * Pulls a JSON value out of a model answer.
 *
 * Models wrap JSON in prose and in code fences, and sometimes cut it off
 * mid-object. The scanner finds the balanced part and reports whether the
 * text ended early, so a truncated answer can be told apart from a wrong one.
 */
export function extractJson(text: string): {
  value: unknown;
  truncated: boolean;
} {
  const trimmed = (text ?? "").trim();
  if (!trimmed) return { value: null, truncated: false };

  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidates = [fenced ? fenced[1].trim() : "", trimmed].filter(Boolean);

  for (const candidate of candidates) {
    const direct = tryParse(candidate);
    if (direct.ok) return { value: direct.value, truncated: false };

    const scanned = scanBalanced(candidate);
    if (!scanned) continue;
    const parsed = tryParse(scanned.text);
    if (parsed.ok) return { value: parsed.value, truncated: scanned.truncated };
  }

  // Nothing parsed. Still report whether the text looked cut off, so the
  // caller can ask for a shorter answer instead of a different one.
  return { value: null, truncated: looksTruncated(trimmed) };
}

function tryParse(text: string): { ok: true; value: unknown } | { ok: false } {
  try {
    return { ok: true, value: JSON.parse(text) };
  } catch {
    return { ok: false };
  }
}

/**
 * Finds the first complete JSON value in a string.
 *
 * String contents are skipped so a brace inside a sentence of text does not
 * throw the scanner off.
 */
function scanBalanced(text: string): { text: string; truncated: boolean } | null {
  const start = text.search(/[[{]/);
  if (start === -1) return null;
  const open = text[start];
  const close = open === "{" ? "}" : "]";

  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let index = start; index < text.length; index += 1) {
    const char = text[index];
    if (inString) {
      if (escaped) escaped = false;
      else if (char === "\\") escaped = true;
      else if (char === '"') inString = false;
      continue;
    }
    if (char === '"') {
      inString = true;
      continue;
    }
    if (char === open) depth += 1;
    else if (char === close) {
      depth -= 1;
      if (depth === 0) {
        return { text: text.slice(start, index + 1), truncated: false };
      }
    }
  }
  return { text: text.slice(start), truncated: true };
}

/** True when the text ends inside an object, an array or a string. */
export function looksTruncated(text: string): boolean {
  const trimmed = (text ?? "").trim();
  if (!trimmed) return false;
  const scanned = scanBalanced(trimmed);
  if (scanned?.truncated) return true;
  if (scanned) return false;
  // No bracket at all: either plain prose or a cut off string.
  const quotes = (trimmed.match(/"/g) ?? []).length;
  return quotes % 2 === 1;
}

/**
 * Renders a schema as plain instructions a model can follow.
 *
 * The provider's own structured output mode is not available on every
 * deployment, so the schema is always spelled out in the prompt as well.
 */
export function renderSchema(schema: unknown, indent = 0): string {
  const node = asSchemaNode(schema);
  if (!node) return "";
  const pad = "  ".repeat(indent);

  if (node.type === "object" || node.properties) {
    const required = new Set(node.required ?? []);
    const lines: string[] = [];
    for (const [key, child] of Object.entries(node.properties ?? {})) {
      const label = required.has(key) ? `${key} (required)` : `${key} (optional)`;
      const rendered = renderSchema(child, indent + 1);
      if (rendered.includes("\n")) {
        lines.push(`${pad}- ${label}: ${rendered.split("\n")[0].trim()}`);
        lines.push(rendered.split("\n").slice(1).join("\n"));
      } else {
        lines.push(`${pad}- ${label}: ${rendered}`);
      }
    }
    return lines.join("\n");
  }

  if (node.type === "array") {
    const item = renderSchema(node.items, 0);
    return `a list of ${item}`;
  }

  if (node.type === "string") {
    if (Array.isArray(node.enum) && node.enum.length) {
      return `one of ${node.enum.map((v) => JSON.stringify(v)).join(", ")}`;
    }
    return "text";
  }
  if (node.type === "number") return "a number";
  if (node.type === "integer") return "a whole number";
  if (node.type === "boolean") return "true or false";
  return "a value";
}

/**
 * A rough estimate of how many characters a complete answer needs.
 *
 * It is used to keep the model inside a budget, because an answer that is
 * cut off is worse than a shorter one.
 */
export function estimateSchemaSize(schema: unknown, depth = 0): number {
  const node = asSchemaNode(schema);
  if (!node || depth > 4) return 120;
  if (node.type === "object" || node.properties) {
    const required = new Set(node.required ?? []);
    let total = 4;
    for (const [key, child] of Object.entries(node.properties ?? {})) {
      if (!required.has(key)) continue;
      total += key.length + estimateSchemaSize(child, depth + 1);
    }
    return total;
  }
  if (node.type === "array") {
    return 4 + Math.max(3, estimateSchemaSize(node.items, depth + 1)) * 3;
  }
  return 60;
}

/**
 * Splits a schema into groups of top level keys.
 *
 * When one answer is too big to finish, the safest recovery is to ask for
 * the parts separately and stitch them together, rather than asking the same
 * oversized question again.
 */
export function splitSchema(
  schema: JsonSchema,
  groups: number,
): { schema: JsonSchema; keys: string[] }[] {
  const node = asSchemaNode(schema);
  const properties = node?.properties ?? {};
  const required = (node?.required ?? []).filter((key) => key in properties);
  if (required.length < 2) return [];

  const size = Math.max(1, Math.ceil(required.length / groups));
  const result: { schema: JsonSchema; keys: string[] }[] = [];

  for (let index = 0; index < required.length; index += size) {
    const keys = required.slice(index, index + size);
    const subProperties: Record<string, unknown> = {};
    for (const key of keys) subProperties[key] = properties[key];
    result.push({
      schema: { type: "object", properties: subProperties, required: keys },
      keys,
    });
  }
  return result;
}
