const { test, expect } = require('@playwright/test');
const path = require('path');
const extension = path.resolve(__dirname, '../extension');

async function setup(page, platform, paused = false) {
  await page.route('https://capture.test/**', route => route.fulfill({
    contentType: 'text/html', body: '<html><body><main></main></body></html>',
  }));
  await page.goto('https://capture.test/chat/one');
  await page.clock.install({ time: new Date('2026-01-01T00:00:00Z') });
  await page.clock.pauseAt(new Date('2026-01-01T00:00:01Z'));
  await page.evaluate(paused => {
    window.captures = [];
    window.storageListeners = [];
    window.chrome = {
      runtime: { sendMessage(msg, callback) {
        if (msg.action === 'CHECK_PAUSED') return callback({ paused });
        window.captures.push(structuredClone(msg.payload));
        callback({ success: true });
      } },
      storage: { onChanged: { addListener(fn) { window.storageListeners.push(fn); } } },
    };
  }, paused);
  await page.addScriptTag({ path: path.join(extension, 'capture-controller.js') });
  await page.addScriptTag({ path: path.join(extension, `content-${platform}.js`) });
}

async function add(page, platform, role, content) {
  await page.evaluate(({ platform, role, content }) => {
    const el = document.createElement('div');
    el.dataset.fixtureRole = role;
    if (platform === 'chatgpt') el.setAttribute('data-message-author-role', role);
    if (platform === 'claude') el.setAttribute('data-testid', role === 'user' ? 'human-turn' : 'ai-turn');
    if (platform === 'gemini') el.className = `chat-turn-container ${role === 'user' ? 'user' : 'model'}`;
    el.textContent = content;
    document.querySelector('main').appendChild(el);
  }, { platform, role, content });
}
const captures = page => page.evaluate(() => window.captures);
const tick = (page, ms) => page.clock.runFor(ms);

for (const platform of ['chatgpt', 'claude', 'gemini']) {
  test.describe(platform, () => {
    test.beforeEach(async ({ page }) => setup(page, platform));

    test('captures exact role/content after the five-second first-message debounce', async ({ page }) => {
      await add(page, platform, 'user', 'A synthetic user message.');
      await tick(page, 4999);
      expect(await captures(page)).toEqual([]);
      await tick(page, 2);
      expect((await captures(page))[0].messages).toEqual([{ role: 'user', content: 'A synthetic user message.' }]);
    });

    test('two users replace the first timer with one two-second capture', async ({ page }) => {
      await add(page, platform, 'user', 'First synthetic user message.');
      await add(page, platform, 'user', 'Second synthetic user message.');
      await tick(page, 1999);
      expect(await captures(page)).toHaveLength(0);
      await tick(page, 2);
      expect(await captures(page)).toHaveLength(1);
      await tick(page, 5000);
      expect(await captures(page)).toHaveLength(1);
    });

    test('a long streaming reply resets debounce and sends the final text', async ({ page }) => {
      await add(page, platform, 'user', 'First synthetic user message.');
      await add(page, platform, 'user', 'Second synthetic user message.');
      await add(page, platform, 'assistant', 'Partial answer');
      for (let i = 0; i < 4; i++) {
        await tick(page, 1000);
        await page.evaluate(i => {
          document.querySelector('[data-fixture-role="assistant"]').firstChild.data += ` token-${i}`;
        }, i);
      }
      expect(await captures(page)).toHaveLength(0);
      await tick(page, 2001);
      const result = await captures(page);
      expect(result).toHaveLength(1);
      expect(result[0].messages[2]).toEqual({ role: 'assistant', content: 'Partial answer token-0 token-1 token-2 token-3' });
    });

    test('same-count edits update captured content without duplicate unchanged captures', async ({ page }) => {
      await add(page, platform, 'user', 'Original synthetic message.');
      await tick(page, 5001);
      await page.evaluate(() => { document.querySelector('[data-fixture-role="user"]').textContent = 'Edited synthetic message.'; });
      await tick(page, 5001);
      expect((await captures(page))[1].messages[0].content).toBe('Edited synthetic message.');
      await page.evaluate(() => { document.body.appendChild(document.createElement('span')); });
      await tick(page, 6000);
      expect(await captures(page)).toHaveLength(2);
    });

    test('pause cancels pending capture; resume can capture visible messages', async ({ page }) => {
      await add(page, platform, 'user', 'A synthetic message before pause.');
      await page.evaluate(() => window.storageListeners.forEach(fn => fn({ observer_paused: { newValue: true } }, 'local')));
      await tick(page, 6000);
      expect(await captures(page)).toHaveLength(0);
      await page.evaluate(() => window.storageListeners.forEach(fn => fn({ observer_paused: { newValue: false } }, 'local')));
      await tick(page, 5001);
      expect(await captures(page)).toHaveLength(1);
    });

    test('SPA navigation cancels old work and handles a replaced main element', async ({ page }) => {
      await add(page, platform, 'user', 'Original conversation.');
      await tick(page, 5001);
      const firstId = (await captures(page))[0].conversation_id;
      await add(page, platform, 'user', 'Pending old-conversation message.');
      await page.evaluate(() => {
        history.pushState({}, '', '/chat/two');
        document.querySelector('main').replaceWith(document.createElement('main'));
      });
      await add(page, platform, 'user', 'New conversation only.');
      await tick(page, 5001);
      const result = await captures(page);
      expect(result).toHaveLength(2);
      expect(result[1].conversation_id).not.toBe(firstId);
      expect(result[1].messages).toEqual([{ role: 'user', content: 'New conversation only.' }]);
    });

    test('payload is bounded to twenty messages and two thousand characters each', async ({ page }) => {
      for (let i = 0; i < 22; i++) await add(page, platform, i % 2 ? 'assistant' : 'user', `${i}:` + 'x'.repeat(2200));
      await tick(page, 2001);
      const result = (await captures(page))[0];
      expect(result.messages).toHaveLength(20);
      expect(result.messages[0].content.startsWith('2:')).toBe(true);
      expect(result.messages.every(m => m.content.length === 2000)).toBe(true);
    });
  });

  test(`${platform}: stored pause preference blocks the initial scan`, async ({ page }) => {
    await setup(page, platform, true);
    await add(page, platform, 'user', 'Must remain local while paused.');
    await tick(page, 10000);
    expect(await captures(page)).toHaveLength(0);
  });
}

test('demo runs production capture scripts and exposes the exact final payload', async ({ page }) => {
  await page.goto('file://' + path.resolve(__dirname, '../demo/mock-chat.html'));
  await page.getByRole('button', { name: 'Add user message' }).click();
  await page.getByRole('button', { name: 'Stream assistant reply' }).click();
  await expect(page.locator('#log')).toContainText('capture waits until the conversation settles', { timeout: 10000 });
  const result = await captures(page);
  expect(result).toHaveLength(1);
  expect(result[0].messages[1].content).toBe('Streaming reply: tokens arrive incrementally, so capture waits until the conversation settles.');
});

test('toolbar popup reads, pauses, and resumes the stored capture preference', async ({ page }) => {
  await page.addInitScript(() => {
    window.chrome = { runtime: {}, storage: { local: {
      get(keys, callback) { callback({ observer_paused: false }); },
      set(value, callback) { window.savedPreference = value; callback(); },
    } } };
  });
  await page.goto('file://' + path.join(extension, 'popup.html'));
  await page.getByRole('button', { name: 'Pause capture', exact: true }).click();
  expect(await page.evaluate(() => window.savedPreference)).toEqual({ observer_paused: true });
  await page.getByRole('button', { name: 'Resume capture', exact: true }).click();
  expect(await page.evaluate(() => window.savedPreference)).toEqual({ observer_paused: false });
});
