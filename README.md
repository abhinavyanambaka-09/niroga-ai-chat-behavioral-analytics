# Niroga - AI Conversation Capture

[![CI](https://github.com/abhinavyanambaka-09/niroga-ai-chat-behavioral-analytics/actions/workflows/ci.yml/badge.svg)](https://github.com/abhinavyanambaka-09/niroga-ai-chat-behavioral-analytics/actions/workflows/ci.yml)

Niroga is an independently built AI conversation-analysis product. **This public repository contains its Chrome extension capture layer, not the analysis model, backend, authentication, or product UI.** It demonstrates extracting structured conversation data from ChatGPT, Claude, and Gemini, handling changing text, and testing browser workflows.

I built the product and capture integration as a solo engineer. The beta preceded a separate evaluation project; automated model evaluation was added later rather than being part of the original beta's release protections. See the [AI evaluation case study](docs/ai-evaluation-case-study.md) for methods, implementation status, and limitations.

## The engineering problem

AI interfaces stream text, replace DOM nodes, and switch conversations without reloading. Counting messages alone misses changes to an existing answer. This capture layer compares the actual role/content snapshot and resets its debounce when that content changes.

- Platform adapters use cascading selectors. Claude and Gemini's primary strategies sort visible turns by vertical position.
- A shared controller observes node additions and text-node edits. Repeated unchanged snapshots do not trigger another capture.
- One user message waits for five seconds of unchanged content; two or more user messages in the retained window wait for two seconds. This is a quiet-period heuristic, not proof the model has finished generating.
- Payloads contain the last 20 messages, with each message truncated to 2,000 JavaScript string code units. These are not byte limits.
- SPA URL changes rotate the conversation ID and discard pending old work. Old conversations are not flushed during navigation or unload.
- The service worker logs metadata by default. Forwarding is disabled unless an endpoint is explicitly configured.

## Try the synthetic demo

Clone or download the repository and open `demo/mock-chat.html` in a browser. Add user messages and stream a mock reply. The log shows the captured payload, including the final assistant text after it settles.

The demo runs **the actual ChatGPT adapter and shared capture controller**, using a local Chrome API shim. It does not call a model, contact a server, or read real conversations. The demo UI contains synthetic text only.

## Run the tests

Requires Node.js 20 or newer.

```bash
npm ci
npx playwright install chromium
npm test
```

Playwright loads the actual controller and each platform adapter against synthetic DOM fixtures with mocked Chrome messaging. Tests verify payload text, long streaming replies, same-count edits, debounce timing, duplicate suppression, pause/resume, SPA navigation, replaced main elements, payload bounds, and the toolbar control. The demo has an additional integration check. CI also validates the Manifest V3 version.

These are deterministic fixture tests. They do not certify compatibility with today's live sites, the installed Chrome service worker lifecycle, or the private AI backend. Model accuracy cannot be inferred from this suite.

## Load the extension

1. Open `chrome://extensions`, enable Developer mode, and choose **Load unpacked**.
2. Select `extension/`.
3. Open a supported chat site. Capture starts automatically unless previously paused.
4. Open the extension's toolbar panel to **Pause capture** or **Resume capture** across supported sites. Pin the extension if needed to find the panel easily.

**Use synthetic conversations when trying it.** Installing this extension allows it to read visible conversation text on the supported sites. Read [privacy and limitations](docs/privacy-and-limitations.md) before using it with personal information.

### Optional backend forwarding

`extension/config.js` defaults to `CAPTURE_ENDPOINT = null`, which sends nothing to a backend. The service-worker console logs only platform, conversation ID, and message count; it does not print the full conversation payload.

To experiment with your own backend, set an HTTPS endpoint and add only that endpoint's required origin to `host_permissions` in `extension/manifest.json`, then reload the extension. Changing the URL alone does not grant cross-origin access. Review that server's authentication, retention, access controls, and deletion behavior before transmitting any real data. This sample's forwarding code has no authentication, retry queue, or delivery guarantee.

## Scope and limitations

Selectors are best-effort heuristics and can drift. Fallback extraction can misidentify speaker roles or duplicate nested text. Capture only sees rendered text; virtualized or offscreen messages may be unavailable. Messages beyond the retention window or character limit are omitted. Slow streams with pauses longer than the debounce can produce intermediate captures. Pausing stops future scheduled captures but cannot undo an in-flight network request or delete data already received by a server.

The private product's behavioral or emotional labels are model-generated interpretations, not clinically validated findings. This repository provides no diagnostic, treatment, or crisis-response capability.

## Project status

- Public and runnable: capture adapters, shared lifecycle, synthetic demo, automated fixture tests, and toolbar pause/resume.
- Private: product UI, analysis service, identity workflows, and the separate model-evaluation harness.
- Evaluation methodology and known gaps: [case study](docs/ai-evaluation-case-study.md).

## License

MIT. See [LICENSE](LICENSE).
