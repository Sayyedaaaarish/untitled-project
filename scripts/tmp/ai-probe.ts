import { generateJson } from "../../src/lib/ai";
const t0 = Date.now();
try {
  const out = await generateJson<{ name: string }>({
    system: "Reply with JSON only.",
    prompt: "Give one business idea name.",
    schema: { type: "object", properties: { name: { type: "string" } }, required: ["name"] },
    temperature: 0.7,
    maxTokens: 3000,
  });
  console.log("OK", Date.now() - t0, JSON.stringify(out).slice(0, 300));
} catch (e) {
  console.log("ERR after", Date.now() - t0, String(e));
}
