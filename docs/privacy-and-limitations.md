# Privacy and limitations

## What the sample reads

When active, the extension automatically extracts visible user and assistant messages on the ChatGPT, Claude, and Gemini hosts listed in its manifest. It also reads the page title and current URL to detect conversation changes. The URL is not included in the capture payload. The payload includes the platform, a generated conversation ID, title, and message roles and text.

The retained window is limited to 20 messages and 2,000 JavaScript string code units per message. A size limit is not redaction: names, contact details, health information, credentials, or other personal content can still be present.

## Where the data goes

By default `CAPTURE_ENDPOINT` is null. The service worker receives captures and logs metadata only; it does not forward them to a backend or persist conversation text in extension storage. The pause preference is stored locally. The synthetic demo separately displays its synthetic payload in the page's log.

If an endpoint and its host permission are configured, the background worker posts the payload as JSON to that endpoint. There is no built-in redaction, authentication, encryption of stored data, retention policy, remote deletion mechanism, or retry queue in this sample. HTTPS protects transport when the configured destination uses it; the destination controls what happens after receipt.

## User controls

Open the extension's toolbar panel and choose **Pause capture** to cancel scheduled capture and stop collection while paused. The preference applies across supported tabs and persists locally. Resuming may capture messages already visible in an open conversation, including text entered while paused.

A pause cannot revoke data already transmitted or cancel a request that is already in flight. To stop the extension entirely, disable or remove it in Chrome's extension settings. This does not delete anything a separately configured server has stored.

## Reliability boundaries

- Platform selectors and fallback speaker assignment are heuristics, not stable official APIs.
- The window and truncation limits omit older or longer content.
- A quiet-period debounce can send partial text if a stream pauses for longer than the interval.
- URL changes discard pending old work. Capture around navigation is best-effort and does not guarantee exact conversation boundaries when a site changes the URL and DOM at different times.
- The test suite uses synthetic fixtures and mocked Chrome messaging. Live site behavior and installed-extension delivery need separate testing.
- Forwarding failures are reported to the sender but are not automatically retried.

## Model limitations

The analysis engine is not included. Emotional or behavioral interpretations made by a separate model should not be treated as medical conclusions. The evaluation case study describes engineering checks on a small synthetic dataset; these do not establish clinical validity, demographic fairness, or safety in real-world use.

This capture sample is not a clinical assessment or crisis-response service. Use synthetic conversations when demonstrating or testing it.
