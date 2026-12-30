import { test, expect } from '@playwright/test';
test.beforeEach(async ({ page }) => {
  page.on('pageerror', (e) => console.log('Page error', e.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') console.log(msg.text().slice(0, 180));
  });
  await page.route('**/*', (r) =>
    r.request().url().startsWith('http://127.0.0.1:4193/') ? r.continue() : r.abort(),
  );
});
test('Sign-in, registration, password reset and protected route', async ({ page }) => {
  await page.goto('/login');
  await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  if (process.env['CAPTURE']) await page.screenshot({ path: 'docs/login.png' });
  await page.getByText('Create account').click();
  await expect(page.getByLabel('Display name')).toBeVisible();
  await expect(page.getByLabel('Password', { exact: false }).first()).toHaveAttribute('minlength', '12');
  await page.getByText('Back to sign in').click();
  await page.getByText('Forgot password?').click();
  await expect(page.getByText('Send reset link')).toBeVisible();
  await page.goto('/app/chats');
  await expect(page).toHaveURL(/login/);
});
test('Demo runs without a backend and never persists message text', async ({ page }) => {
  await page.goto('/login');
  await page.getByText('Explore the demo').click();
  await expect(page.locator('article')).toHaveCount(6);
  await page.evaluate(() => document.fonts.ready);
  if (process.env['CAPTURE']) await page.screenshot({ path: 'docs/inbox.png' });
  const draft = page.getByRole('textbox', { name: 'Message', exact: true });
  await draft.fill('<em>Test private text</em>');
  await draft.press('Enter');
  await expect(page.locator('article').last()).toContainText('<em>Test private text</em>');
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
test('Draft isolation, search, pin, mute and read-only channels', async ({ page }) => {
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
  await expect(page.getByText('Only channel admins can post here.')).toBeVisible();
});
test('Mobile navigation, emoji, new chat and exit', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/demo');
  await page.getByText('Weekend Hikers').first().click();
  await expect(page.getByLabel('Back to chats')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  if (process.env['CAPTURE']) await page.screenshot({ path: 'docs/mobile.png' });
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
