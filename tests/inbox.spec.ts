import { openWorkspace } from './workspace-navigation';
import { test, expect } from '@playwright/test';
import { join } from 'node:path';
import { readFileSync } from 'node:fs';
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
  await page.goto('/a-page-not-in-chatloop');
  await expect(page.getByRole('heading', { name: 'This page isn’t available' })).toBeVisible();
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
  await draft.fill('<img src=x onerror=window.auditInjected=1>');
  await draft.press('Enter');
  await expect(page.locator('article').last()).toContainText('<img src=x onerror=window.auditInjected=1>');
  await expect(page.locator('article').last().locator('img')).toHaveCount(0);
  expect(await page.evaluate(()=>Boolean((window as any).auditInjected))).toBe(false);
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
  await page.getByRole('button',{name:'Mute',exact:true}).click();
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
  await openWorkspace(page,'Exit demo');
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
  await openWorkspace(page,'Saved messages');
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
  await page.getByRole('button', { name: 'Archive', exact: true }).click();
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
  await openWorkspace(page,'LoopStudio');
  await expect(page.getByRole('heading', { name: 'LoopStudio' })).toBeVisible();
  await page.getByRole('button', { name: 'dark', exact: true }).click();
  await expect(page.locator('body')).toHaveClass(/dark-mode/);
  await page.locator('#glass').press('Home');
  await page.getByRole('button', { name: 'Ocean teal' }).click();
  expect(await page.locator('html').getAttribute('data-glass')).toBe('low');
  if (process.env['CAPTURE'])
    await page.screenshot({ path: 'docs/studio.png', fullPage: true });
  await page.getByRole('button', { name: 'Reset appearance' }).click();
  await openWorkspace(page,'Demo inbox');
  const draft = page.getByRole('textbox', { name: 'Message', exact: true });
  await draft.fill('First line');
  await draft.press('Shift+Enter');
  await draft.pressSequentially('Second line');
  await expect(draft).toHaveValue('First line\nSecond line');
  await draft.press('Enter');
  await expect(page.locator('article').last()).toContainText('Second line');
  await page.getByLabel('Conversation details').click();
  await page.getByText('Private folder').locator('select').selectOption('Work');
  await page.getByLabel('Conversation folders').selectOption('Work');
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
  const tour = page.getByRole('group',{name:'Product showcase'});
  await tour.getByRole('button',{name:'LoopSpace',exact:true}).click();
  await page.getByLabel('Pack the camera').check();
  await expect(page.getByLabel('Pack the camera')).toBeChecked();
  await tour.getByRole('button',{name:'LoopStudio',exact:true}).click();
  await page.getByRole('button', { name: 'Sample rose' }).click();
  await expect(
    page.getByRole('button', { name: 'Sample rose' }),
  ).toHaveAttribute('aria-pressed', 'true');
  await tour.getByRole('button',{name:'LoopFind',exact:true}).click();
  await page.getByLabel('Search sample messages').fill('coffee');
  await expect(page.locator('.find-visual button')).toHaveCount(1);
  await page.getByLabel('Search sample messages').fill('xyz no match');
  await expect(page.getByText('No matching sample messages.')).toBeVisible();
  await page.getByLabel('Search sample messages').clear();
  await tour.getByRole('button',{name:'LoopFocus',exact:true}).click();
  const focus = page.locator('.focus-visual');
  const focusToggle = page.getByRole('switch',{name:'Toggle showcase focus'});
  await focusToggle.click();
  await expect(focus.locator('.focus-row')).toHaveCount(3);
  await focusToggle.click();
  await expect(focus.locator('.focus-row')).toHaveCount(2);
  for (const feature of ['Messages','LoopSpace','LoopStudio','LoopFind','LoopShield','LoopFocus']) {
    const choice = tour.getByRole('button',{name:feature,exact:true});
    await choice.click();
    await expect(choice).toHaveAttribute('aria-pressed','true');
    await expect(page.locator('.showcase-header')).toContainText(feature);
  }
  await page.getByLabel('Next showcase').click();
  await expect(tour.getByRole('button',{name:'Messages',exact:true})).toHaveAttribute('aria-pressed','true');
  const device = page.getByRole('group',{name:'Preview device'});
  await device.getByRole('button',{name:'Mobile',exact:true}).click();
  await expect(page.locator('.preview-frame')).toHaveClass(/phone/);
  await device.getByRole('button',{name:'Tablet',exact:true}).click();
  await expect(page.locator('.preview-frame')).toHaveClass(/tablet/);
  await device.getByRole('button',{name:'Desktop',exact:true}).click();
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
  await page.getByLabel('Conversation folders').selectOption('Personal');
  await expect(page.getByText('No matching chats')).toBeVisible();
  await expect(input).toHaveCount(0);
  await page.getByLabel('Conversation folders').selectOption('Work');
  await expect(input).toHaveValue('Preserve this private example draft');
  await page.getByLabel('Conversation details').click();
  await page.getByRole('button', { name: 'Archive', exact: true }).click();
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
  test.setTimeout(120000);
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
  const wallpapers = new Set<string>();
  for (const [wallpaper, label] of [['mist','Soft mist'], ['plain','Plain'], ['grid','Grid']]) {
    await page.getByRole('group', { name: 'Message wallpaper' }).getByRole('button', { name: label, exact: true }).click();
    await expect(page.locator('html')).toHaveAttribute('data-wallpaper', wallpaper);
    wallpapers.add(await page.locator('.preview-window').evaluate((el) => getComputedStyle(el).backgroundImage));
  }
  expect(wallpapers.size).toBe(3);
  for (const glass of ['low', 'balanced', 'high']) {
    const slider = page.locator('#glass');
    await slider.press('Home');
    if (glass === 'balanced') await slider.press('ArrowRight');
    if (glass === 'high') await slider.press('End');
    await expect(page.locator('html')).toHaveAttribute('data-glass', glass);
  }
  const widthSlider = page.getByRole('slider', { name: /Desktop inbox width/ });
  await widthSlider.press('End');
  expect(await page.locator('html').evaluate((el) => el.style.getPropertyValue('--inbox-width'))).toBe('440px');
  await widthSlider.press('Home');
  expect(await page.locator('html').evaluate((el) => el.style.getPropertyValue('--inbox-width'))).toBe('260px');
  await page.getByRole('group',{name:'Layout density'}).getByRole('button',{name:'compact',exact:true}).click();
  await page.getByRole('group',{name:'Bubble shape'}).getByRole('button',{name:'compact',exact:true}).click();
  await page.locator('#font-size').press('End');
  await expect(page.locator('#font-size')).toHaveValue('19');
  await page.locator('#animation').press('End');
  await expect(page.locator('html')).toHaveAttribute('data-animation','rich');
  await page.getByRole('button',{name:'Mobile preview',exact:true}).click();
  await expect(page.locator('.device-stage')).toHaveClass(/mobile/);
  await page.getByRole('button',{name:'Desktop preview',exact:true}).click();
  await page.getByLabel('Reduce transparency').check();
  await page.getByLabel('Reduce motion').check();
  await page.reload();
  await expect(page.locator('#font-size')).toHaveValue('19');
  await expect(page.getByLabel('Reduce motion')).toBeChecked();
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
  await openWorkspace(page,'Demo inbox');
  expect(await page.locator('article .bubble p').first().evaluate(el => getComputedStyle(el).fontSize)).toBe('19px');
  await page.getByLabel('LoopFind').click();
  await expect(page.getByRole('dialog', { name: 'LoopFind' })).toBeVisible();
  expect(
    await page
      .locator('.palette')
      .evaluate((e) => getComputedStyle(e).backgroundColor),
  ).not.toBe('transparent');
  expect(await page.locator('.palette').evaluate((el) => getComputedStyle(el).animationName)).toBe('none');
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
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(page.locator('body')).toHaveClass(/dark-mode/);
  await page.emulateMedia({ colorScheme: 'light' });
  await expect(page.locator('body')).toHaveClass(/light-mode/);
  expect(await page.locator('html').getAttribute('data-glass')).toBe(
    'balanced',
  );
});

test('Isolated review routes render real layouts and fictional controls with no backend', async ({
  page,
}) => {
  test.setTimeout(120000);
  page.setDefaultTimeout(10000);
  page.setDefaultNavigationTimeout(15000);
  const base = 'http://127.0.0.1:4194';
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
  await expect(page.locator('input[name=password]')).toHaveValue('');
  await expect(page.getByRole('button',{name:'Show',exact:true})).toBeDisabled();
  const authTour=page.getByRole('group',{name:'Authentication visual showcase'});
  await authTour.getByRole('button',{name:'Show LoopSpace',exact:true}).click();
  await expect(authTour.getByRole('button',{name:'Show LoopSpace',exact:true})).toHaveAttribute('aria-pressed','true');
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

  await page.goto(base + '/action?mode=verifyEmail');
  await expect(page.getByRole('heading', { name: 'Verify your email' })).toBeVisible();
  await page.getByRole('button', { name: 'Verify email' }).click();
  await expect(page.getByRole('status')).toContainText('no sign-in');
  await page.goto(base + '/action?mode=resetPassword');
  await expect(page.getByRole('heading', { name: 'Choose a new password' })).toBeVisible();
  await page.getByRole('button', { name: 'Save password' }).click();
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
  await page.getByRole('button',{name:'New note',exact:true}).click();
  await expect(page.getByRole('dialog',{name:'Create item'})).toBeVisible();
  await expect(page.getByRole('button', { name: /Save item/ })).toBeDisabled();
  await page.getByLabel('Close editor').click();
  await expect(page.getByRole('dialog',{name:'Create item'})).not.toBeVisible();
  await page.getByLabel('Search LoopSpace').fill('camera');
  await expect(page.locator('.library article')).toHaveCount(2);
  await page.getByRole('button', { name: 'checklist', exact: true }).click();
  await expect(page.locator('.library article')).toHaveCount(1);
  await page.locator('.library article input[type=checkbox]').check();
  await expect(page.getByRole('status')).toContainText('Checklist updated in this guest session');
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
    .getByRole('button', { name: 'Save preferences (guest)' })
    .click();
  await expect(page.getByRole('status')).toContainText('Preferences saved for this guest session');
  await page.reload();
  await expect(page.getByLabel(/Show when/)).not.toBeChecked();
  await openWorkspace(page,'LoopStudio');
  await expect(page).toHaveURL(/demo\/shield\?section=appearance/);
  await expect(page.getByRole('heading',{name:'LoopStudio',exact:true})).toBeVisible();
  await expect(page.getByRole('navigation',{name:'Workspace settings navigation'})).toHaveCount(1);
  await page.getByRole('button',{name:'dark',exact:true}).click();
  await expect(page.locator('body')).toHaveClass(/dark-mode/);
  await page.getByRole('button',{name:'Reset appearance',exact:true}).click();
  await page.getByRole('link',{name:/Privacy LoopShield/}).click();
  await expect(page.getByRole('heading',{name:'Settings · LoopShield'})).toBeVisible();
  await page.goto(base + '/app/chats');
  await expect(
    page.getByRole('heading', { name: 'ChatLoop review preview' }),
  ).toBeVisible();
  expect(outside, 'Preview initiated no external network requests').toEqual(
    [],
  );
});

test('LoopFind is a keyboard-operable categorized workspace search on phone to 4K', async ({ page }) => {
  test.setTimeout(90000);
  await page.goto('/demo');
  for (const width of [320, 360, 375, 390, 430, 768, 1024, 1280, 1440, 1920, 2560, 3840]) {
    await page.setViewportSize({ width, height: width === 3840 ? 2160 : width >= 1920 ? 1080 : 812 });
    if (width <= 760 && await page.getByLabel('Back to chats').isVisible())
      await page.getByLabel('Back to chats').click();
    await page.getByLabel('LoopFind', { exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'LoopFind' });
    const search = page.getByLabel('Search across workspace');
    await expect(dialog).toBeVisible();
    await expect(search).toBeFocused();
    expect(await page.evaluate(() => document.body.scrollWidth)).toBe(width);
    const rect = await page.locator('.palette').boundingBox();
    expect(rect!.x).toBeGreaterThanOrEqual(0);
    expect(rect!.x + rect!.width).toBeLessThanOrEqual(width + 1);
    if (width >= 1024) expect(rect!.width).toBeGreaterThanOrEqual(790);
    await search.fill('weekend');
    await expect(page.locator('.palette mark').first()).toBeVisible();
    await search.press('ArrowDown');
    await expect(page.locator('.palette [data-search-result]').first()).toBeFocused();
    await page.keyboard.press('ArrowUp');
    await expect(search).toBeFocused();
    await page.getByRole('button', { name: 'People', exact: true }).click();
    await search.fill('zz-not-a-user');
    await expect(page.getByText('No matching results', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Files', exact: true }).click();
    await expect(page.locator('.palette .palette-coverage')).toContainText('all fictional conversations in this guest session');
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
  }
  await page.setViewportSize({ width: 375, height: 812 });
  await page.locator('.row').first().click();
  await expect(page.getByLabel('Preview attachment options (guest)')).toBeVisible();
  await expect(page.getByLabel('Attach media or PDF')).toHaveCount(0);
  await expect(page.getByLabel('Record voice message')).toHaveCount(0);
  const composer = page.getByRole('textbox', { name: 'Message', exact: true });
  expect((await composer.boundingBox())!.y + (await composer.boundingBox())!.height).toBeLessThanOrEqual(812);
});

test('Every public review surface fits widths from 320 px to 4K', async ({ page }) => {
  test.setTimeout(300000);
  await page.unroute('**/*');
  const base = 'http://127.0.0.1:4194';
  const outside: string[] = [];
  await page.route('**/*', (route) => {
    const origin = new URL(route.request().url()).origin;
    if (origin === base) return route.continue();
    outside.push(origin);
    return route.abort();
  });
  const routes = ['/', '/login', '/register', '/forgot-password', '/action?mode=verifyEmail', '/action?mode=resetPassword', '/auth/action?mode=verifyAndChangeEmail', '/auth/action?mode=recoverEmail', '/demo', '/demo/space', '/demo/studio', '/demo/shield', '/demo/shield?section=appearance', '/demo/shield?section=notifications', '/demo/shield?section=storage', '/demo/shield?section=folders', '/demo/find', '/demo/focus', '/preview-unavailable'];
  for (const mode of ['light','dark'] as const) {
    await page.emulateMedia({colorScheme:mode});
  for (const path of routes) {
    await page.goto(base + path);
    await expect(page.locator('h1').first()).toBeVisible();
    await expect(page.locator('body')).toHaveClass(new RegExp(mode+'-mode'));
    for (const width of [320, 360, 375, 390, 430, 768, 1024, 1280, 1440, 1920, 2560, 3840]) {
      await page.setViewportSize({ width, height: width === 3840 ? 2160 : 850 });
      const layout = await page.evaluate(() => ({
        width: document.documentElement.scrollWidth,
        overflow: Array.from(document.querySelectorAll('main, .palette, .auth-card, .auth-form-zone, .studio-body, .studio-controls, .space-body, .space-grid, .library, .preview-frame, .workspace'))
          .filter((el) => el.getClientRects().length && getComputedStyle(el).display !== 'none')
          .map((el) => ({ element: el.className || el.tagName, x: el.getBoundingClientRect().left, right: el.getBoundingClientRect().right }))
          .filter((el) => el.x < -1 || el.right > innerWidth + 1),
      }));
      expect(layout.width, path + ' width ' + width).toBe(width);
      expect(layout.overflow, path + ' major surface overflow ' + width).toEqual([]);
      if (process.env['SCREENSHOT_DIR'] && [390, 1440].includes(width)) {
        if (path === '/demo/find') await page.getByLabel('Search across workspace').fill('weekend');
        const file=path==='/'?'landing':path.replace(/^\//,'').replace(/[\/?=]/g,'-');
        await page.screenshot({path:join(process.env['SCREENSHOT_DIR'],mode+'-'+(width===390?'mobile':'desktop')+'-'+file+'.jpg'),type:'jpeg',quality:88,animations:'disabled',fullPage:!['/demo','/demo/find','/demo/focus'].includes(path)});
      }
    }
  }
  }
  expect(outside).toEqual([]);
});

test('Integrated workspace, real inbox resize, contextual actions and guest capability sheet', async ({page}) => {
  test.setTimeout(90000);
  await page.setViewportSize({width:1440,height:925});
  await page.goto('/demo');
  const navigation=page.getByRole('navigation',{name:'Workspace',exact:true});
  await expect(navigation).toBeVisible();
  expect(await page.locator('.workspace > nav').count()).toBe(0);
  expect(await navigation.evaluate(el=>el.closest('.inbox')!==null)).toBe(true);
  const resize=page.getByRole('separator',{name:'Resize conversation list'});
  await expect(resize).toBeVisible();
  const start=Number(await resize.getAttribute('aria-valuenow'));
  await resize.press('ArrowRight');
  await expect(resize).toHaveAttribute('aria-valuenow',String(start+12));
  // The keyboard value must agree with the actual visible track before pointer interaction.
  await expect.poll(async()=> (await page.locator('.inbox').boundingBox())!.width).toBeCloseTo(start+12,0);
  const grip = (await resize.boundingBox())!;
  await page.mouse.move(grip.x+grip.width/2,grip.y+grip.height/2);
  await page.mouse.down();
  await page.mouse.move(grip.x+grip.width/2+35,grip.y+grip.height/2,{steps:5});
  await page.mouse.up();
  const resizedWidth=Number(await resize.getAttribute('aria-valuenow'));
  expect(resizedWidth).toBeGreaterThan(start+12);
  await page.reload();
  await expect(resize).toHaveAttribute('aria-valuenow',String(resizedWidth));
  const active=page.locator('.row').filter({hasText:'Weekend Hikers'});
  await active.click({button:'right'});
  let menu=page.getByRole('dialog',{name:'Conversation actions'});
  await expect(menu).toBeVisible();
  await menu.getByRole('button',{name:'Mute conversation',exact:true}).click();
  await active.press('Shift+F10');
  await expect(menu.getByRole('button',{name:'Unmute conversation',exact:true})).toBeVisible();
  await menu.getByRole('button',{name:'Unmute conversation',exact:true}).click();
  await page.getByLabel('Conversation details').click();
  await expect(page.getByRole('region',{name:'Conversation information'})).toBeVisible();
  await expect(page.getByRole('heading',{name:'Members',exact:false})).toBeVisible();
  await page.getByLabel('Close details').click();
  await page.locator('.row').filter({hasText:'Isha Rao'}).click();
  const log=(await page.getByRole('log',{name:'Messages'}).boundingBox())!;
  const first=(await page.locator('article').first().boundingBox())!,last=(await page.locator('article').last().boundingBox())!;
  // Short actual history starts under the date/header, not the composer.
  expect(first.y-log.y).toBeLessThan(180);
  expect(last.y+last.height).toBeLessThanOrEqual(log.y+log.height);
  // Once a real fictional session grows beyond the pane, normal scroll-to-latest
  // remains functional. Do not create a second filler history just for styling.
  const compose=page.getByRole('textbox',{name:'Message',exact:true});
  for(let i=1;i<=22;i++){await compose.fill('Review history message '+i+' · verify scrolling');await compose.press('Enter');}
  await expect(page.locator('article').last()).toContainText('Review history message 22');
  await expect.poll(()=>page.getByRole('log',{name:'Messages'}).evaluate(el=>el.scrollHeight-el.clientHeight>0)).toBe(true);
  await expect.poll(()=>page.getByRole('log',{name:'Messages'}).evaluate(el=>el.scrollHeight-el.clientHeight-el.scrollTop)).toBeLessThanOrEqual(8);
  await page.getByLabel('Preview attachment options (guest)').click();
  const sheet=page.getByRole('dialog',{name:'Attachment options preview'});
  await expect(sheet).toContainText('600 KiB');
  await expect(page.locator('input[type=file]')).toHaveCount(0);
  await expect(page.getByLabel('Record voice message')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(sheet).toHaveCount(0);
  await expect(page.getByLabel('Preview attachment options (guest)')).toBeFocused();
  await page.setViewportSize({width:390,height:844});
  if (!(await page.getByLabel('Back to chats').isVisible())) await page.locator('.row').first().click();
  await page.getByLabel('Preview voice messages (guest)').click();
  await expect(sheet).toContainText('No files, microphone access or account data');
  await page.getByLabel('Close attachment options').click();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(390);
});


test('Conversation details reserve desktop space and mobile drawers restore every composer control', async ({ page }) => {
  test.setTimeout(150000);
  await page.goto('/demo');
  for (const mode of ['light','dark']) {
    await page.setViewportSize({width:1440,height:900});
    if (!(await page.locator('body').getAttribute('class'))?.includes(mode+'-mode')) await page.getByLabel('Switch theme').click();
    await expect(page.locator('body')).toHaveClass(new RegExp(mode+'-mode'));
    for (const width of [320,360,390,430,768,1024,1440,1920,2560]) {
      await page.setViewportSize({width,height:850});
      if (width<=760 && !(await page.getByLabel('Back to chats').isVisible())) await page.locator('.row').first().click();
      const info=page.getByLabel('Conversation details');
      await info.click();
      const drawer=page.getByRole(width<1024?'dialog':'region',{name:'Conversation information'});
      await expect(drawer).toBeVisible();
      if (width<1024) {
        await expect(page.locator('.workspace > main')).toHaveAttribute('inert','');
        await expect(page.getByLabel('Close details')).toBeFocused();
        await page.keyboard.press('Shift+Tab'); // focus wraps to the drawer's final control
        expect(await drawer.evaluate(el=>el.contains(document.activeElement))).toBe(true);
        await page.keyboard.press('Escape');
        await expect(drawer).toHaveCount(0);
        await expect(info).toBeFocused();
      } else {
        const boxes=await page.evaluate(()=>{
          const main=document.querySelector('.workspace > main')!.getBoundingClientRect();
          const detail=document.querySelector('.details')!.getBoundingClientRect();
          const dock=document.querySelector('.dock')!.getBoundingClientRect();
          return {mainRight:main.right,detailLeft:detail.left,dockRight:dock.right};
        });
        expect(boxes.mainRight).toBeLessThanOrEqual(boxes.detailLeft+1);
        expect(boxes.dockRight).toBeLessThanOrEqual(boxes.detailLeft);
      }
      const message=page.getByRole('textbox',{name:'Message',exact:true});
      await message.fill('Layout review '+mode+' '+width);
      for(const label of ['Preview attachment options (guest)','Preview voice messages (guest)','Choose emoji','Send message','Message']) {
        const control=page.getByLabel(label,{exact:true});
        await expect(control).toBeVisible();
        expect(await control.evaluate(el=>{const r=el.getBoundingClientRect();const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return r.left>=-1&&r.right<=innerWidth+1&&r.top>=0&&r.bottom<=innerHeight+1&&!!hit&&(hit===el||el.contains(hit));}),mode+' '+width+' '+label).toBe(true);
      }
      await page.getByLabel('Choose emoji').click();
      await expect(page.locator('.emojis')).toBeVisible();
      await page.getByLabel('Choose emoji').click();
      await message.clear();
      if(width>=1024) await page.getByLabel('Close details').click();
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
    }
  }
});

test('Guest fictional attachments preview, download and send only inside demo', async ({page})=>{
  test.setTimeout(70000);
  await page.goto('/demo');
  await page.getByLabel('Preview attachment options (guest)').click();
  const sheet=page.getByRole('dialog',{name:'Attachment options preview'});
  await expect(sheet.getByAltText('Fictional lake postcard preview')).toBeVisible();
  await sheet.getByRole('button',{name:/Weekend itinerary/}).click();
  await expect(sheet.locator('.pdf-preview')).toContainText('Fictional sample');
  const download=page.waitForEvent('download');
  await sheet.getByRole('link',{name:'Download sample'}).click();
  const downloaded=await download;
  expect(downloaded.suggestedFilename()).toBe('weekend-itinerary.pdf');
  expect(readFileSync((await downloaded.path())!).subarray(0,4).toString()).toBe('%PDF');
  await sheet.getByRole('button',{name:'Add sample to message'}).click();
  await expect(page.getByLabel('Selected fictional attachment')).toContainText('weekend-itinerary.pdf');
  await page.getByRole('textbox',{name:'Message',exact:true}).fill('Fictional itinerary');
  await page.getByLabel('Send message').click();
  await expect(page.locator('article').last()).toContainText('Local sample only');
  await expect(page.locator('article').last()).toContainText('Fictional itinerary');
  await page.getByLabel('Preview attachment options (guest)').click();
  await sheet.getByRole('button',{name:/Lake postcard/}).click();
  await sheet.getByRole('button',{name:'Add sample to message'}).click();
  await page.getByLabel('Send message').click();
  await expect(page.locator('article').last().getByAltText('Fictional lake postcard')).toBeVisible();
  await expect(page.locator('input[type=file]')).toHaveCount(0);
  await expect(page.getByLabel('Record voice message')).toHaveCount(0);
  await page.reload();
  await expect(page.getByText('Fictional itinerary')).toHaveCount(0);
});

test('Authentication panels really switch sides on routes and respect history and reduced motion', async ({page})=>{
  test.setTimeout(90000);
  await page.setViewportSize({width:1440,height:925});
  await page.goto('/login');
  const form=page.locator('.auth-form-zone'), art=page.locator('.auth-art');
  await expect(form).toBeVisible();
  await expect.poll(async()=>(await form.boundingBox())!.x>(await art.boundingBox())!.x).toBe(true);
  await page.getByRole('link',{name:'Create account',exact:true}).click();
  await expect(page).toHaveURL(/register/);
  await expect.poll(async()=>(await form.boundingBox())!.x<(await art.boundingBox())!.x).toBe(true);
  await expect(page.locator('.auth-art-space')).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/login/);
  await expect.poll(async()=>(await form.boundingBox())!.x>(await art.boundingBox())!.x).toBe(true);
  await page.goForward();
  await expect(page).toHaveURL(/register/);
  await expect.poll(async()=>(await form.boundingBox())!.x<(await art.boundingBox())!.x).toBe(true);
  const backToSignIn=page.getByRole('link',{name:'Back to sign in',exact:true});
  await backToSignIn.focus();
  await expect(backToSignIn).toBeFocused();
  // Cross the scheduled route-focus frame before pressing Enter: a delayed
  // heading announcement must not steal focus from a user's chosen link.
  await page.evaluate(()=>new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
  await expect(backToSignIn).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/login/);
  await expect(page.getByRole('heading',{name:'Welcome back'})).toBeFocused();
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.getByRole('link',{name:'Create account',exact:true}).click();
  await expect.poll(async()=>(await form.boundingBox())!.x<(await art.boundingBox())!.x).toBe(true);
  await page.setViewportSize({width:390,height:844});
  await expect.poll(async()=>(await form.boundingBox())!.y<(await art.boundingBox())!.y).toBe(true);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(390);
});


test('Guest inbox state persists through Studio, Space and Shield, then resets on exit', async ({page})=>{
  test.setTimeout(100000);
  await page.setViewportSize({width:1440,height:925});
  const external: string[]=[];
  page.on('request',request=>{let url:URL;try{url=new URL(request.url())}catch{return}if(['http:','https:'].includes(url.protocol)&&url.origin!=='http://127.0.0.1:4193')external.push(url.origin);});
  await page.goto('/demo');
  const shell=await page.locator('.workspace').elementHandle();
  const unread=page.locator('.inbox .badge');
  await expect(unread).toBeVisible();
  const baseline=await unread.innerText();
  await page.locator('.row').filter({hasText:'Isha Rao'}).click();
  await page.getByLabel('Preview attachment options (guest)').click();
  const sheet=page.getByRole('dialog',{name:'Attachment options preview'});
  await sheet.getByRole('button',{name:/Weekend itinerary/}).click();
  await sheet.getByRole('button',{name:'Add sample to message'}).click();
  const input=page.getByRole('textbox',{name:'Message',exact:true});
  await input.fill('Guest context survives routes');
  await page.getByLabel('Send message').click();
  await expect(page.locator('article').last()).toContainText('Guest context survives routes');
  await page.getByLabel('Message actions').last().click();
  await page.getByRole('button',{name:'Save message',exact:true}).click();
  await page.getByLabel('Conversation details').click();
  await page.getByRole('group',{name:'Conversation details section'}).getByRole('button',{name:'Media',exact:true}).click();
  await expect(page.getByRole('region',{name:'Conversation information'})).toContainText('weekend-itinerary.pdf');
  await page.getByRole('group',{name:'Conversation details section'}).getByRole('button',{name:'Profile',exact:true}).click();
  await page.getByText('Private folder').locator('select').selectOption('Work');
  await page.getByLabel('Close details').click();
  await page.locator('.row').filter({hasText:'Dev Mehta'}).click();
  await input.fill('A pending draft across the guest workspace');
  await page.getByLabel('Preview attachment options (guest)').click();
  await sheet.getByRole('button',{name:/Lake postcard/}).click();
  await sheet.getByRole('button',{name:'Add sample to message'}).click();
  const afterReading=await unread.innerText();
  expect(Number(afterReading)).toBeLessThan(Number(baseline));
  await openWorkspace(page,'LoopStudio');
  await expect(page.getByRole('heading',{name:'LoopStudio',exact:true})).toBeVisible();
  await openWorkspace(page,'Demo inbox');
  await expect(input).toHaveValue('A pending draft across the guest workspace');
  expect(await shell!.evaluate(el=>el===document.querySelector('.workspace'))).toBe(true);
  await expect(page.getByLabel('Selected fictional attachment')).toContainText('lake-postcard.svg');
  await expect(unread).toHaveText(afterReading);
  await page.locator('.row').filter({hasText:'Isha Rao'}).click();
  await expect(page.locator('article').last()).toContainText('Guest context survives routes');
  await page.getByLabel('Conversation details').click();
  await expect(page.getByText('Private folder').locator('select')).toHaveValue('Work');
  await page.getByRole('group',{name:'Conversation details section'}).getByRole('button',{name:'Media',exact:true}).click();
  await expect(page.getByRole('region',{name:'Conversation information'})).toContainText('weekend-itinerary.pdf');
  await page.getByLabel('Close details').click();
  await openWorkspace(page,'Saved messages');
  await expect(page.getByRole('dialog').getByText('Isha Rao')).toBeVisible();
  await page.getByLabel('Close tools').click();
  await openWorkspace(page,'LoopSpace');
  await expect(page.getByRole('heading',{name:'LoopSpace',exact:true})).toBeVisible();
  await page.getByRole('button',{name:'New note',exact:true}).click();
  await page.getByLabel('Title').fill('Fictional persistent note');
  await page.getByRole('textbox',{name:'Details',exact:true}).fill('A local planning thought.');
  await page.getByRole('button',{name:'Save item',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Fictional persistent note'})).toBeVisible();
  await page.getByRole('link',{name:/Privacy LoopShield/}).click();
  await expect(page.getByRole('heading',{name:'Settings · LoopShield'})).toBeVisible();
  await page.getByLabel(/Show when/).check();
  await page.getByRole('button',{name:'Save preferences (guest)'}).click();
  await page.getByRole('link',{name:'Notifications',exact:true}).click();
  await page.getByLabel('Show unread badge and allow notifications').uncheck();
  await page.getByRole('button',{name:'Save preferences (guest)'}).click();
  await openWorkspace(page,'LoopSpace');
  await expect(page.getByRole('heading',{name:'Fictional persistent note'})).toBeVisible();
  await page.getByRole('link',{name:/Privacy LoopShield/}).click();
  await expect(page.getByLabel(/Show when/)).toBeChecked();
  await openWorkspace(page,'Inbox');
  await expect(unread).toHaveCount(0);
  await expect(page.locator('article').last()).toContainText('Guest context survives routes');
  await openWorkspace(page,'LoopSpace');
  await openWorkspace(page,'Exit demo');
  await expect(page).toHaveURL(/login/);
  await page.getByRole('link',{name:/Explore the demo/}).click();
  await expect(unread).toHaveText(baseline);
  await page.locator('.row').filter({hasText:'Isha Rao'}).click();
  await expect(page.getByText('Guest context survives routes')).toHaveCount(0);
  await openWorkspace(page,'LoopSpace');
  await expect(page.getByRole('heading',{name:'Fictional persistent note'})).toHaveCount(0);
  expect(external).toEqual([]);
});

test('Guest LoopSpace creates edits validates deletes and keeps checklist state across pages',async({page})=>{
  test.setTimeout(80000);
  await page.goto('/demo/space');
  await page.getByRole('button',{name:'New note',exact:true}).click();
  await page.getByLabel('Title').fill('Fictional note');
  await page.getByRole('textbox',{name:'Details',exact:true}).fill('Initial note body.');
  await page.getByRole('button',{name:'Save item'}).click();
  await page.getByLabel('Edit item: Fictional note').click();
  await page.getByLabel('Title').fill('Edited fictional note');
  await page.getByRole('textbox',{name:'Details',exact:true}).fill('Updated local details.');
  await page.getByRole('button',{name:'Save item'}).click();
  await expect(page.getByRole('heading',{name:'Edited fictional note'})).toBeVisible();
  await page.getByRole('button',{name:'New link',exact:true}).click();
  await page.getByLabel('Title').fill('Local reference');
  await page.getByLabel('HTTPS URL').fill('http://example.invalid/unsafe');
  await page.getByRole('button',{name:'Save item'}).click();
  await expect(page.getByRole('dialog',{name:'Create item'})).toBeVisible();
  await page.getByLabel('HTTPS URL').fill('https://example.invalid/fictional-reference');
  await page.getByRole('button',{name:'Save item'}).click();
  const reference=page.locator('.library article').filter({hasText:'Local reference'});
  await expect(reference).toContainText('example.invalid');
  await expect(reference.locator('a[href]')).toHaveCount(0);
  await page.getByRole('button',{name:'New checklist',exact:true}).click();
  await page.getByLabel('Title').fill('Fictional checklist');
  await page.getByRole('textbox',{name:'Details',exact:true}).fill('Remember to test the sample.');
  await page.getByRole('button',{name:'Save item'}).click();
  const check=page.locator('.library article').filter({hasText:'Fictional checklist'});
  await check.getByLabel('Mark complete').check();
  await openWorkspace(page,'LoopStudio');
  await openWorkspace(page,'LoopSpace');
  await expect(check.getByLabel('Completed')).toBeChecked();
  await expect(page.getByRole('heading',{name:'Edited fictional note'})).toBeVisible();
  page.once('dialog',d=>d.accept());
  await page.getByLabel('Delete item: Edited fictional note').click();
  await expect(page.getByRole('heading',{name:'Edited fictional note'})).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('heading',{name:'Fictional checklist'})).toHaveCount(0);
  await expect(page.getByRole('heading',{name:'Weekend ideas'})).toBeVisible();
});

test('Guest media tabs, loaded-link discovery, emoji action and sample forwarding remain local', async ({page})=>{
  test.setTimeout(60000);
  await page.setViewportSize({width:1440,height:925});
  const outside:string[]=[];
  page.on('request',r=>{const u=new URL(r.url());if(['http:','https:'].includes(u.protocol)&&u.origin!=='http://127.0.0.1:4193')outside.push(u.origin)});
  await page.goto('/demo');
  await page.locator('.row').filter({hasText:'Isha Rao'}).click();
  await page.getByLabel('Choose emoji').click();
  await expect(page.getByRole('group',{name:'Emoji picker'})).toBeVisible();
  await page.getByRole('button',{name:'✨',exact:true}).click();
  const input=page.getByRole('textbox',{name:'Message',exact:true});
  await expect(input).toHaveValue('✨');
  await input.fill('See https://example.invalid/guest-link');
  await page.getByLabel('Send message').click();
  await page.getByLabel('Preview attachment options (guest)').click();
  await page.getByRole('button',{name:/Weekend itinerary/}).click();
  await page.getByRole('button',{name:'Add sample to message'}).click();
  await input.fill('Fictional forwarded document');
  await page.getByLabel('Send message').click();
  await page.getByLabel('Conversation details').click();
  const details=page.getByRole('region',{name:'Conversation information'});
  await expect(details.locator('.detail-identity')).toContainText('Isha Rao');
  await details.getByRole('button',{name:'Media',exact:true}).click();
  const filter=details.getByRole('group',{name:'Shared media filter'});
  await filter.getByRole('button',{name:'Links',exact:true}).click();
  await expect(details).toContainText('https://example.invalid/guest-link');
  await expect(details).not.toContainText('weekend-itinerary.pdf');
  await filter.getByRole('button',{name:'Files',exact:true}).click();
  await expect(details).toContainText('weekend-itinerary.pdf');
  await expect(details).not.toContainText('https://example.invalid/guest-link');
  await details.getByRole('button',{name:'All',exact:true}).click();
  await expect(details).toContainText('weekend-itinerary.pdf');
  await page.getByLabel('Close details').click();
  await page.locator('article').last().getByRole('button',{name:'Message actions'}).click();
  await page.getByRole('button',{name:'Forward sample',exact:true}).click();
  await page.getByRole('dialog',{name:'Conversation tools'}).getByRole('button',{name:'Dev Mehta',exact:true}).click();
  await expect(page.locator('main header')).toContainText('Dev Mehta');
  await expect(page.locator('article').last()).toContainText('Fictional forwarded document');
  await expect(page.locator('article').last().getByRole('link',{name:'weekend-itinerary.pdf'})).toBeVisible();
  await openWorkspace(page,'LoopStudio');
  await openWorkspace(page,'Demo inbox');
  await expect(page.locator('article').last()).toContainText('Fictional forwarded document');
  expect(outside).toEqual([]);
});

test('Bundled trail image is a real guest media record, discoverable and previewable', async({page})=>{
  await page.setViewportSize({width:1440,height:925});
  await page.goto('/demo');
  const preview=page.getByRole('dialog',{name:'Attachment preview'});
  await page.getByLabel('Preview lake postcard').click();
  await expect(preview.getByRole('img',{name:'lake-postcard.svg'})).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(preview).toHaveCount(0);
  await expect(page.getByLabel('Preview lake postcard')).toBeFocused();
  await page.getByLabel('Conversation details').click();
  const info=page.getByRole('region',{name:'Conversation information'});
  await info.getByRole('button',{name:'Media',exact:true}).click();
  await expect(info.getByRole('heading',{name:'Shared files 1'})).toBeVisible();
  await expect(info.getByRole('button',{name:/lake-postcard.svg/})).toBeVisible();
  await info.getByRole('button',{name:/lake-postcard.svg/}).click();
  await expect(preview.getByRole('img',{name:'lake-postcard.svg'})).toBeVisible();
  await page.getByLabel('Close attachment preview').click();
  await expect(page.getByLabel('Conversation details')).toBeFocused();
  await page.getByLabel('LoopFind',{exact:true}).click();
  await page.getByRole('dialog',{name:'LoopFind'}).getByRole('button',{name:'Files',exact:true}).click();
  await page.getByLabel('Search across workspace').fill('lake-postcard');
  await expect(page.getByRole('dialog',{name:'LoopFind'})).toContainText('lake-postcard.svg');
  await page.keyboard.press('Escape');
  await openWorkspace(page,'LoopStudio');
  await openWorkspace(page,'Demo inbox');
  await page.getByLabel('Conversation details').click();
  await page.getByRole('region',{name:'Conversation information'}).getByRole('button',{name:'Media',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Shared files 1'})).toBeVisible();
});

test('Guest contact search, local group and channel, custom folder and searchable emoji survive navigation',async({page})=>{
  test.setTimeout(90000);
  await page.setViewportSize({width:1440,height:925});
  await page.goto('/demo');
  await page.getByLabel('New message').click();
  const picker=page.getByRole('dialog',{name:'New message'});
  const q=picker.getByLabel('Search contacts');
  await q.fill('@taradesai');
  await expect(picker.locator('.picker-people button')).toHaveCount(1);
  await expect(picker.locator('.picker-people button')).toContainText('Tara Desai');
  expect((await picker.locator('.person-name').boundingBox())!.width).toBeGreaterThan(100);
  await q.fill('unknown person');
  await expect(picker.getByText('No matching fictional contacts.')).toBeVisible();
  await picker.getByRole('button',{name:'Group',exact:true}).click();
  await picker.getByLabel('Room name').fill('Local science club');
  await picker.getByRole('button',{name:/Tara Desai/}).click();
  await picker.getByRole('button',{name:/Maya Shah/}).click();
  await picker.getByRole('button',{name:'Create group · 2 selected'}).click();
  await expect(page.locator('main header')).toContainText('Local science club');
  await expect(page.locator('article')).toHaveCount(0);
  await expect(page.getByText('Say hello to Local science club')).toBeVisible();
  await expect(page.locator('.row').first()).toContainText('Weekend Hikers');
  await expect(page.locator('.row').nth(1)).toContainText('Isha Rao');
  const composerHeight=(await page.locator('.dock').boundingBox())!.height;
  await page.getByLabel('Choose emoji').click();
  await expect(page.locator('.emojis')).toBeVisible();
  expect(Math.abs((await page.locator('.dock').boundingBox())!.height-composerHeight)).toBeLessThanOrEqual(2);
  await page.getByLabel('Search emoji').fill('blue heart');
  await expect(page.getByRole('group',{name:'Emoji picker'}).locator('.emoji-grid button')).toHaveCount(1);
  await page.getByRole('button',{name:'💙',exact:true}).click();
  await expect(page.getByRole('textbox',{name:'Message',exact:true})).toHaveValue('💙');
  await page.getByLabel('Send message').click();
  await expect(page.locator('article')).toHaveCount(1);
  await page.getByLabel('Conversation details').click();
  await page.getByRole('button',{name:'Create folder',exact:true}).click();
  await page.getByLabel('New folder name').fill('Study');
  await page.getByRole('button',{name:'Create & assign'}).click();
  await expect(page.getByText('Private folder').locator('select')).toHaveValue('Study');
  await page.getByLabel('Close details').click();
  await page.getByLabel('Conversation folders').selectOption('Study');
  await expect(page.locator('.row')).toHaveCount(1);
  await page.getByRole('button',{name:'Manage selected folder'}).click();
  await page.getByLabel('Rename folder').fill('Study revised');
  await page.getByRole('button',{name:'Rename folder',exact:true}).click();
  await expect(page.getByLabel('Conversation folders')).toHaveValue('Study revised');
  await expect(page.locator('.row')).toHaveCount(1);
  await openWorkspace(page,'LoopStudio');
  await openWorkspace(page,'Demo inbox');
  await expect(page.getByLabel('Conversation folders')).toHaveValue('Study revised');
  await expect(page.locator('article')).toContainText('💙');
  await page.getByRole('button',{name:'Manage selected folder'}).click();
  page.once('dialog',d=>d.accept());
  await page.getByRole('button',{name:'Remove folder',exact:true}).click();
  await expect(page.getByLabel('Conversation folders')).toHaveValue('');
  await expect(page.locator('.row').filter({hasText:'Local science club'})).toHaveCount(1);
  await expect(page.locator('article')).toContainText('💙');
  await page.getByLabel('New message').click();
  await picker.getByRole('button',{name:'Channel',exact:true}).click();
  await picker.getByLabel('Room name').fill('Local announcements');
  await picker.getByRole('button',{name:/Dev Mehta/}).click();
  await picker.getByRole('button',{name:'Create channel · 1 selected'}).click();
  await expect(page.locator('main header')).toContainText('Local announcements');
  await expect(page.locator('.row').first()).toContainText('Weekend Hikers');
  await expect(page.locator('.row').nth(1)).toContainText('Isha Rao');
  await expect(page.locator('article')).toHaveCount(0);
  await expect(page.getByRole('textbox',{name:'Message',exact:true})).toBeVisible();
  await page.setViewportSize({width:320,height:740});
  await page.getByLabel('Back to chats').click();
  await page.getByLabel('New message').click();
  await expect(picker.getByLabel('Search contacts')).toBeVisible();
  expect((await picker.locator('.person-name').first().boundingBox())!.width).toBeGreaterThan(100);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(320);
  await page.keyboard.press('Escape');
  await expect(picker).toHaveCount(0);
  await openWorkspace(page,'Exit demo');
  await page.getByRole('link',{name:/Explore the demo/}).click();
  await expect(page.locator('.row').filter({hasText:'Local science club'})).toHaveCount(0);
  await expect(page.locator('.row').filter({hasText:'Local announcements'})).toHaveCount(0);
});


test('LoopFind searches every local guest conversation and jumps to the correct message and file',async({page})=>{
  await page.setViewportSize({width:1440,height:925});await page.goto('/demo');
  await page.getByLabel('LoopFind',{exact:true}).click();
  const dialog=page.getByRole('dialog',{name:'LoopFind'}),q=dialog.getByLabel('Search across workspace');
  await expect(dialog).toContainText('all fictional conversations');
  await q.fill('photos after lunch');
  const hit=dialog.locator('[data-search-result]').filter({hasText:'photos after lunch'});
  await expect(hit).toHaveCount(1);await expect(hit).toContainText('Isha Rao');await hit.click();
  await expect(page.locator('main header')).toContainText('Isha Rao');
  await expect(page.locator('article.search-highlight')).toContainText('photos after lunch');
  await page.getByLabel('LoopFind',{exact:true}).click();await dialog.getByRole('button',{name:'Files',exact:true}).click();await q.fill('lake-postcard');
  const file=dialog.locator('[data-search-result]').filter({hasText:'lake-postcard.svg'});await expect(file).toContainText('Weekend Hikers');await file.click();
  await expect(page.locator('main header')).toContainText('Weekend Hikers');
  await expect(page.locator('article.search-highlight')).toContainText('lake-postcard.svg');
  // A newly written message in another local thread is found without server reads.
  await page.getByRole('textbox',{name:'Message',exact:true}).fill('Cross-thread fictional search marker');await page.getByLabel('Send message').click();
  await page.locator('.row').filter({hasText:'Isha Rao'}).click();
  await page.getByLabel('LoopFind',{exact:true}).click();await q.fill('Cross-thread fictional search marker');
  const fresh=dialog.locator('[data-search-result]').filter({hasText:'Cross-thread fictional search marker'});
  await expect(fresh).toContainText('Weekend Hikers');await fresh.click();await expect(page.locator('article.search-highlight')).toContainText('Cross-thread fictional search marker');
});

test('Compact mobile follows visual viewport-only keyboard simulation and contextual controls',async({browser})=>{
  const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  await context.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:4193/')?r.continue():r.abort());
  const page=await context.newPage();
  try{
    // Simulate visual viewport shrink without changing the layout viewport.
    // This is not a claim of a physical device keyboard test.
    await page.addInitScript(()=>{
      const v=window.visualViewport!;
      let height=844,offset=0;
      Object.defineProperty(v,'height',{configurable:true,get:()=>height});
      Object.defineProperty(v,'offsetTop',{configurable:true,get:()=>offset});
      (window as any).setFakeKeyboard=(h:number,o:number)=>{height=h;offset=o;v.dispatchEvent(new Event('resize'));};
    });
    await page.goto('/demo');await page.locator('.row').filter({hasText:'Isha Rao'}).tap();
    const message=page.getByRole('textbox',{name:'Message',exact:true});
    await message.fill('Mobile keyboard draft');
    await page.evaluate(()=>{(window as any).setFakeKeyboard(430,25)});
    const layout=await page.locator('.workspace').evaluate(el=>({w:el.getBoundingClientRect().toJSON(),inner:window.innerHeight}));
    expect(layout.inner).toBeGreaterThan(430);expect(layout.w.height).toBeCloseTo(430,0);
    const box=(await message.boundingBox())!;expect(box.y+box.height).toBeLessThanOrEqual(455);
    await page.getByLabel('Choose emoji').tap();await expect(page.getByLabel('Search emoji')).toBeVisible();
    const emoji=(await page.getByLabel('Search emoji').boundingBox())!;expect(emoji.y).toBeGreaterThanOrEqual(25);expect(emoji.y+emoji.height).toBeLessThanOrEqual(455);
    await page.keyboard.press('Escape');await expect(message).toHaveValue('Mobile keyboard draft');
    await page.evaluate(()=>{(window as any).setFakeKeyboard(844,0)});
    await page.getByLabel('Send message').tap();await expect(page.locator('article').last()).toContainText('Mobile keyboard draft');
    await page.locator('article').last().getByLabel('Message actions').tap();
    await page.getByRole('dialog',{name:'Conversation tools'}).getByLabel('Edit message').tap();await expect(message).toHaveValue('Mobile keyboard draft');
    await message.fill('Edited on touch');await page.getByLabel('Save edit').tap();await expect(page.locator('article').last()).toContainText('Edited on touch');
    await page.setViewportSize({width:844,height:390});await page.evaluate(()=>{(window as any).setFakeKeyboard(390,0)});
    await expect(page.getByLabel('Back to chats')).toBeVisible();expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(844);
    const landscape=(await message.boundingBox())!;expect(landscape.y+landscape.height).toBeLessThanOrEqual(390);
    await page.getByLabel('Back to chats').tap();await expect(page.getByLabel('Search conversations')).toBeVisible();
  }finally{await context.close();}
});

test('Phone landing sample supports inbox, full conversation and back',async({page})=>{
  await page.setViewportSize({width:390,height:844});await page.goto('/');
  const search=page.getByLabel('Filter sample conversations');
  await expect(search).toBeVisible();await search.fill('Isha');
  await page.locator('.preview-list button').filter({hasText:'Isha'}).click();
  await expect(page.locator('.preview-chat')).toBeVisible();await expect(page.getByLabel('Back to sample conversations')).toBeVisible();
  await page.getByLabel('Back to sample conversations').click();
  await expect(search).toBeVisible();
});

test('Rapid theme changes apply contrast-bearing colors atomically',async({page})=>{
  await page.setViewportSize({width:1440,height:925});await page.goto('/demo');
  await expect(page.locator('html')).toHaveAttribute('data-theme-mode',/light|dark/);
  // ThemeService initializes before the lazy inbox component. Wait for the
  // actual controls and foreground surface rather than assuming the root
  // theme attribute means the view is ready.
  await expect(page.getByLabel('Switch theme',{exact:true})).toBeVisible();
  await expect(page.locator('main header')).toBeVisible();
  await expect(page.locator('.row').first()).toBeVisible();
  const frames=await page.evaluate(()=>{
    const root=document.documentElement,button=document.querySelector<HTMLButtonElement>('button[aria-label="Switch theme"]')!;
    const cv=document.createElement('canvas');cv.width=cv.height=1;const ctx=cv.getContext('2d')!;
    const lum=(color:string)=>{ctx.clearRect(0,0,1,1);ctx.fillStyle=color.trim();ctx.fillRect(0,0,1,1);return Array.from(ctx.getImageData(0,0,1,1).data).slice(0,3).map(x=>x/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((s,x,i)=>s+x*[.2126,.7152,.0722][i],0);};
    const result=[];
    for(let i=0;i<5;i++){
      button.click();
      const style=getComputedStyle(document.body),fg=getComputedStyle(document.querySelector('main header')!).color;
      const vals=[lum(fg),lum(style.getPropertyValue('--cl-raised'))].sort((a,b)=>a-b);
      result.push({mode:root.dataset['themeMode'],body:document.body.classList.contains(root.dataset['themeMode']+'-mode'),switching:root.dataset['themeSwitching'],transition:getComputedStyle(document.querySelector('.row')!).transitionDuration,ratio:(vals[1]+.05)/(vals[0]+.05)});
    }
    return result;
  });
  expect(frames.every(f=>f.body&&f.switching==='true'&&f.transition==='0s'&&f.ratio>=4.5),JSON.stringify(frames)).toBeTruthy();
  await expect(page.locator('html')).not.toHaveAttribute('data-theme-switching','true');
});


test('Empty custom folders can be created, ordered, renamed and retained during guest navigation',async({page})=>{
  await page.setViewportSize({width:1440,height:925});await page.goto('/demo');
  const select=page.getByLabel('Conversation folders');
  for(const name of ['Empty alpha','Empty beta']){
    await page.getByLabel('Create empty folder').click();
    await page.getByLabel('Empty folder name').fill(name);
    await page.getByRole('button',{name:'Create folder',exact:true}).click();
    await expect(select).toHaveValue(name);
    await expect(page.locator('.row')).toHaveCount(0);
  }
  await page.getByRole('button',{name:'Manage selected folder'}).click();
  await page.getByLabel('Move folder up').click();
  expect(await select.locator('option').allTextContents()).toEqual(['All folders','Personal','Work','Projects','Empty beta','Empty alpha']);
  await page.getByLabel('Rename folder',{exact:true}).fill('Empty alpha');
  await page.getByRole('button',{name:'Rename folder',exact:true}).click();
  await expect(page.getByRole('alert')).toContainText('already exists');
  await page.getByLabel('Rename folder',{exact:true}).fill('Empty renamed');
  await page.getByRole('button',{name:'Rename folder',exact:true}).click();
  await expect(select).toHaveValue('Empty renamed');
  await openWorkspace(page,'LoopStudio');
  await openWorkspace(page,'Demo inbox');
  await expect(select).toHaveValue('Empty renamed');
  expect(await select.locator('option').allTextContents()).toEqual(['All folders','Personal','Work','Projects','Empty renamed','Empty alpha']);
  await page.getByRole('button',{name:'Manage selected folder'}).click();
  page.once('dialog',d=>d.accept());
  await page.getByRole('button',{name:'Remove folder',exact:true}).click();
  await expect(select).toHaveValue('');
  await expect(select.locator('option[value="Empty renamed"]')).toHaveCount(0);
  await expect(select.locator('option[value="Empty alpha"]')).toHaveCount(1);
  await openWorkspace(page,'Exit demo');
  await page.getByRole('link',{name:/Explore the demo/}).click();
  await expect(select.locator('option[value="Empty alpha"]')).toHaveCount(0);
});

test('Authentication controls never overlap across route transitions',async({page})=>{
  await page.setViewportSize({width:1440,height:925});await page.goto('/login');
  await expect(page.locator('.auth-form-zone')).toBeVisible();
  const sample=()=>page.evaluate(async()=>{
    let maximum=0,frames=0;const start=performance.now();
    while(frames<12||performance.now()-start<420){
      await new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()));
      const form=document.querySelector('.auth-form-zone'),art=document.querySelector('.auth-art');
      if(!form||!art)continue;
      const a=form.getBoundingClientRect(),b=art.getBoundingClientRect();
      maximum=Math.max(maximum, Math.min(a.right,b.right)-Math.max(a.left,b.left));frames++;
    }
    return {maximum,frames};
  });
  const [forward]=await Promise.all([sample(),page.getByRole('link',{name:'Create account',exact:true}).click()]);
  expect(forward.frames).toBeGreaterThanOrEqual(12);expect(forward.maximum).toBeLessThanOrEqual(1);
  await expect(page).toHaveURL(/register/);
  const [back]=await Promise.all([sample(),page.getByRole('link',{name:'Back to sign in',exact:true}).click()]);
  expect(back.frames).toBeGreaterThanOrEqual(12);expect(back.maximum).toBeLessThanOrEqual(1);
  await expect(page).toHaveURL(/login/);
});

test('Public product name has no release number on landing or account entry',async({page})=>{
  await page.goto('/');
  await expect(page.locator('.brandlink')).toHaveText('ChatLoop');
  await expect(page.locator('.hero-content .eyebrow')).toHaveText('CHATLOOP');
  await expect(page.locator('body')).not.toContainText(/ChatLoop\s*v?\d+\.\d+/i);
  for(const route of ['/login','/register','/forgot-password']){
    await page.goto(route);
    await expect(page.locator('.auth-brand')).toHaveText('ChatLoop');
    await expect(page.locator('body')).not.toContainText(/ChatLoop\s*v?\d+\.\d+/i);
  }
  // Keep the strict offline test routing, but switch to the isolated preview server.
  await page.unroute('**/*');
  await page.route('**/*',r=>new URL(r.request().url()).origin==='http://127.0.0.1:4194'?r.continue():r.abort());
  await page.goto('http://127.0.0.1:4194/');
  await expect(page).toHaveTitle('ChatLoop · Guest review preview');
  await expect(page.locator('.brandlink')).toHaveText('ChatLoop');
});


test('Single workspace shell keeps guest conversation nodes, draft and filter across panel history',async({page})=>{
  await page.goto('/demo');
  await page.locator('.row').filter({hasText:'Isha Rao'}).click();
  const shell=await page.locator('.workspace').elementHandle();
  const composer=page.getByRole('textbox',{name:'Message',exact:true});
  await composer.fill('Retained local draft');
  const composerNode=await composer.elementHandle();
  await page.getByLabel('Search conversations').fill('Isha');
  await openWorkspace(page,'LoopStudio');
  const panel=page.getByRole('dialog',{name:'Workspace panel'});
  await expect(panel).toBeVisible();
  const settingsNav=panel.getByRole('navigation',{name:'Workspace settings navigation'});
  for(const name of ['Messages','LoopFind','LoopFocus'])await expect(settingsNav.getByRole('link',{name,exact:true})).toHaveCount(0);
  await expect(settingsNav.getByRole('link',{name:'LoopSpace',exact:true})).not.toBeVisible();
  await openWorkspace(page,'LoopSpace');
  await expect(page.getByRole('heading',{name:'LoopSpace'})).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('heading',{name:'LoopStudio'})).toBeVisible();
  await page.goForward();
  await expect(page.getByRole('heading',{name:'LoopSpace'})).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog',{name:'Workspace panel'})).toHaveCount(0);
  expect(await shell!.evaluate(el=>el===document.querySelector('.workspace'))).toBe(true);
  expect(await composerNode!.evaluate(el=>el===document.querySelector('.dock textarea'))).toBe(true);
  await expect(composer).toHaveValue('Retained local draft');
  await expect(page.getByLabel('Search conversations')).toHaveValue('Isha');
  await page.getByLabel('LoopFind').click();
  await expect(page).toHaveURL(/feature=find/);
  await page.goBack();
  await expect(page.getByRole('dialog',{name:'LoopFind'})).toHaveCount(0);
  await page.goForward();
  await expect(page.getByRole('dialog',{name:'LoopFind'})).toBeVisible();
  await page.getByLabel('Close LoopFind').click();
  await expect(page).not.toHaveURL(/feature=find/);
  await page.reload();
  await expect(page.getByRole('dialog',{name:'LoopFind'})).toHaveCount(0);
  // Desktop dropdown is anchored to its trigger, not a second central modal.
  const menuTrigger=page.getByRole('button',{name:'More workspace actions',exact:true});
  const triggerRect=(await menuTrigger.boundingBox())!;
  await menuTrigger.click();
  const menu=page.getByRole('dialog',{name:'More workspace actions'});
  const surface=(await menu.locator('.surface').boundingBox())!;
  expect(surface.y).toBeGreaterThanOrEqual(triggerRect.y+triggerRect.height);
  expect(surface.x).toBeLessThan(triggerRect.x+triggerRect.width);
  await page.keyboard.press('Escape');
  await expect(menu).toHaveCount(0);
});
