// Niroga capture adapter for Gemini. Selectors are best-effort and can drift.
(function() {
  'use strict';
  function extractMessages() {
    const messages = [];

    // Strategy 1: Gemini's chat-turn-container (most reliable for AI Studio / Gemini web)
    const userTurns = document.querySelectorAll('.chat-turn-container.user, [class*="query-content"], [class*="user-query"]');
    const modelTurns = document.querySelectorAll('.chat-turn-container.model, [class*="response-content"], [class*="model-response"]');

    if (userTurns.length > 0 || modelTurns.length > 0) {
      const allTurns = [];
      userTurns.forEach(el => {
        const content = el.textContent?.trim();
        if (content && content.length > 3) {
          allTurns.push({ role: 'user', content: content.substring(0, 2000), top: el.getBoundingClientRect().top });
        }
      });
      modelTurns.forEach(el => {
        const content = el.textContent?.trim();
        if (content && content.length > 3) {
          allTurns.push({ role: 'assistant', content: content.substring(0, 2000), top: el.getBoundingClientRect().top });
        }
      });
      allTurns.sort((a, b) => a.top - b.top);
      allTurns.forEach(t => messages.push({ role: t.role, content: t.content }));
      if (messages.length > 0) return messages;
    }

    // Strategy 2: message-content custom elements (Angular-based Gemini)
    const messageContents = document.querySelectorAll('message-content');
    if (messageContents.length > 0) {
      messageContents.forEach((el, i) => {
        const content = el.textContent?.trim();
        if (content && content.length > 5) {
          // In Gemini, odd elements are typically model responses
          messages.push({ role: i % 2 === 0 ? 'user' : 'assistant', content: content.substring(0, 2000) });
        }
      });
      if (messages.length > 0) return messages;
    }

    // Strategy 3: Gemini conversation bubbles with query/response patterns
    const turns = document.querySelectorAll('[class*="conversation"] [class*="turn"], [class*="chat-message"]');
    turns.forEach(el => {
      const isUser = el.classList.toString().toLowerCase().includes('query') ||
                     el.classList.toString().toLowerCase().includes('user') ||
                     el.classList.toString().toLowerCase().includes('human');
      const content = el.textContent?.trim();
      if (content && content.length > 5) {
        messages.push({ role: isUser ? 'user' : 'assistant', content: content.substring(0, 2000) });
      }
    });
    if (messages.length > 0) return messages;

    // Strategy 4: model-response-text fallback
    const modelTexts = document.querySelectorAll('.model-response-text, .response-text');
    if (modelTexts.length > 0) {
      // For each model response, try to find the preceding user query
      modelTexts.forEach((el, i) => {
        // Add a dummy user message for pairing
        messages.push({ role: 'user', content: `[User message ${i + 1}]` });
        const content = el.textContent?.trim();
        if (content && content.length > 5) {
          messages.push({ role: 'assistant', content: content.substring(0, 2000) });
        }
      });
    }

    return messages;
  }


  NirogaCapture.start({ platform: 'Gemini', extractMessages });
})();
