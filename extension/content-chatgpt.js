// Niroga capture adapter for ChatGPT. Selectors are best-effort and can drift.
(function() {
  'use strict';
  function extractMessages() {
    const messages = [];
    const turns = document.querySelectorAll('[data-message-author-role]');
    turns.forEach(el => {
      const role = el.getAttribute('data-message-author-role');
      const content = el.textContent?.trim();
      if (content) {
        messages.push({ role: role === 'user' ? 'user' : 'assistant', content: content.substring(0, 2000) });
      }
    });

    if (messages.length === 0) {
      const articles = document.querySelectorAll('article[data-testid]');
      articles.forEach(el => {
        const isUser = el.querySelector('[data-message-author-role="user"]');
        const content = el.textContent?.trim();
        if (content) {
          messages.push({ role: isUser ? 'user' : 'assistant', content: content.substring(0, 2000) });
        }
      });
    }

    return messages;
  }


  NirogaCapture.start({ platform: 'ChatGPT', extractMessages });
})();
