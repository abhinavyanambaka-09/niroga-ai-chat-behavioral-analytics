// Shared lifecycle for all platform adapters. Does not perform network requests.
const NirogaCapture = (() => {
  function start({ platform, extractMessages }) {
    let paused = true; // Wait for the stored preference before collecting anything.
    let timer;
    let snapshot = '';
    let lastSent = '';
    let currentUrl = location.href;
    let conversationId = newId();
    let messages = [];

    function newId() {
      return `${platform.toLowerCase()}-${crypto.randomUUID()}`;
    }

    function collect() {
      if (location.href !== currentUrl) {
        // Never flush a pending old snapshot into the new conversation.
        currentUrl = location.href;
        conversationId = newId();
        snapshot = lastSent = '';
        messages = [];
        clearTimeout(timer);
      }
      if (paused) return;
      const next = extractMessages().slice(-20).map(({ role, content }) => ({
        role, content: content.slice(0, 2000),
      }));
      const serialized = JSON.stringify(next);
      if (serialized === snapshot) return;
      snapshot = serialized;
      messages = next;
      clearTimeout(timer);
      const users = messages.filter(m => m.role === 'user').length;
      if (!users || snapshot === lastSent) return;
      timer = setTimeout(send, users >= 2 ? 2000 : 5000);
    }

    function send() {
      // Polling may not have observed navigation yet.
      if (location.href !== currentUrl) return collect();
      if (paused || !messages.length || snapshot === lastSent) return;
      const sentSnapshot = snapshot;
      chrome.runtime.sendMessage({
        action: 'CAPTURE_MESSAGES',
        payload: {
          platform, conversation_id: conversationId,
          title: document.title || `${platform} Conversation`, messages,
        },
      }, response => {
        if (!chrome.runtime.lastError && response?.success) lastSent = sentSnapshot;
      });
    }

    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== 'local' || !changes.observer_paused) return;
      paused = Boolean(changes.observer_paused.newValue);
      clearTimeout(timer);
      if (paused) {
        messages = [];
        snapshot = '';
      } else collect();
    });
    // Observe text-node edits as well as node additions; count alone misses streams.
    new MutationObserver(collect).observe(document.body, {
      childList: true, subtree: true, characterData: true,
    });
    setInterval(collect, 1500); // Also handles SPA URL changes and replaced main nodes.
    window.addEventListener('popstate', collect);
    chrome.runtime.sendMessage({ action: 'CHECK_PAUSED' }, response => {
      if (chrome.runtime.lastError) return; // Fail closed if preference cannot be read.
      paused = response?.paused !== false;
      collect();
    });
  }
  return { start };
})();
