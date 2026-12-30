import { test, expect } from '@playwright/test';
test('Two isolated accounts exchange messages using only local Firebase emulators', async ({ browser }) => {
  test.setTimeout(90000);
  const contexts = await Promise.all([browser.newContext(), browser.newContext()]);
  const id = Date.now();
  const pages = await Promise.all(
    contexts.map(async (ctx, i) => {
      const p = await ctx.newPage();
      p.setDefaultTimeout(12000);
      await p.route('**/*', (r) =>
        new URL(r.request().url()).hostname === '127.0.0.1' ? r.continue() : r.abort(),
      );
      p.on('console', (m) => {
        if (m.type() === 'error') console.log(m.text().slice(0, 130));
      });
      p.on('pageerror', (e) => console.log(e.message));
      await p.goto('http://127.0.0.1:4193/register');
      await p.getByLabel('Display name').fill((i ? 'Bea' : 'Alex') + id);
      await p.getByLabel('Email address').fill('demo' + i + id + '@example.invalid');
      await p.locator('input[name=password]').fill('LocalEmulatorOnly-8!');
      await p.getByRole('button', { name: /Create account/ }).click();
      await expect(p.getByRole('heading', { name: 'ChatLoop' })).toBeVisible({ timeout: 15000 });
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
  await expect(b.locator('article')).toContainText('Can you read this?', { timeout: 8000 });
  await a.getByLabel('Edit message').click();
  await input.fill('See this instead');
  await input.press('Enter');
  await expect(b.locator('article')).toContainText('See this instead');
  a.once('dialog', (d) => d.accept());
  await a.getByLabel('Delete message').click();
  await expect(b.locator('article')).toContainText('Message deleted');
  await b.getByRole('textbox', { name: 'Message', exact: true }).fill('Confirmed');
  await b.getByLabel('Send message').click();
  await expect(a.locator('article').last()).toContainText('Confirmed');
  await a.getByLabel('Create a group').click();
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
    await a
      .locator('input[type=file]')
      .setInputFiles({
        name: 'lake.png',
        mimeType: 'image/png',
        buffer: Buffer.from(
          'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
          'base64',
        ),
      });
    await a.getByLabel('Send message').click();
    await expect(b.locator('.attachment')).toContainText('lake.png', { timeout: 12000 });
    const download = b.waitForEvent('download');
    await b.locator('.attachment').click();
    expect((await download).suggestedFilename()).toMatch(/png$/);
  }
  await a.getByLabel('Sign out').click();
  await expect(a).toHaveURL(/login/);
  await Promise.all(contexts.map((c) => c.close()));
});
