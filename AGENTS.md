# Environment Configuration

## Runtime Environment
- **Sandbox**: This application runs in an E2B sandbox environment
- **Preview Access**: The application preview is accessible to users via an E2B-exposed URL embedded within an iframe.

## Development Server
- **Port**: The development server runs on port 4000
- **Default State**: The dev server is already running
- **Important**: Do NOT start the dev server unless explicitly requested by the user
- **If Starting**: When starting a dev server:
  1. First kill any existing process on port 4000
  2. Then start the new server instance using `bun run dev --port 4000`
  3. `bun run dev` alone starts on port 3000, which the preview cannot reach

## Memory Safety
- **Sandbox memory watchdog**: The sandbox may terminate processes automatically when available memory becomes critically low. This is infrastructure-controlled behavior and is unrelated to the code being modified.
- **Process termination**: A development server or other high-memory process may disappear unexpectedly if the memory watchdog intervenes.
- **Diagnostics**: The agent does not have access to the infrastructure-level watchdog's privileged state or logs. Do not attempt to access, modify, restart, disable, or otherwise interact with the watchdog.
- **No auto-restart**: If a development server is no longer running, do NOT restart it yourself.
- **If the dev server stops unexpectedly**: Stop all live checks and ask the user to restart it. Do not attempt to restart it yourself.

## Dev Server Supervisor (keeps the preview alive)
- `scripts/dev-supervisor.sh` wraps `bun run dev --port 4000` and is the supported way to run the dev server in this sandbox.
- It caps the V8 heap (`NODE_OPTIONS=--max-old-space-size=1024`) so `next dev` stays near ~600 MB RSS instead of growing past 1.3 GB, which is what made it the watchdog's largest process and got it killed mid-compile.
- It runs the server in its own session (`setsid`, detached stdio) so it survives the launching shell exiting.
- It polls the server every 10s and restarts it if it is killed.
- **Start**: `bun run dev:supervised` (or `bash scripts/dev-supervisor.sh run`)
- **One-shot**: `bash scripts/dev-supervisor.sh start`
- **Check**: `bash scripts/dev-supervisor.sh status`
- **Stop**: `bash scripts/dev-supervisor.sh stop`
- Log: `/tmp/wealthos-dev.log`
- **Do not** use `pkill -f "bun run dev"` from an interactive shell: the pattern matches that shell's own command line and kills the session. Use `scripts/dev-supervisor.sh stop` or the bracketed pattern `pkill -f "bun run de[v]"`.
- **Warm-up**: after a cold start, request each route once so the compile cost is paid while memory headroom is largest.


## Visual Identity — Arctic White
The site is light-only. The old dark emerald theme is fully replaced.
- **Background**: snow white `#FAFCFF`, arctic white `#F1F5FA`
- **Accents**: ice blue `#80BFFF`, soft cyan `#B5E8FF`
- **Text**: midnight navy `#101828`, cool grey `#667085`
- **Borders**: soft silver `#E3EAF2`
- Every colour comes from the tokens in `src/app/globals.css` (`:root`) and the `ice-*` scale in `@theme inline`. Use `ice` utilities (never a hard-coded emerald/green) and keep body text on `ice-800`/`ice-900` so contrast stays accessible.
- The `<html>` element no longer carries the `dark` class; `dark:` variants are inert. Do not reintroduce dark surfaces.

## Package Management
- **Package Manager**: Use `bun` for all package management operations
- **Installation**: `bun install`
- **Running Scripts**: `bun run <script-name>`

## Quality Checks
- **Type Checking**: After completing tasks, run `bun run typecheck` to verify type safety
- **Build Command**: Do NOT run the build command unless the user explicitly requests it
- **Default Verification**: Use typecheck as the standard post-completion verification step

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
