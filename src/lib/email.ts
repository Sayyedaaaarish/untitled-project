import "server-only";

/**
 * Server-only entry point for the email layer.
 *
 * The implementation lives in `email-core` so it can also be exercised from
 * scripts (for example `bun run email:check`) without pulling in the
 * server-only guard.
 */
export * from "./email-core";
