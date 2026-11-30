# AI connection status + AI-suggested server description

Size: small change (two small parts, one file each on server and UI).

## Intent
- Users often don't know what to write in "What is this for?" when adding a server. Let the AI already connected to the gateway draft it.
- Header shows whether any AI client is live-connected to the gateway.

## Goals
- Header badge: `● Connected: <client> (n)` / `○ Disconnected`, plus sampling ✓/✗.
- "✨ Gợi ý" button in Add/Edit dialog fills the description using the connected AI via MCP sampling (`createMessage`). If input is too vague, the AI returns questions; the dialog shows them, user answers, retry (max 2 rounds).

## Non-goals / anti-goals
- No LLM API key, no fallback provider (user's decision).
- No auto-fill without user seeing/editing the result.
- Not a chat UI.

## Approaches considered
1. MCP sampling via the connected client (chosen by user): no key, uses the AI they already attached. Risk: Claude Code may not support sampling (only feature request #1785 found, unverified).
2. Gateway calls LLM API itself: works everywhere, needs key. Rejected.
3. Phase it: ship badge + capability recording first, to see what the real client advertises. Used as build order.

## Design
- `src/gateway.ts` (`sessions` Map, line ~92): store `clientInfo.name`, `capabilities.sampling`, `lastSeen` (updated on every request) per session.
- New `GET /api/ai-status` -> `{connected, clients:[{name, sampling}]}`. Connected = a session seen in the last 2 min (my call; sessions linger if client dies without closing).
- New `POST /api/suggest-description` with the form fields (name, command, args, type, tool list if server running). Picks a session with sampling, calls `server.createMessage()` asking for JSON `{description}` or `{questions:[]}`. Returns 409 with reason if no sampling-capable session.
- `public/index.html`: badge in `.topbar-actions` polling every ~5s; button next to `#f-description`, disabled with tooltip "client X does not support sampling" when unavailable; questions rendered under the field.

## Left to the builder
Prompt wording, poll interval, JSON parsing fallback, timeout for `createMessage`.

## Risks
- If Claude Code lacks sampling, the button stays disabled for it; the badge makes this visible.
- Spoofable `clientInfo` is display-only.
