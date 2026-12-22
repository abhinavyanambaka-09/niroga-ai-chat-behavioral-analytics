// Niroga capture adapter for Claude. Selectors are best-effort and can drift.
(function() {
  'use strict';
  function extractMessages() {
    const messages = [];

    // Strategy 1: Claude's data-testid based selectors (most reliable)
    const humanTurns = document.querySelectorAll('[data-testid="human-turn"], [data-testid*="user-message"]');
    const assistantTurns = document.querySelectorAll('[data-testid="ai-turn"], [data-testid*="assistant-message"]');

    if (humanTurns.length > 0 || assistantTurns.length > 0) {
      // Collect all turns with position info to interleave correctly
      const allTurns = [];
      humanTurns.forEach(el => {
        const content = el.textContent?.trim();
        if (content && content.length > 3) {
          allTurns.push({ role: 'user', content: content.substring(0, 2000), top: el.getBoundingClientRect().top });
        }
      });
      assistantTurns.forEach(el => {
        const content = el.textContent?.trim();
        if (content && content.length > 3) {
          allTurns.push({ role: 'assistant', content: content.substring(0, 2000), top: el.getBoundingClientRect().top });
        }
      });
      allTurns.sort((a, b) => a.top - b.top);
      allTurns.forEach(t => messages.push({ role: t.role, content: t.content }));
      if (messages.length > 0) return messages;
    }

    // Strategy 2: Claude's conversation turn containers
    const turns = document.querySelectorAll('[class*="turn"], [class*="Turn"]');
    turns.forEach(el => {
      const isHuman = el.querySelector('[class*="human"], [class*="Human"]') ||
                       el.getAttribute('data-testid')?.includes('human') ||
                       el.classList.toString().toLowerCase().includes('human') ||
                       el.classList.toString().toLowerCase().includes('user');
      const contentEl = el.querySelector('.whitespace-pre-wrap, .prose, [class*="message-content"], [class*="MessageContent"]') || el;
      const content = contentEl.textContent?.trim();
      if (content && content.length > 3) {
        messages.push({ role: isHuman ? 'user' : 'assistant', content: content.substring(0, 2000) });
      }
    });
    if (messages.length > 0) return messages;

    // Strategy 3: Broad fallback — look for .prose blocks or message-like containers
    const proseBlocks = document.querySelectorAll('.prose, [class*="message-text"], [class*="MessageText"]');
    proseBlocks.forEach((el, i) => {
      const content = el.textContent?.trim();
      if (content && content.length > 5) {
        messages.push({ role: i % 2 === 0 ? 'user' : 'assistant', content: content.substring(0, 2000) });
      }
    });

    // Strategy 4: Last resort — any main content area with substantial text blocks
    if (messages.length === 0) {
      const mainContent = document.querySelector('main') || document.querySelector('[role="main"]');
      if (mainContent) {
        const blocks = mainContent.querySelectorAll('div > div > div');
        let lastLength = 0;
        blocks.forEach((el) => {
          const content = el.textContent?.trim();
          if (content && content.length > 20 && content.length !== lastLength) {
            lastLength = content.length;
            messages.push({ role: messages.length % 2 === 0 ? 'user' : 'assistant', content: content.substring(0, 2000) });
          }
        });
      }
    }

    return messages;
  }


  NirogaCapture.start({ platform: 'Claude', extractMessages });
})();
