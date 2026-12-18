# SKILL: CloakBrowser CLI

> Agent-friendly CLI for CloakBrowser — stealth Chromium that passes every bot detection test.

## Identity

- **Name**: cloakbrowser-cli
- **Display Name**: CloakBrowser CLI
- **Entry Point**: `cloak`
- **Install**: `npm install -g @dreamor/cloakbrowser-cli cloakbrowser playwright-core`
- **Package Manager**: npm
- **npm Package**: `@dreamor/cloakbrowser-cli`
- **Category**: web / browser-automation
- **Requires**: Node.js >= 22.12.0, cloakbrowser >= 0.8.1 < 0.9.0, playwright-core >= 1.53.0 < 1.66.0
- **Homepage**: https://github.com/dreamor/cloakbrowser-cli
- **Source**: https://github.com/dreamor/cloakbrowser-cli

## What It Does

CloakBrowser CLI (`cloak`) wraps the CloakBrowser stealth Chromium browser with a structured, agent-friendly command surface. It covers all CloakBrowser features: launch options, fingerprint flags, humanize behaviors, page operations, content extraction, cookies, storage, network, multi-page sessions, and a CDP server gateway.

AI agents can drive a real browser from any shell — fetch pages, fill forms, click elements, take screenshots, extract content, manage sessions, and bypass fingerprint detection — all with JSON output designed for programmatic consumption.

## Two Modes

### One-shot (no daemon)

Best for "fetch this URL and give me the markdown / a screenshot":

```bash
cloak fetch https://example.com --markdown --pretty
cloak fetch https://target.com --humanize --proxy=http://u:p@host:port --text
cloak scrape https://example.com --selector="h1" --multi
```

### Daemon + Long Session

Best for "log in, click around, scrape over several pages":

```bash
cloak daemon start
cloak session new --name=demo --humanize
cloak goto @demo https://demo.fingerprint.com
cloak wait @demo --selector="#visitor-id"
cloak text @demo --selector="#visitor-id"
cloak screenshot @demo --path=./fp.png --full-page
cloak session close @demo
```

## Command Reference

### Daemon

| Command | Description |
|---------|-------------|
| `cloak daemon start` | Spawn the daemon detached |
| `cloak daemon stop` | Stop and free all sessions |
| `cloak daemon status` | Show pid, uptime, session count |
| `cloak daemon ping` | Round-trip health check |
| `cloak daemon methods` | List all 63 RPC methods |
| `cloak daemon foreground` | Run daemon attached for debugging |

### Sessions

| Command | Description |
|---------|-------------|
| `cloak session new [opts]` | Create session, returns `{session_id, page_id}`. Use `--name` to save an alias. |
| `cloak session list` | List active sessions |
| `cloak session info <id>` | Session details |
| `cloak session close <id>` | Close + free resources |
| `cloak session save-state <id> <path>` | Dump storageState JSON |
| `cloak session alias list` | List saved aliases |
| `cloak session alias set <name> <sid>` | Save a named alias |
| `cloak session alias remove <name>` | Remove a saved alias |

### Pages

| Command | Description |
|---------|-------------|
| `cloak page new <sid>` | New tab in the session |
| `cloak page list <sid>` | List tabs |
| `cloak page close <sid> <pid>` | Close one tab |
| `cloak page activate <sid> <pid>` | Make tab default for subsequent ops |

### Navigation

`cloak goto <sid> <url>` · `back` · `forward` · `reload` · `url` · `title`

### Content Extraction

`content` (HTML) · `text` (innerText) · `html` · `attr` · `markdown` · `screenshot` · `pdf`

### Interaction (humanize-aware)

All interaction commands accept both CSS selectors and bare cloak UIDs (`u7` → auto-resolved to `[data-cloak-uid="u7"]`):

`click` · `dblclick` · `fill` · `type` · `press` · `hover` · `focus` · `blur` · `scroll` · `select` · `check` · `uncheck` · `upload` · `drag` · `dispatch`

```bash
# Bare uid — auto-resolved
cloak click $SID u7
cloak fill $SID u7 "hello"
```

Add `--snapshot` to any navigation or interaction command to also return a compact DOM snapshot of the result (`{ clicked: "u7", snapshot: { items: [...], url, title } }`) — saves a round-trip.

### Wait / Snapshot / Frames / Batch

`cloak wait <sid> [--selector] [--text] [--url] [--state visible|hidden|attached|detached] [--load-state load|networkidle] [--timeout] [--stable] [--quiet-ms <ms>]` · `sleep` · `snapshot [--compact] [--limit <n>] [--viewport-only] [--viewport-height <px>] [--filter role=<v>|tag=<v>|name=<substring>] [--uid <uid>] [--frames]` (a11y tree with uids — recommended entry point for agent reasoning) · `frames` · `a11y` (raw Playwright accessibility tree; returns `UNSUPPORTED_OPERATION` if unavailable — prefer `snapshot`) · `batch [--session <sid>] [--abort-on-error]` (JSON-line RPCs from stdin)

### Cookies / Storage

`cloak cookies get|set|clear` · `cloak storage save|load` · `cloak local-storage get|set|clear` · `cloak session-storage get|set|clear`

### Network

`cloak request <sid> <url> [--method] [--header] [--body|--json|--form]`

### Dialog

`cloak dialog <sid> --action=accept|dismiss [--text <prompt_text>] [--timeout <ms>]` — one-shot handler for the next alert/confirm/prompt; `--timeout` bounds the wait instead of blocking the full 30s default.

### One-shot Helpers

`cloak fetch <url> [opts] [--text] [--html] [--markdown] [--screenshot]` · `cloak scrape <url> --selector <sel> [--multi] [--attr]`

### Binary Management

`cloak binary install|info|update|clear-cache`

### CDP Server

`cloak serve [--port] [--host] [--headless true|false] [--proxy-server]` — wraps the Python `cloakserve` gateway (requires the Python install of cloakbrowser) · `cloak connect <ws_url>` — create a session attached to an existing CDP endpoint

### Self-test

`cloak doctor` · `cloak test [--detector fingerprintjs|browserscan|botd|sannysoft] [--humanize] [--proxy] [--screenshot <path>] [--wait-until load|domcontentloaded|networkidle|commit] [--timeout <ms>]` • `cloak version`

### Fingerprint Help

`cloak fingerprint` — print all fingerprint flags with usage examples. Flags are set at session creation (`session new`) or on one-shot commands (`fetch`, `scrape`).

## Launch Options

All CloakBrowser launch flags are exposed:

- **Mode**: `--headless` / `--no-headless`, `--persistent <dir>`, `--channel <name>`
- **Network**: `--proxy <url>`, `--geoip`
- **Fingerprint**: `--fingerprint <seed>`, `--platform`, `--brand`, `--gpu-vendor`, `--gpu-renderer`, `--hardware-concurrency`, `--device-memory`, `--screen WxH`, `--webrtc-ip`
- **Locale/Display**: `--timezone`, `--locale`, `--user-agent`, `--viewport WxH` (window size, not exact page dimensions; do not also pass `--window-size` or `--start-maximized`), `--color-scheme`
- **Humanize**: `--humanize`, `--humanize-preset careful|default`, `--humanize-config <json>`
- **Context**: `--storage-state <path>`, `--extra-headers <json>`, `--permissions <json>`, `--extension <path>` (⚠️ currently non-functional: Chromium 137+ removed --load-extension; CLI errors UNSUPPORTED_OPERATION)
- **Misc**: `--extra-args <json>`, `--slow-mo <ms>`, `--timeout <ms>`
- **License / binary**: `--license-key <key>` (required by cloakbrowser 0.7+; free key via `npx cloakbrowser login`; or env `CLOAKBROWSER_LICENSE_KEY`), `--browser-version <version>` (pin Chromium build)

## Output Format

Default output is single-line JSON on stdout, exit code 0/1:

```json
// Success
{ "ok": true, "data": <any>, "session_id": "s-abc12345", "page_id": "p-def09876" }
// Failure (non-zero exit code, stderr)
{ "ok": false, "error": { "code": "TIMEOUT", "message": "...", "details": {...} } }
```

Add `--pretty` for human-readable colored output. Add `--quiet` to emit only `data` on success.

### Large Output Handling

For binary or large text outputs:

- **`--path <file>`** (local flag) or **`--out <path>`** (global flag): writes output to a file and returns `{"path","size","sha256"}` metadata instead of inline base64/JSON
- Applies to: `screenshot`, `pdf`, `content`, `text`, `html`, `markdown`, and one-shot `fetch`/`scrape`
- Without these flags, text commands return JSON on stdout and screenshots/PDFs return base64

## Agent Integration Pattern

```bash
# 1. Start daemon once per project
cloak daemon start >/dev/null

# 2. Create session with a named alias
cloak session new --humanize --name=target

# 3. Drive it using the alias
cloak goto @target https://target.com
SNAP=$(cloak snapshot @target)
# Agent reasons over $SNAP, picks element uid "u7"
# UIDs are auto-resolved — you can pass bare "u7" instead of '[data-cloak-uid="u7"]'
cloak click @target u7
cloak text @target --selector="#result"

# 4. Or use the last-session shorthand `-`
cloak goto - https://example.com

# 5. Persist state across turns
cloak session save-state @target ./state.json
# Later, in a fresh process:
cloak session new --storage-state=./state.json --name=resumed
cloak goto @resumed https://app.example.com/dashboard

# 6. Batch multiple RPCs in one connection
printf '{"method":"page.url","params":{"session_id":"@page"}}\n{"method":"page.title","params":{"session_id":"@page"}}\n' | cloak batch --session @page
```

## Error Codes

`BOOT_ERROR`, `INVALID_ARG`, `INVALID_JSON`, `MISSING_DEPENDENCY`, `DAEMON_NOT_RUNNING`, `DAEMON_ALREADY_RUNNING`, `DAEMON_TIMEOUT`, `SESSION_NOT_FOUND`, `PAGE_NOT_FOUND`, `BROWSER_LAUNCH_FAILED`, `LICENSE_ERROR`, `NAVIGATION_FAILED`, `TIMEOUT`, `SELECTOR_NOT_FOUND`, `EVAL_FAILED`, `NETWORK_ERROR`, `IO_ERROR`, `NOT_IMPLEMENTED`, `UNSUPPORTED_OPERATION`, `INTERNAL_ERROR`

## First-time Setup

```bash
npm install -g @dreamor/cloakbrowser-cli cloakbrowser playwright-core
npx cloakbrowser login          # cloakbrowser 0.7+ requires a key; free tier available
cloak doctor                    # confirm everything is installed
cloak binary install            # one-time ~200MB Chromium download
```
