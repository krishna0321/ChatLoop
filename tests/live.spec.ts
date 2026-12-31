import { test, expect } from '@playwright/test';
test('Two isolated accounts exchange messages using only local Firebase emulators', async ({
  browser,
}) => {
  test.setTimeout(90000);
  const contexts = await Promise.all([
    browser.newContext(),
    browser.newContext(),
  ]);
  const id = Date.now();
  const pages = await Promise.all(
    contexts.map(async (ctx, i) => {
      const p = await ctx.newPage();
      p.setDefaultTimeout(12000);
      await p.route('**/*', (r) =>
        new URL(r.request().url()).hostname === '127.0.0.1'
          ? r.continue()
          : r.abort(),
      );
      p.on('console', (m) => {
        if (m.type() === 'error') console.log(m.text().slice(0, 130));
      });
      p.on('pageerror', (e) => console.log(e.message));
      await p.goto('http://127.0.0.1:4193/register');
      await p.getByLabel('Display name').fill((i ? 'Bea' : 'Alex') + id);
      await p
        .getByLabel('Email address')
        .fill('demo' + i + id + '@example.invalid');
      await p.locator('input[name=password]').fill('LocalEmulatorOnly-8!');
      await p.getByRole('button', { name: /Create account/ }).click();
      await expect(p.getByRole('heading', { name: 'ChatLoop' })).toBeVisible({
        timeout: 15000,
      });
      return p;
    }),
  );
  const [a, b] = pages;
  await a.getByLabel('New message').click();
  await a
    .locator('.userRow')
    .filter({ hasText: 'Bea' + id })
    .getByRole('button', { name: /Chat/ })
    .click();
  const input = a.getByRole('textbox', { name: 'Message', exact: true });
  await input.fill('Can you read this?');
  await input.press('Enter');
  await expect(b.locator('article')).toContainText('Can you read this?', {
    timeout: 8000,
  });
  await a.getByLabel('Edit message').click();
  await input.fill('See this instead');
  await input.press('Enter');
  await expect(b.locator('article')).toContainText('See this instead');
  a.once('dialog', (d) => d.accept());
  await a.getByLabel('Delete message').click();
  await expect(b.locator('article')).toContainText('Message deleted');
  await b
    .getByRole('textbox', { name: 'Message', exact: true })
    .fill('Confirmed');
  await b.getByLabel('Send message').click();
  await expect(a.locator('article').last()).toContainText('Confirmed');
  await a.getByLabel('Message actions').last().click();
  await a.getByRole('button', { name: '👍', exact: true }).click();
  await expect(b.locator('.reaction')).toContainText('👍');
  await a.getByLabel('Message actions').last().click();
  await a.getByText('Reply', { exact: true }).click();
  await input.fill('Reply from Alex');
  await input.press('Enter');
  await expect(b.locator('.quote')).toContainText('Confirmed');
  await a.getByLabel('Message actions').last().click();
  await a.getByRole('button', { name: 'Save message', exact: true }).click();
  await a.getByRole('button', { name: 'Saved messages' }).click();
  await expect(a.locator('.surface')).toContainText('Reply from Alex');
  await a.getByLabel('Close tools').click();
  await a.getByLabel('Create a group').click();
  if (process.env['CAPTURE'])
    await a.screenshot({
      path: 'docs/refinement-create-group.png',
      fullPage: true,
    });
  await a.getByPlaceholder('Example: Anime Lovers').fill('Lake Walk');
  await a
    .locator('.user')
    .filter({ hasText: 'Bea' + id })
    .click();
  await a.getByRole('button', { name: /Create & Open Chat/ }).click();
  await expect(a.locator('header')).toContainText('Lake Walk');
  await b.locator('.row').filter({ hasText: 'Lake Walk' }).click();
  await input.fill('Group test');
  await input.press('Enter');
  await expect(b.locator('article').last()).toContainText('Group test');
  expect(process.env['FIREBASE_STORAGE_EMULATOR_HOST']).toBeTruthy();
  {
    await a.locator('input[type=file]').setInputFiles({
      name: 'lake.png',
      mimeType: 'image/png',
      buffer: Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
        'base64',
      ),
    });
    await a.getByLabel('Send message').click();
    await expect(b.locator('.attachment')).toContainText('lake.png', {
      timeout: 12000,
    });
    const download = b.waitForEvent('download');
    await b.locator('.attachment').click();
    expect((await download).suggestedFilename()).toMatch(/png$/);
  }
  await input.fill('Private synchronized draft');
  await a.waitForTimeout(1700);
  await a.reload();
  await expect(
    a.getByRole('textbox', { name: 'Message', exact: true }),
  ).toHaveValue('Private synchronized draft', { timeout: 12000 });
  await expect(
    b.locator('article').filter({ hasText: 'Private synchronized draft' }),
  ).toHaveCount(0);
  await a.getByLabel('LoopSpace', { exact: true }).click();
  await a.getByLabel('Title').fill('Project notes');
  await a.getByLabel('Details').fill('Private note body');
  await a.getByRole('button', { name: 'Save item' }).click();
  await expect(a.getByRole('heading', { name: 'Project notes' })).toBeVisible();
  if (process.env['CAPTURE'])
    await a.screenshot({ path: 'docs/space.png', fullPage: true });
  await b.getByLabel('LoopSpace', { exact: true }).click();
  await expect(b.getByText('Nothing saved here yet')).toBeVisible();
  await a.getByRole('link', { name: 'Inbox', exact: true }).click();
  await b.getByRole('link', { name: 'Inbox', exact: true }).click();
  // The channel creation and read-only member experience use the same layout.
  await a.getByLabel('Create a group').click();
  await a.getByRole('button', { name: 'Channel', exact: true }).click();
  await expect(
    a.getByText('Only admins can publish announcements.'),
  ).toBeVisible();
  if (process.env['CAPTURE'])
    await a.screenshot({
      path: 'docs/refinement-create-channel.png',
      fullPage: true,
    });
  await a.getByPlaceholder('Example: Anime Lovers').fill('Studio bulletin');
  await a
    .locator('.user')
    .filter({ hasText: 'Bea' + id })
    .click();
  await a.getByRole('button', { name: /Create & Open Chat/ }).click();
  await expect(a.locator('header')).toContainText('Studio bulletin');
  await b.locator('.row').filter({ hasText: 'Studio bulletin' }).click();
  await expect(b.getByText('Only channel admins can post here.')).toBeVisible();
  await expect(
    b.getByRole('textbox', { name: 'Message', exact: true }),
  ).toHaveCount(0);
  await a
    .getByRole('textbox', { name: 'Message', exact: true })
    .fill('A sample announcement');
  await a.getByLabel('Send message').click();
  await expect(b.locator('article').last()).toContainText(
    'A sample announcement',
  );
  if (process.env['CAPTURE'])
    await b.screenshot({ path: 'docs/refinement-channel.png' });
  await a.getByLabel('Conversation details').click();
  await a.getByText('Manage room').click();
  await expect(
    a.getByRole('heading', { name: 'Studio bulletin', exact: true }),
  ).toBeVisible();
  if (process.env['CAPTURE'])
    await a.screenshot({
      path: 'docs/refinement-room-info.png',
      fullPage: true,
    });
  await a.getByText('People', { exact: true }).click();
  if (process.env['CAPTURE'])
    await a.screenshot({ path: 'docs/refinement-people.png', fullPage: true });
  await a
    .locator('.userRow')
    .filter({ hasText: 'Bea' + id })
    .getByText('Add friend')
    .click();
  await b.getByLabel('Contacts', { exact: true }).click();
  await b.getByText('Accept', { exact: true }).click();
  await a.getByText('Contacts', { exact: true }).click();
  await expect(a.locator('.card').first()).toContainText('Bea' + id);
  if (process.env['CAPTURE'])
    await a.screenshot({
      path: 'docs/refinement-contacts.png',
      fullPage: true,
    });
  await a.getByText('Profile', { exact: true }).click();
  await a.getByLabel('Display name').fill('Alex Updated');
  await a.getByLabel('Unique username').fill('alex' + id);
  await a.getByText('Save changes', { exact: true }).click();
  await expect(a.getByRole('status')).toContainText('Profile saved');
  if (process.env['CAPTURE'])
    await a.screenshot({ path: 'docs/refinement-profile.png', fullPage: true });
  await expect(b.locator('.card').first()).toContainText('Alex Updated');
  await a.getByText('Settings', { exact: true }).click();
  await a.getByText('Save preferences').click();
  await expect(a.getByRole('status')).toContainText('Preferences saved');
  if (process.env['CAPTURE'])
    await a.screenshot({ path: 'docs/refinement-shield.png', fullPage: true });
  const exportDownload = a.waitForEvent('download');
  await a.getByRole('button', { name: 'Export personal data' }).click();
  expect((await exportDownload).suggestedFilename()).toBe(
    'chatloop-personal-data.json',
  );
  await a.getByRole('button', { name: 'Sign out', exact: true }).click();
  await expect(a).toHaveURL(/login/);
  await Promise.all(contexts.map((c) => c.close()));
});

test('Email verification, recovery and replacement password work end to end', async ({
  page,
  request,
}) => {
  test.setTimeout(80000);
  await page.route('**/*', (r) =>
    new URL(r.request().url()).hostname === '127.0.0.1'
      ? r.continue()
      : r.abort(),
  );
  const email = 'recovery' + Date.now() + '@example.invalid';
  const code = async (kind: string) => {
    const response = await request.get(
      'http://127.0.0.1:9099/emulator/v1/projects/demo-chatloop/oobCodes',
    );
    const entries = await response.json();
    const entry = entries.oobCodes.find(
      (e: any) => e.email === email && e.requestType === kind,
    );
    expect(!!entry).toBeTruthy();
    return encodeURIComponent(entry.oobCode);
  };
  await page.goto('/register');
  await page.getByLabel('Display name').fill('Recovery Test');
  await page.getByLabel('Email address').fill(email);
  await page.locator('input[name=password]').fill('Original-Emulator-Only5!');
  await page.getByRole('button', { name: /Create account/ }).click();
  await expect(page.getByRole('heading', { name: 'ChatLoop' })).toBeVisible({
    timeout: 18000,
  });
  await page.getByLabel('Sign out').click();
  await expect(page).toHaveURL(/login/);
  await page.goto(
    '/action?mode=verifyEmail&oobCode=' + (await code('VERIFY_EMAIL')),
  );
  await page.getByRole('button', { name: 'Verify email' }).click();
  await expect(page.getByRole('status')).toContainText('Email verified');
  await page.goto('/forgot-password');
  await page.getByLabel('Email address').fill(email);
  await page.getByRole('button', { name: /Send reset link/ }).click();
  await expect(page.getByRole('status')).toContainText('matching account');
  await page.goto(
    '/action?mode=resetPassword&oobCode=' + (await code('PASSWORD_RESET')),
  );
  await page.getByLabel('New password').fill('Replacement-Emulator-Only9!');
  await page.getByRole('button', { name: 'Save password' }).click();
  await expect(page.getByRole('status')).toContainText('Password updated');
  await page.goto('/login');
  await page.getByLabel('Email address').fill(email);
  await page
    .locator('input[name=password]')
    .fill('Replacement-Emulator-Only9!');
  await page.getByRole('button', { name: /Sign in/ }).click();
  await expect(page.getByRole('heading', { name: 'ChatLoop' })).toBeVisible({
    timeout: 12000,
  });
  await page.reload();
  await expect(page.getByRole('heading', { name: 'ChatLoop' })).toBeVisible();
  await page.getByLabel('Settings', { exact: true }).click();
  await expect(page.getByText('Email verified')).toBeVisible();
  await page.getByText('Delete account', { exact: true }).click();
  await page.getByLabel('Current password').fill('Replacement-Emulator-Only9!');
  page.once('dialog', (d) => d.accept());
  await page
    .getByRole('button', { name: 'Permanently delete sign-in' })
    .click();
  await expect(page).toHaveURL(/login/);
});

test('Firebase Auth emulator handles both provider popups and linking', async ({
  page,
  context,
}) => {
  test.setTimeout(85000);
  // The emulator also uses the official Google iframe runtime. Never forward account requests.
  await context.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.hostname === '127.0.0.1') return route.continue();
    if (
      url.origin === 'https://apis.google.com' &&
      route.request().method() === 'GET' &&
      route.request().resourceType() === 'script'
    ) {
      const script = await fetch(url, {
        redirect: 'error',
        signal: AbortSignal.timeout(15000),
      });
      if (!script.ok) throw Error('Could not load Google iframe runtime');
      return route.fulfill({
        body: Buffer.from(await script.arrayBuffer()),
        contentType: 'application/javascript',
      });
    }
    return route.abort();
  });
  async function login(label: string) {
    const popup = page.waitForEvent('popup', { timeout: 32000 });
    await page.getByRole('button', { name: label, exact: true }).click();
    const provider = await popup;
    await provider.waitForURL('http://127.0.0.1:9099/**');
    await provider
      .locator('#add-account-button:visible,#autogen-button:visible')
      .first()
      .waitFor();
    if (await provider.locator('#add-account-button').isVisible())
      await provider.locator('#add-account-button').click();
    await provider.locator('#autogen-button').click();
    await provider.locator('#sign-in').click();
  }
  await page.goto('/login');
  await login('Google');
  await expect(page).toHaveURL(/app\/chats/, { timeout: 16000 });
  await page.getByLabel('Settings', { exact: true }).click();
  await expect(page.getByText('google.com', { exact: true })).toBeVisible();
  await login('Link GitHub');
  await expect(page.getByText('github.com', { exact: true })).toBeVisible({
    timeout: 12000,
  });
  await page.getByText('Sign out', { exact: true }).click();
  await expect(page).toHaveURL(/login/);
  await login('GitHub');
  await expect(page).toHaveURL(/app\/chats/, { timeout: 16000 });
});
