// Browser-only demo: no network calls, no extension installation, synthetic text.
window.captures = [];
window.chrome = {
  runtime: {
    sendMessage(message, respond) {
      if (message.action === 'CHECK_PAUSED') return respond({ paused: false });
      if (message.action !== 'CAPTURE_MESSAGES') return;
      window.captures.push(structuredClone(message.payload));
      const line = document.createElement('div');
      line.textContent = `CAPTURE: ${JSON.stringify(message.payload)}`;
      document.getElementById('log').prepend(line);
      respond({ success: true });
    },
  },
  storage: { onChanged: { addListener() {} } },
};
