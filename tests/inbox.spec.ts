import { test, expect } from '@playwright/test';
test.beforeEach(async ({ page }) => {
  page.on('pageerror', (e) =>
    expect.soft(e.message, 'Uncaught page error').toBe(''),
  );
  page.on('console', (msg) => {
    if (msg.type() === 'error')
      expect.soft(msg.text().slice(0, 180), 'Console error').toBe('');
  });
  await page.route('**/*', (r) =>
    r.request().url().startsWith('http://127.0.0.1:4193/')
      ? r.continue()
      : r.abort(),
  );
});
test('Sign-in, registration, password reset and protected route', async ({
  page,
}) => {
  await page.goto('/login');
  await expect(
    page.getByRole('heading', { name: 'Welcome back' }),
  ).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  if (process.env['CAPTURE']) await page.screenshot({ path: 'docs/login.png' });
  await page.getByText('Create account').click();
  await expect(page.getByLabel('Display name')).toBeVisible();
  await expect(
    page.getByLabel('Password', { exact: false }).first(),
  ).toHaveAttribute('minlength', '12');
  await page.getByText('Back to sign in').click();
  await page.getByText('Forgot password?').click();
  await expect(page.getByText('Send reset link')).toBeVisible();
  await page.goto('/app/chats');
  await expect(page).toHaveURL(/login/);
});
test('Demo runs without a backend and never persists message text', async ({
  page,
}) => {
  await page.goto('/login');
  await page.getByText('Explore the demo').click();
  await expect(page.locator('article')).toHaveCount(6);
  await page.evaluate(() => document.fonts.ready);
  if (process.env['CAPTURE']) await page.screenshot({ path: 'docs/inbox.png' });
  const draft = page.getByRole('textbox', { name: 'Message', exact: true });
  await draft.fill('<em>Test private text</em>');
  await draft.press('Enter');
  await expect(page.locator('article').last()).toContainText(
    '<em>Test private text</em>',
  );
  await expect(page.locator('article em')).toHaveCount(0);
  await page.getByRole('button', { name: 'Edit message' }).last().click();
  await draft.fill('Updated');
  await draft.press('Enter');
  await expect(page.locator('article').last()).toContainText('Updated');
  page.once('dialog', (dialog) => dialog.accept());
  await page.getByRole('button', { name: 'Delete message' }).last().click();
  await expect(page.locator('article').last()).toContainText('Message deleted');
  await page.reload();
  await expect(page.locator('article')).toHaveCount(6);
});
test('Draft isolation, search, pin, mute and read-only channels', async ({
  page,
}) => {
  await page.goto('/demo');
  const draft = page.getByRole('textbox', { name: 'Message', exact: true });
  await draft.fill('First chat draft');
  await page.getByText('Isha Rao', { exact: true }).first().click();
  await expect(draft).toHaveValue('');
  await page.getByLabel('Search conversations').fill('hikers');
  await page.locator('.row').first().click();
  await expect(draft).toHaveValue('First chat draft');
  await page.getByLabel('Find messages').click();
  await page.getByLabel('Search messages').fill('lake');
  await expect(page.locator('article')).toHaveCount(1);
  await page.getByLabel('Close search').click();
  await page.getByLabel('Conversation details').click();
  await page.getByText('Unpin', { exact: true }).click();
  await page.getByText('Mute badge').click();
  await expect(page.getByText('Unmute')).toBeVisible();
  await page.getByLabel('Search conversations').clear();
  await page.getByRole('button', { name: 'Channels' }).click();
  await page.locator('.row').click();
  await expect(draft).toHaveCount(0);
  await expect(
    page.getByText('Only channel admins can post here.'),
  ).toBeVisible();
});
test('Mobile navigation, emoji, new chat and exit', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/demo');
  await page.getByText('Weekend Hikers').first().click();
  await expect(page.getByLabel('Back to chats')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  if (process.env['CAPTURE'])
    await page.screenshot({ path: 'docs/mobile.png' });
  await page.getByLabel('Choose emoji').click();
  await page.getByText('🎉', { exact: true }).click();
  await page.getByLabel('Send message').click();
  await expect(page.locator('article').last()).toContainText('🎉');
  await page.getByLabel('Back to chats').click();
  await page.getByLabel('New message').click();
  await page.locator('.picker').getByText('Tara Desai').click();
  await expect(page.locator('header')).toContainText('Tara Desai');
  expect(await page.evaluate(() => document.body.scrollWidth)).toBe(375);
  await page.getByLabel('Back to chats').click();
  await page.getByLabel('Exit demo').click();
  await expect(page).toHaveURL(/login/);
});
test('Landing page, responsive layout and guest message tools', async ({
  page,
}) => {
  await page.goto('/');
  await expect(
    page.getByRole('heading', { name: /Plans start/ }),
  ).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() =>
    Promise.all(document.getAnimations().map((a) => a.finished)),
  );
  if (process.env['CAPTURE'])
    await page.screenshot({ path: 'docs/home.png', fullPage: true });
  for (const width of [320, 390, 768, 1024]) {
    await page.setViewportSize({ width, height: 844 });
    const layout = await page.evaluate(() => ({
      width: innerWidth,
      scrollWidth: document.querySelector('main')!.scrollWidth,
      overflow: [...document.querySelectorAll('main *')]
        .filter((el) => el.getBoundingClientRect().right > innerWidth + 1)
        .slice(0, 12)
        .map((el) => ({
          tag: el.tagName,
          class: String(el.className).slice(0, 90),
          right: Math.round(el.getBoundingClientRect().right),
        })),
    }));
    expect(layout.scrollWidth, JSON.stringify(layout)).toBeLessThanOrEqual(
      width,
    );
  }
  await page.getByText('Try the demo').click();
  const actions = page.getByLabel('Message actions').last();
  await actions.click();
  await page.getByRole('button', { name: '❤️', exact: true }).click();
  await expect(page.locator('.reaction')).toHaveText('❤️ 1');
  await actions.click();
  await page.getByText('Save message', { exact: true }).click();
  await page.getByRole('button', { name: 'Saved messages' }).click();
  await page.locator('.surface button:not(.dismiss)').first().click();
  await expect(page.locator('.surface p')).toBeVisible();
  await page.getByLabel('Close tools').click();
  await actions.click();
  await page.getByText('Reply', { exact: true }).click();
  await page
    .getByRole('textbox', { name: 'Message', exact: true })
    .fill('Sounds great');
  await page.getByLabel('Send message').click();
  await expect(page.locator('article').last().locator('.quote')).toBeVisible();
  await actions.click();
  await page.getByText('Pin message', { exact: true }).click();
  await expect(page.locator('.pinned')).toContainText('Sounds great');
  await page.getByLabel('Conversation details').click();
  await page.getByText('Archive', { exact: true }).click();
  await page.getByLabel('Archived chats').click();
  await expect(page.locator('.row')).toHaveCount(1);
});

test('Public shell reopens offline without caching private routes', async ({
  page,
  context,
}) => {
  await page.goto('/demo');
  await expect(page.locator('article')).toHaveCount(6);
  await page.evaluate(async () => {
    await navigator.serviceWorker.register('/sw.js');
    await navigator.serviceWorker.ready;
  });
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  const files = await page.evaluate(async () => {
    const keys = await caches.keys();
    return (
      await Promise.all(
        keys.map(async (key) =>
          (await (await caches.open(key)).keys()).map((r) => r.url),
        ),
      )
    ).flat();
  });
  expect(files.length).toBeGreaterThan(4);
  expect(
    files.every((url) =>
      /^http:\/\/127\.0\.0\.1:4193\/[^?]+\.(css|js|html|svg|png|woff2)$/.test(
        url,
      ),
    ),
  ).toBeTruthy();
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('article')).toHaveCount(6);
});

test('Keyboard search finds messages without disturbing a draft', async ({
  page,
}) => {
  await page.goto('/demo');
  const composer = page.getByRole('textbox', { name: 'Message', exact: true });
  await composer.fill('A private draft');
  await page.keyboard.press('Control+k');
  await expect(page.getByLabel('Search messages')).toBeFocused();
  await page.keyboard.type('lake');
  await expect(page.locator('article')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(composer).toHaveValue('A private draft');
});

test('LoopStudio, LoopFind, folders and multiline composer work in the guest demo', async ({
  page,
}) => {
  await page.goto('/demo');
  await page.getByLabel('LoopStudio').click();
  await expect(page.getByRole('heading', { name: 'LoopStudio' })).toBeVisible();
  await page.getByRole('button', { name: 'dark', exact: true }).click();
  await expect(page.locator('body')).toHaveClass(/dark-mode/);
  await page.getByLabel('Glass intensity').selectOption('low');
  await page.getByRole('button', { name: 'Ocean teal' }).click();
  expect(await page.locator('html').getAttribute('data-glass')).toBe('low');
  if (process.env['CAPTURE'])
    await page.screenshot({ path: 'docs/studio.png', fullPage: true });
  await page.getByRole('button', { name: 'Reset appearance' }).click();
  await page.getByText('Demo inbox').click();
  const draft = page.getByRole('textbox', { name: 'Message', exact: true });
  await draft.fill('First line');
  await draft.press('Shift+Enter');
  await draft.pressSequentially('Second line');
  await expect(draft).toHaveValue('First line\nSecond line');
  await draft.press('Enter');
  await expect(page.locator('article').last()).toContainText('Second line');
  await page.getByLabel('Conversation details').click();
  await page.getByText('Private folder').locator('select').selectOption('Work');
  await page.getByRole('button', { name: 'Work', exact: true }).click();
  await expect(page.locator('.row')).toHaveCount(1);
  await page.keyboard.press('Control+Shift+k');
  await expect(page.getByRole('dialog', { name: 'LoopFind' })).toBeVisible();
  await page.getByLabel('Search across workspace').fill('Second line');
  await expect(page.locator('.palette')).toContainText('Second line');
  await page.getByRole('button', { name: 'Close LoopFind' }).click();
  await page.getByLabel('LoopFocus').click();
  await expect(page.getByRole('heading', { name: 'LoopFocus' })).toBeVisible();
  await page.getByText('Exit Focus').click();
});

test('A valid install manifest and local app icons are served', async ({
  page,
  request,
}) => {
  await page.goto('/');
  await expect(page.locator('link[rel=manifest]')).toHaveAttribute(
    'href',
    'assets/pwa/manifest.webmanifest',
  );
  const result = await request.get('/assets/pwa/manifest.webmanifest');
  expect(result.ok()).toBeTruthy();
  const manifest = await result.json();
  expect(manifest.display).toBe('standalone');
  expect(manifest.scope).toBe('/');
  for (const icon of manifest.icons) {
    const res = await request.get('/assets/pwa/' + icon.src);
    expect(res.ok()).toBeTruthy();
  }
});

test('Landing demonstrations are interactive, labeled and fit mobile', async ({
  page,
}) => {
  await page.goto('/');
  await expect(
    page.getByRole('heading', { name: /Plans start/ }),
  ).toBeVisible();
  await page
    .getByRole('button', { name: /Isha Rao/ })
    .first()
    .click();
  await expect(page.locator('.preview-chat')).toContainText(
    'I just sent the design notes.',
  );
  await page.getByLabel('React to the sample message').click();
  await expect(page.getByLabel('React to the sample message')).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await page.getByLabel('Pack the camera').check();
  await expect(page.getByLabel('Pack the camera')).toBeChecked();
  await page.getByRole('button', { name: 'Sample rose' }).click();
  await expect(
    page.getByRole('button', { name: 'Sample rose' }),
  ).toHaveAttribute('aria-pressed', 'true');
  await page.getByLabel('Search sample messages').fill('coffee');
  await expect(page.locator('.find-visual button')).toHaveCount(1);
  await page.getByLabel('Search sample messages').fill('xyz no match');
  await expect(page.getByText('No matching sample messages.')).toBeVisible();
  const focus = page.locator('.focus-visual');
  await focus.getByRole('button', { name: 'On', exact: true }).click();
  await expect(focus.locator('.focus-row')).toHaveCount(3);
  await focus.getByRole('button', { name: 'Off', exact: true }).click();
  await expect(focus.locator('.focus-row')).toHaveCount(2);
  await page.getByLabel('Search sample messages').clear();
  for (const width of [320, 375, 768, 1024, 1400]) {
    await page.setViewportSize({ width, height: 850 });
    const layout = await page.evaluate(() => ({
      width: innerWidth,
      scrollWidth: document.querySelector('main')!.scrollWidth,
      overflow: [...document.querySelectorAll('main *')]
        .filter((el) => el.getBoundingClientRect().right > innerWidth + 1)
        .slice(0, 12)
        .map((el) => ({
          tag: el.tagName,
          class: String(el.className).slice(0, 90),
          right: Math.round(el.getBoundingClientRect().right),
        })),
    }));
    expect(layout.scrollWidth, JSON.stringify(layout)).toBeLessThanOrEqual(
      width,
    );
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => document.fonts.ready);
  if (process.env['CAPTURE'])
    await page.screenshot({
      path: 'docs/refinement-home-mobile.png',
      fullPage: true,
    });
  await page.goto('/register');
  await expect(page.getByLabel('Display name')).toBeVisible();
  if (process.env['CAPTURE'])
    await page.screenshot({
      path: 'docs/refinement-register-mobile.png',
      fullPage: true,
    });
});

test('Archive, folders, focus and saved-message navigation cannot leave a hidden active chat', async ({
  page,
}) => {
  await page.goto('/demo');
  const input = page.getByRole('textbox', { name: 'Message', exact: true });
  await input.fill('Preserve this private example draft');
  await page.getByLabel('Archived chats').click();
  await expect(page.getByText('Nothing archived yet')).toBeVisible();
  await expect(input).toHaveCount(0);
  await page.getByLabel('Messages', { exact: true }).click();
  await expect(input).toHaveValue('Preserve this private example draft');
  await page.getByLabel('Conversation details').click();
  await page.getByText('Private folder').locator('select').selectOption('Work');
  await page.getByRole('button', { name: 'Personal', exact: true }).click();
  await expect(page.getByText('No matching chats')).toBeVisible();
  await expect(input).toHaveCount(0);
  await page.getByRole('button', { name: 'Work', exact: true }).click();
  await expect(input).toHaveValue('Preserve this private example draft');
  await page.getByLabel('Conversation details').click();
  await page.getByText('Archive', { exact: true }).click();
  await expect(input).toHaveCount(0);
  await page.getByLabel('Archived chats').click();
  await expect(page.locator('.row')).toHaveCount(1);
  await expect(input).toHaveValue('Preserve this private example draft');
  await page.getByLabel('Conversation details').click();
  await page.getByText('Restore', { exact: true }).click();
  await expect(page.getByText('Nothing archived yet')).toBeVisible();
  await page.getByLabel('Messages', { exact: true }).click();
  await expect(
    page.locator('.row').filter({ hasText: 'Weekend Hikers' }),
  ).toBeVisible();
  await page.getByLabel('LoopFocus').click();
  await expect(page.locator('.row')).toHaveCount(2);
  await page.getByText('Exit Focus').click();
  await expect(page.locator('.row')).toHaveCount(9);
});

test('Every Studio accent and mode maintains contrast, layout and opaque tools', async ({
  page,
}) => {
  test.setTimeout(60000);
  await page.goto('/demo/studio');
  const contrast = () =>
    page.evaluate(() => {
      const cn = document.createElement('canvas');
      cn.width = cn.height = 1;
      const ctx = cn.getContext('2d')!;
      const rgb = (color: string) => {
        ctx.clearRect(0, 0, 1, 1);
        ctx.fillStyle = color;
        ctx.fillRect(0, 0, 1, 1);
        return Array.from(ctx.getImageData(0, 0, 1, 1).data).slice(0, 3);
      };
      const lum = (a: number[]) =>
        a
          .map((x) => x / 255)
          .map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4))
          .reduce((s, c, i) => s + c * [0.2126, 0.7152, 0.0722][i], 0);
      const ratio = (a: string, b: string) => {
        const v = [lum(rgb(a)), lum(rgb(b))].sort((x, y) => y - x);
        return (v[0] + 0.05) / (v[1] + 0.05);
      };
      const root = getComputedStyle(document.body),
        bubble = document.querySelector('.bubble.mine')!;
      return {
        primary: ratio('#fff', root.getPropertyValue('--brand').trim()),
        message: ratio(
          getComputedStyle(bubble).color,
          getComputedStyle(bubble).backgroundColor,
        ),
        muted: ratio(
          root.getPropertyValue('--muted'),
          root.getPropertyValue('--panel'),
        ),
      };
    });
  for (const mode of ['light', 'dark']) {
    await page.getByRole('button', { name: mode, exact: true }).click();
    await expect(page.locator('body')).toHaveClass(new RegExp(mode + '-mode'));
    for (const accent of [
      'Electric blue',
      'Ocean teal',
      'Slate',
      'Violet',
      'Rose',
      'Amber',
    ]) {
      await page.getByRole('button', { name: accent, exact: true }).click();
      await expect(
        page.getByRole('button', { name: accent, exact: true }),
      ).toHaveAttribute('aria-pressed', 'true');
      const ratios = await contrast();
      expect(ratios.primary).toBeGreaterThanOrEqual(4.5);
      expect(ratios.message).toBeGreaterThanOrEqual(4.5);
      expect(ratios.muted).toBeGreaterThanOrEqual(4.5);
    }
  }
  await page.getByLabel('Message wallpaper').selectOption('grid');
  await page.getByLabel('Layout density').selectOption('compact');
  await page.getByLabel('Bubble shape').selectOption('compact');
  await page.getByLabel('Reduce transparency').check();
  await page.getByLabel('Reduce motion').check();
  expect(await page.locator('html').getAttribute('data-wallpaper')).toBe(
    'grid',
  );
  expect(await page.locator('html').getAttribute('data-density')).toBe(
    'compact',
  );
  expect(await page.locator('html').getAttribute('data-motion')).toBe('false');
  if (process.env['CAPTURE'])
    await page.screenshot({
      path: 'docs/refinement-studio-dark.png',
      fullPage: true,
    });
  await page.getByRole('link', { name: 'Demo inbox' }).click();
  await page.getByLabel('LoopFind').click();
  await expect(page.getByRole('dialog', { name: 'LoopFind' })).toBeVisible();
  expect(
    await page
      .locator('.palette')
      .evaluate((e) => getComputedStyle(e).backgroundColor),
  ).not.toBe('transparent');
  if (process.env['CAPTURE'])
    await page.screenshot({ path: 'docs/refinement-find-dark.png' });
  await page.getByLabel('Close LoopFind').click();
  await page.setViewportSize({ width: 768, height: 850 });
  if (process.env['CAPTURE'])
    await page.screenshot({ path: 'docs/refinement-tablet.png' });
  expect(await page.evaluate(() => document.body.scrollWidth)).toBe(768);
  await page.setViewportSize({ width: 375, height: 812 });
  // Desktop selection can be carried to mobile but the list remains accessible.
  if (await page.getByLabel('Back to chats').isVisible())
    await page.getByLabel('Back to chats').click();
  await page.getByLabel('More workspace actions').click();
  await expect(
    page.getByRole('dialog', { name: 'More workspace actions' }),
  ).toBeVisible();
  if (process.env['CAPTURE'])
    await page.screenshot({ path: 'docs/refinement-mobile-menu.png' });
  await page.getByLabel('Close workspace actions').click();
  await page.locator('.row').first().click();
  await expect(page.getByLabel('Back to chats')).toBeVisible();
  if (process.env['CAPTURE'])
    await page.screenshot({ path: 'docs/refinement-mobile-dark.png' });
  expect(await page.evaluate(() => document.body.scrollWidth)).toBe(375);
  const composer = page.getByRole('textbox', { name: 'Message', exact: true });
  const rect = await composer.boundingBox();
  expect(rect!.y + rect!.height).toBeLessThanOrEqual(812);
  await page.getByLabel('Back to chats').click();
  await page.getByLabel('More workspace actions').click();
  await page
    .getByRole('dialog')
    .getByRole('link', { name: 'LoopStudio' })
    .click();
  await page.getByRole('button', { name: 'Reset appearance' }).click();
  await page.getByRole('button', { name: 'system', exact: true }).click();
  expect(await page.locator('html').getAttribute('data-glass')).toBe(
    'balanced',
  );
});

test('Isolated review routes render real layouts and fictional controls with no backend', async ({
  page,
  request,
}) => {
  // Build the actual preview configuration in a separate output directory.
  // The production browser tests keep their original server/output untouched.
  test.setTimeout(180000);
  const { execFile, spawn } = await import('node:child_process');
  const { promisify } = await import('node:util');
  const { mkdtemp, mkdir, symlink, rm } = await import('node:fs/promises');
  const { tmpdir } = await import('node:os');
  const { resolve, join } = await import('node:path');
  const run = promisify(execFile);
  const work = await mkdtemp(join(tmpdir(), 'chatloop-review-browser-'));
  const output = resolve('dist/review-browser-test');
  let server: ReturnType<typeof spawn> | undefined;
  try {
    await run(
      process.execPath,
      [
        resolve('node_modules/@angular/cli/bin/ng.js'),
        'build',
        '-c',
        'production,preview',
        '--output-path',
        output,
      ],
      { maxBuffer: 4 * 1024 * 1024 },
    );
    await mkdir(join(work, 'dist', 'chatloop'), { recursive: true });
    await symlink(
      join(output, 'browser'),
      join(work, 'dist', 'chatloop', 'browser'),
      'dir',
    );
    await symlink(resolve('scripts'), join(work, 'scripts'), 'dir');
    await run(
      process.execPath,
      [resolve('scripts/postbuild.mjs'), '--preview'],
      { cwd: work },
    );
    // Use the same server and strict generated preview headers on a distinct port.
    const base = 'http://127.0.0.1:4194';
    server = spawn(process.execPath, [resolve('tests/serve.mjs')], {
      cwd: work,
      env: { ...process.env, CHATLOOP_SERVE_PORT: '4194' },
      stdio: 'ignore',
    });
    await expect
      .poll(
        async () => {
          try {
            return (await request.get(base + '/')).ok();
          } catch {
            return false;
          }
        },
        { timeout: 10000 },
      )
      .toBeTruthy();
    await page.unroute('**/*');
    const outside: string[] = [];
    await page.route('**/*', (route) => {
      const origin = new URL(route.request().url()).origin;
      if (origin === base) return route.continue();
      outside.push(origin);
      return route.abort();
    });
    const response = await page.goto(base + '/login');
    expect(await response!.headerValue('content-security-policy')).toContain(
      "connect-src 'self'",
    );
    expect(await response!.headerValue('content-security-policy')).toContain(
      "frame-src 'none'",
    );
    expect(await response!.headerValue('x-robots-tag')).toBe(
      'noindex, nofollow',
    );
    await expect(
      page.getByRole('heading', { name: 'Welcome back' }),
    ).toBeVisible();
    await expect(
      page.getByText('Visual preview only.', { exact: true }),
    ).toBeVisible();
    await expect(page.locator('input[name=email]')).toHaveAttribute(
      'readonly',
      '',
    );
    await expect(page.locator('input[name=password]')).toHaveAttribute(
      'readonly',
      '',
    );
    await page.getByRole('button', { name: 'Google', exact: true }).click();
    await expect(page.getByRole('status')).toContainText('no sign-in');
    await page.getByRole('button', { name: 'GitHub', exact: true }).click();
    await expect(page.getByRole('status')).toContainText('no sign-in');
    await page
      .getByRole('link', { name: 'Create account', exact: true })
      .click();
    await expect(
      page.getByRole('heading', { name: 'Create your account' }),
    ).toBeVisible();
    await expect(page.locator('input[name=display]')).toHaveAttribute(
      'readonly',
      '',
    );
    await page.getByRole('button', { name: /Create account/ }).click();
    await expect(page.getByRole('status')).toContainText('no sign-in');
    await page.getByRole('link', { name: 'Back to sign in' }).click();
    await page.getByRole('link', { name: 'Forgot password?' }).click();
    await expect(
      page.getByRole('heading', { name: 'Reset password' }),
    ).toBeVisible();
    await page.getByRole('button', { name: /Send reset link/ }).click();
    await expect(page.getByRole('status')).toContainText('no sign-in');

    await page.goto(base + '/demo/find');
    await expect(page.getByRole('dialog', { name: 'LoopFind' })).toBeVisible();
    await page.getByLabel('Search across workspace').fill('lake');
    await expect(page.locator('.palette')).toContainText('Meet at the lake');
    await page.getByLabel('Close LoopFind').click();
    await page.goto(base + '/demo/focus');
    await expect(
      page.getByRole('heading', { name: 'LoopFocus' }),
    ).toBeVisible();
    await expect(page.locator('.row')).toHaveCount(2);
    await page.getByText('Exit Focus').click();
    await expect(page.locator('.row')).toHaveCount(9);

    await page.goto(base + '/demo/space');
    await expect(
      page.getByRole('heading', { name: 'LoopSpace' }),
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: /Save item/ }),
    ).toBeDisabled();
    await page.getByLabel('Search LoopSpace').fill('camera');
    await expect(page.locator('.library article')).toHaveCount(2);
    await page.getByRole('button', { name: 'checklist', exact: true }).click();
    await expect(page.locator('.library article')).toHaveCount(1);
    await page.getByLabel('Mark complete').check();
    await expect(page.getByRole('status')).toContainText('locally only');
    await page.reload();
    await expect(page.getByLabel('Mark complete')).not.toBeChecked();

    await page.goto(base + '/demo/shield');
    await expect(
      page.getByRole('heading', { name: 'Settings · LoopShield' }),
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Link Google', exact: true }),
    ).toBeDisabled();
    await expect(
      page.getByRole('button', { name: /Delete account/ }),
    ).toBeDisabled();
    const online = page.getByLabel(/Show when/);
    await online.check();
    await page
      .getByRole('button', { name: 'Save preferences (preview)' })
      .click();
    await expect(page.getByRole('status')).toContainText('Nothing was saved');
    await page.reload();
    await expect(page.getByLabel(/Show when/)).not.toBeChecked();

    await page.goto(base + '/app/chats');
    await expect(
      page.getByRole('heading', { name: 'ChatLoop 4.0 review preview' }),
    ).toBeVisible();
    expect(outside, 'Preview initiated no external network requests').toEqual(
      [],
    );
  } finally {
    server?.kill();
    await rm(work, { recursive: true, force: true });
    await rm(output, { recursive: true, force: true });
  }
});
