// Synthetic UI controls only. Capture runs the actual extension scripts.
const chat = document.getElementById('chat');
let n = 0;
function addUserMessage() {
  const el = document.createElement('div');
  el.setAttribute('data-message-author-role', 'user');
  el.textContent = `User message #${++n}: how does debounced capture work?`;
  chat.appendChild(el);
}
function streamAssistantReply() {
  const el = document.createElement('div');
  el.setAttribute('data-message-author-role', 'assistant');
  chat.appendChild(el);
  const full = 'Streaming reply: tokens arrive incrementally, so capture waits until the conversation settles.';
  let i = 0;
  const timer = setInterval(() => {
    el.textContent = full.slice(0, i += 6);
    if (i >= full.length) clearInterval(timer);
  }, 60);
}
