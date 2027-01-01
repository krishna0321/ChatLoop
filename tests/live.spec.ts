import { openWorkspace } from './workspace-navigation';
import { test, expect, type Page } from '@playwright/test';
import { join } from 'node:path';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment } from '@firebase/rules-unit-testing';
import {collection,getDocs,doc,getDoc} from 'firebase/firestore';

// Fictional, valid one-page PDFs. Optional comments exercise the configured
// storage-emulator transfer path without using private files.
function samplePdf(padding = 0) {
  let pdf = '%PDF-1.4\n' + (padding ? '%' + 'x'.repeat(padding) + '\n' : '');
  const offsets = [0];
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 200 200] /Contents 4 0 R /Resources << >> >>',
    '<< /Length 0 >>\nstream\nendstream',
  ];
  for (let i = 0; i < objects.length; i++) {
    offsets.push(Buffer.byteLength(pdf));
    pdf += (i + 1) + ' 0 obj\n' + objects[i] + '\nendobj\n';
  }
  const xref = Buffer.byteLength(pdf);
  pdf += 'xref\n0 5\n0000000000 65535 f \n' + offsets.slice(1).map((n) => String(n).padStart(10, '0') + ' 00000 n \n').join('');
  pdf += 'trailer\n<< /Size 5 /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF\n';
  return Buffer.from(pdf);
}
async function capture(page: Page, name: string, mobile = true) {
  const destination = process.env['CAPTURE_DIR'];
  if (!destination) return;
  const prior = page.viewportSize()!;
  try {
    for (const [device, width, height] of [['desktop', 1440, 925], ...(mobile ? [['mobile', 390, 844]] : [])] as [string, number, number][]) {
      await page.setViewportSize({ width, height });
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({ path: join(destination, 'emulator-' + device + '-' + name + '.jpg'), type: 'jpeg', quality: 87, fullPage: true, animations: 'disabled' });
    }
  } finally { await page.setViewportSize(prior); }
}

test('Two isolated accounts exchange messages using only local Firebase emulators', async ({
  browser,
}) => {
  test.setTimeout(process.env['CAPTURE_DIR'] ? 240000 : 180000);
  const contexts = await Promise.all([
    browser.newContext(),
    browser.newContext(),
  ]);
  const id = Date.now();
  const pages = await Promise.all(
    contexts.map(async (ctx, i) => {
      await ctx.grantPermissions(['microphone'], { origin: 'http://127.0.0.1:4193' });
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
      await p.locator('input[name=confirmation]').fill('LocalEmulatorOnly-8!');
      await p.getByRole('button', { name: /Create account/ }).click();
      await expect(p.getByRole('heading', { name: 'Messages', exact: true })).toBeVisible({
        timeout: 15000,
      });
      return p;
    }),
  );
  const [a, b] = pages;
  // Deterministic local-write race: keep the new conversation's parent write
  // pending while Firestore exposes its local snapshot. No protected history
  // query or composer may open until the backend acknowledges that parent.
  const parentWriteUrl=(url:URL)=>url.hostname==='127.0.0.1'&&url.pathname.includes('/Write/channel');
  let heldParentWrite=false,releaseParentWrite!:()=>void;
  const parentAck=new Promise<void>(resolve=>releaseParentWrite=resolve);
  const holdParent=async(route:import('@playwright/test').Route)=>{
    let body=route.request().postData()||'';
    try{body=decodeURIComponent(body.replace(/\+/g,' '));}catch{}
    if(!heldParentWrite&&body.includes('/documents/chats/')&&body.includes('createdAt')){
      heldParentWrite=true;
      await parentAck;
    }
    await route.fallback();
  };
  await a.route(parentWriteUrl,holdParent);
  try{
    await a.getByLabel('New message').click();
    await a.getByRole('dialog',{name:'New message'}).getByRole('button',{name:new RegExp('Bea'+id)}).click();
    await expect.poll(()=>heldParentWrite,{timeout:10000}).toBe(true);
    await a.evaluate(()=>new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
    await expect(a.locator('.row').filter({hasText:'Bea'+id})).toHaveCount(0);
    await expect(a.getByRole('textbox',{name:'Message',exact:true})).toHaveCount(0);
    await expect(a.getByRole('dialog',{name:'New message'})).toBeVisible();
  }finally{releaseParentWrite();}
  const input = a.getByRole('textbox', { name: 'Message', exact: true });
  await expect(input).toBeVisible();
  await a.unroute(parentWriteUrl,holdParent);
  await input.fill('Can you read this?');
  await input.press('Enter');
  await expect(b.locator('article')).toContainText('Can you read this?', {
    timeout: 12000,
  });
  await expect(a.locator('article')).toContainText('Can you read this?', {timeout:12000});
  await expect(a.getByText('Conversation history unavailable',{exact:true})).toHaveCount(0);
  await capture(a, 'authenticated-message');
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
  await openWorkspace(a,'Saved messages');
  await expect(a.locator('.surface')).toContainText('Reply from Alex');
  await a.getByLabel('Close tools').click();
  await openWorkspace(a,'Create a group/channel');
  if (process.env['CAPTURE'])
    await a.screenshot({
      path: 'docs/refinement-create-group.png',
      fullPage: true,
    });
  await capture(a, 'create-group');
  await a.getByPlaceholder('Example: Anime Lovers').fill('Lake Walk');
  await a
    .locator('.user')
    .filter({ hasText: 'Bea' + id })
    .click();
  await a.getByRole('button', { name: /Create & Open Chat/ }).click();
  await expect(a.getByRole('dialog',{name:'Workspace panel'})).toHaveCount(0);
  await expect(a.locator('.workspace > main header')).toContainText('Lake Walk');
  await b.locator('.row').filter({ hasText: 'Lake Walk' }).click();
  await input.fill('Group test');
  await input.press('Enter');
  await expect(b.locator('article').last()).toContainText('Group test');
  // Explicit bounded server history search, not a per-keystroke database scan.
  await b.getByLabel('LoopFind',{exact:true}).click();
  const findDialog=b.getByRole('dialog',{name:'LoopFind'});
  await findDialog.getByLabel('Search across workspace').fill('Confirmed');
  await expect(findDialog.locator('[data-search-result]')).toHaveCount(0);
  await findDialog.getByRole('button',{name:'Search recent conversations',exact:true}).click();
  await expect(findDialog.getByText(/Checked 1 conversation/)).toBeVisible();
  const remoteHit=findDialog.locator('[data-search-result]').filter({hasText:'Confirmed'});
  await expect(remoteHit).toHaveCount(1);await remoteHit.click();
  await expect(b.locator('main header')).toContainText('Alex'+id);
  await expect(b.locator('article.search-highlight')).toContainText('Confirmed');
  await b.locator('.row').filter({hasText:'Lake Walk'}).click();

  expect(process.env['FIREBASE_STORAGE_EMULATOR_HOST']).toBeTruthy();
  {
    await a.getByLabel('Conversation details').click();
    await expect(a.getByRole('region',{name:'Conversation information'})).toBeVisible();
    const bounds=await a.evaluate(()=>{const d=document.querySelector('.details')!.getBoundingClientRect(),m=document.querySelector('.dock')!.getBoundingClientRect();return {left:d.left,right:m.right};});
    expect(bounds.right).toBeLessThanOrEqual(bounds.left);
    await a.getByRole('button',{name:'Create folder',exact:true}).click();
    await a.getByLabel('New folder name').fill('Emulator projects');
    await a.getByRole('button',{name:'Create & assign'}).click();
    await expect(a.getByText('Private folder').locator('select')).toHaveValue('Emulator projects');
    await a.getByLabel('Close details').click();
    await a.getByLabel('Conversation folders').selectOption('Emulator projects');
    await a.getByRole('button',{name:'Manage selected folder'}).click();
    await a.getByLabel('Rename folder').fill('Emulator projects revised');
    await a.getByRole('button',{name:'Rename folder',exact:true}).click();
    await expect(a.getByLabel('Conversation folders')).toHaveValue('Emulator projects revised');
    await expect(a.locator('article')).toContainText('Group test');
    await a.getByLabel('Conversation folders').selectOption('');
    await a.getByLabel('Conversation details').click();
    await expect(a.getByText('Private folder').locator('select')).toHaveValue('Emulator projects revised');
    const chooser=a.waitForEvent('filechooser');
    await a.getByLabel('Attach media or PDF').click();
    await (await chooser).setFiles({
      name: 'sample-avatar.png',
      mimeType: 'image/png',
      buffer: readFileSync('src/assets/images/avatars/avatar-2.png'),
    });
    await expect(a.getByLabel('Selected attachment')).toContainText('sample-avatar.png');
    await expect(a.getByAltText('Selected image preview')).toBeVisible();
    await capture(a, 'selected-image', false);
    await a.getByLabel('Remove attachment').click();
    await expect(a.getByLabel('Selected attachment')).toHaveCount(0);
    await expect(a.getByLabel('Send message')).toBeDisabled();
    await a.locator('input[type=file]').setInputFiles({
      name: 'sample-avatar.png', mimeType: 'image/png',
      buffer: readFileSync('src/assets/images/avatars/avatar-2.png'),
    });
    await a.getByLabel('Send message').click();
    await expect(b.locator('.attachment')).toContainText('sample-avatar.png', {
      timeout: 12000,
    });
    const download = b.waitForEvent('download');
    await b.locator('.attachment').click();
    expect((await download).suggestedFilename()).toMatch(/png$/);
    await b.getByText('Open media', { exact: true }).click();
    await expect(b.locator('img.shared')).toBeVisible();
    await b.getByRole('button',{name:'Preview image sample-avatar.png'}).click();
    await expect(b.getByRole('dialog',{name:'Attachment preview'}).getByRole('img',{name:'sample-avatar.png'})).toBeVisible();
    await capture(b,'authenticated-image-lightbox',false);
    await b.getByLabel('Close attachment preview').click();

    // A large, entirely generated raster is optimized locally into a genuine
    // consented JPEG inside the same 600 KiB limit. The original stays selected
    // until the user accepts the exact returned size.
    const png=Buffer.from(await a.evaluate(()=>{
      const canvas=document.createElement('canvas');canvas.width=900;canvas.height=900;
      const context=canvas.getContext('2d')!,image=context.createImageData(900,900);let seed=987654321;
      for(let i=0;i<image.data.length;i+=4){for(let j=0;j<3;j++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;image.data[i+j]=seed>>>24;}image.data[i+3]=255;}
      context.putImageData(image,0,0);return canvas.toDataURL('image/png').split(',')[1];
    }),'base64');
    expect(png.length).toBeGreaterThan(600*1024);
    await a.locator('input[type=file]').setInputFiles({name:'large-sample.png',mimeType:'image/png',buffer:png});
    const optimization=a.getByRole('region',{name:'Local image optimization'});
    await expect(optimization).toBeVisible();
    await optimization.getByRole('button',{name:'Optimize image locally'}).click();
    await expect(optimization.getByRole('button',{name:'Use smaller image'})).toBeVisible();
    const output=Number((await optimization.getByRole('status').innerText()).match(/([0-9.]+) KiB/)?.[1]);
    expect(output).toBeGreaterThan(0);expect(output).toBeLessThanOrEqual(600);
    await expect(a.getByLabel('Selected attachment')).toContainText('large-sample.png');
    await optimization.getByRole('button',{name:'Use smaller image'}).click();
    await expect(a.getByLabel('Selected attachment')).toContainText('large-sample-optimized.jpg');
    await expect(a.getByLabel('Selected attachment')).toContainText('Locally optimized JPEG');
    await expect(optimization).toHaveCount(0);
    await a.getByLabel('Remove attachment').click();
    await expect(a.getByLabel('Selected attachment')).toHaveCount(0);

    // Larger attachments use the actual storage emulator; cancel before the
    // commit boundary and ensure the selected file is retained for retry.
    const storageInspection = await initializeTestEnvironment({
      projectId: 'demo-chatloop', storage: { host: '127.0.0.1', port: 9199 },
    });
    const listStorageObjects = () => storageInspection.withSecurityRulesDisabled(async (ctx) => {
      const store = ctx.storage('gs://demo-chatloop.appspot.com');
      async function list(path: string): Promise<string[]> {
        const entries = await store.ref(path).listAll();
        return [...entries.items.map((item) => item.fullPath), ...(await Promise.all(entries.prefixes.map((prefix) => list(prefix.fullPath)))).flat()];
      }
      return (await list('attachments')).sort();
    });
    const previousObjects = await listStorageObjects();
    await a.route('**/v0/b/**', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 1500));
      await route.continue().catch(() => {});
    });
    await a.locator('input[type=file]').setInputFiles({
      name: 'cancelled-sample.pdf', mimeType: 'application/pdf', buffer: samplePdf(700 * 1024),
    });
    await a.getByLabel('Send message').click();
    await a.getByLabel('Cancel attachment transfer').click();
    await expect(a.getByRole('alert')).toContainText('Attachment canceled');
    await expect(a.getByLabel('Selected attachment')).toContainText('cancelled-sample.pdf');
    await expect(b.locator('article').filter({ hasText: 'cancelled-sample.pdf' })).toHaveCount(0);
    await a.unroute('**/v0/b/**');
    // Let the deliberately delayed transport settle before inspecting the bucket.
    await a.waitForTimeout(1600);
    await expect.poll(listStorageObjects, { timeout: 10000 }).toEqual(previousObjects);
    await storageInspection.cleanup();
    await a.getByLabel('Remove attachment').click();
    await a.getByLabel('Dismiss').click();

    await a.locator('input[type=file]').setInputFiles({
      name: 'shared-sample.pdf', mimeType: 'application/pdf', buffer: samplePdf(),
    });
    await expect(a.getByLabel('Selected attachment')).toContainText('PDF');
    await a.getByLabel('Send message').click();
    await expect(b.locator('.attachment').filter({ hasText: 'shared-sample.pdf' })).toBeVisible();
    const pdfDownload = b.waitForEvent('download');
    await b.locator('.attachment').filter({ hasText: 'shared-sample.pdf' }).click();
    expect((await pdfDownload).suggestedFilename()).toMatch(/pdf$/);
    await b.locator('article').filter({hasText:'shared-sample.pdf'}).getByRole('button',{name:'Document details'}).click();
    await expect(b.getByRole('dialog',{name:'Attachment preview'})).toContainText('Download to view in your trusted PDF reader');
    await capture(b,'authenticated-document-details',false);
    await b.getByLabel('Close attachment preview').click();
    await b.getByLabel('LoopFind').click();
    await b.getByLabel('Search across workspace').fill('shared-sample');
    await expect(b.locator('.palette .search-result')).toHaveCount(1);
    await b.getByRole('button', { name: 'Files', exact: true }).click();
    await expect(b.locator('.palette .search-result')).toContainText('shared-sample.pdf');
    await b.locator('.palette .search-result').click();
    await expect(b.locator('article.search-highlight .attachment')).toContainText('shared-sample.pdf');
    await expect(b.locator('article.search-highlight .bubble p')).toHaveCount(0);

    // The isolated browser uses Chrome's built-in fake microphone, never a
    // person's microphone, but sends actual MediaRecorder output end to end.
    await a.getByLabel('Record voice message').click();
    await expect(a.getByLabel('Finish recording')).toBeVisible();
    await a.waitForTimeout(1600);
    await a.getByLabel('Finish recording').click();
    await expect(a.getByLabel('Preview selected voice or audio')).toBeVisible();
    await a.getByLabel('Send message').click();
    const voice = b.locator('article').filter({ hasText: 'Voice note' });
    await expect(voice.locator('.attachment')).toBeVisible();
    await voice.getByText('Open media', { exact: true }).click();
    const player = voice.locator('audio');
    await expect(player).toBeVisible();
    await expect.poll(() => player.evaluate((el: HTMLAudioElement) => el.readyState)).toBeGreaterThanOrEqual(2);
    await player.evaluate((el: HTMLAudioElement) => el.play());
    await expect.poll(() => player.evaluate((el: HTMLAudioElement) => el.currentTime)).toBeGreaterThan(0);
    await capture(b, 'received-voice');
    // Re-optimize, explicitly accept and send the small JPEG. The recipient
    // sees a real inline attachment, not the oversized original.
    await a.locator('input[type=file]').setInputFiles({name:'large-sample.png',mimeType:'image/png',buffer:png});
    await optimization.getByRole('button',{name:'Optimize image locally'}).click();
    await optimization.getByRole('button',{name:'Use smaller image'}).click();
    await a.getByLabel('Send message').click();
    const optimizedMessage=b.locator('article').filter({hasText:'large-sample-optimized.jpg'});
    await expect(optimizedMessage.locator('.attachment')).toBeVisible();
    await expect(b.locator('article').filter({hasText:'large-sample.png'})).toHaveCount(0);
    await optimizedMessage.getByText('Open media',{exact:true}).click();
    await expect(optimizedMessage.locator('img.shared')).toBeVisible();
    await a.getByLabel('Close details').click();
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
  await openWorkspace(a,'LoopSpace');
  await a.getByRole('button',{name:'New note',exact:true}).click();
  await expect(a.getByRole('dialog',{name:'Create item'})).toBeVisible();
  await a.getByLabel('Title').fill('Project notes');
  await a.getByRole('textbox',{name:'Details',exact:true}).fill('Private note body');
  await a.getByRole('button', { name: 'Save item' }).click();
  await expect(a.getByRole('heading', { name: 'Project notes' })).toBeVisible();
  await capture(a, 'loopspace');
  if (process.env['CAPTURE'])
    await a.screenshot({ path: 'docs/space.png', fullPage: true });
  await openWorkspace(b,'LoopSpace');
  await expect(b.getByText('Nothing saved here yet')).toBeVisible();
  await openWorkspace(a,'Inbox');
  await openWorkspace(b,'Inbox');
  // The channel creation and read-only member experience use the same layout.
  await openWorkspace(a,'Create a group/channel');
  await a.getByRole('button', { name: 'Channel', exact: true }).click();
  await expect(
    a.getByText('Only admins can publish announcements.'),
  ).toBeVisible();
  if (process.env['CAPTURE'])
    await a.screenshot({
      path: 'docs/refinement-create-channel.png',
      fullPage: true,
    });
  await capture(a, 'create-channel');
  await a.getByPlaceholder('Example: Anime Lovers').fill('Studio bulletin');
  await a
    .locator('.user')
    .filter({ hasText: 'Bea' + id })
    .click();
  await a.getByRole('button', { name: /Create & Open Chat/ }).click();
  await expect(a.getByRole('dialog',{name:'Workspace panel'})).toHaveCount(0);
  await expect(a.locator('.workspace > main header')).toContainText('Studio bulletin');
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
  const manageRoom=a.getByRole('link',{name:'Manage room',exact:true});
  const roomInfoHref=await manageRoom.evaluate((link:HTMLAnchorElement)=>link.href);
  await manageRoom.click();
  // The existing conversation-details drawer already contains a heading
  // named Studio bulletin. Wait for the actual room-information route AND its
  // scoped panel; that prevents a stale drawer from satisfying the assertion.
  await expect(a).toHaveURL(roomInfoHref);
  await expect(a).toHaveURL(/\/app\/group\/[^/]+\/info(?:\?|$)/);
  const roomInfoPanel=a.getByRole('dialog',{name:'Workspace panel'});
  await expect(roomInfoPanel.getByRole('heading',{name:'Room details',exact:true})).toBeVisible();
  await expect(roomInfoPanel.getByRole('heading',{name:'Studio bulletin',exact:true})).toBeVisible();
  if (process.env['CAPTURE'])
    await a.screenshot({
      path: 'docs/refinement-room-info.png',
      fullPage: true,
    });
  await capture(a, 'room-info');
  // Follow the actual contextual More menu on the now-mounted panel.
  const sections=roomInfoPanel.locator('details.more-sections');
  await sections.locator('summary').click();
  await expect(sections).toHaveAttribute('open','');
  const peopleLink=sections.getByRole('link',{name:'People',exact:true});
  await expect(peopleLink).toBeVisible();
  const peopleHref=await peopleLink.evaluate((link:HTMLAnchorElement)=>link.href);
  await peopleLink.click();
  await expect(a).toHaveURL(peopleHref);
  await expect(roomInfoPanel.getByRole('heading',{name:'People',exact:true})).toBeVisible();
  await capture(a, 'people');
  if (process.env['CAPTURE'])
    await a.screenshot({ path: 'docs/refinement-people.png', fullPage: true });
  await a
    .locator('.userRow')
    .filter({ hasText: 'Bea' + id })
    .getByText('Add friend')
    .click();
  await openWorkspace(b,'Contacts');
  await b.getByText('Accept', { exact: true }).click();
  await openWorkspace(a,'Contacts');
  await expect(a.locator('.card').first()).toContainText('Bea' + id);
  await a.getByLabel('Search contacts').fill('No matching synthetic friend');
  await expect(a.locator('.userRow').filter({hasText:'Bea'+id})).toHaveCount(0);
  await a.getByLabel('Search contacts').fill('Bea'+id);
  await expect(a.locator('.card').first()).toContainText('Bea'+id);
  await a.getByLabel('Search contacts').clear();
  if (process.env['CAPTURE'])
    await a.screenshot({
      path: 'docs/refinement-contacts.png',
      fullPage: true,
    });
  await capture(a, 'contacts');
  await openWorkspace(a,'Profile');
  await a.getByLabel('Display name').fill('Alex Updated');
  await a.getByLabel('Unique username').fill('alex' + id);
  await a.getByText('Save changes', { exact: true }).click();
  await expect(a.getByRole('status')).toContainText('Profile saved');
  await capture(a, 'profile');
  if (process.env['CAPTURE'])
    await a.screenshot({ path: 'docs/refinement-profile.png', fullPage: true });
  await expect(b.locator('.card').first()).toContainText('Alex Updated');
  await openWorkspace(a,'Settings');
  await a.getByText('Save preferences').click();
  await expect(a.getByRole('status')).toContainText('Preferences saved');
  await capture(a, 'loopshield');
  if (process.env['CAPTURE'])
    await a.screenshot({ path: 'docs/refinement-shield.png', fullPage: true });
  const exportDownload = a.waitForEvent('download');
  await a.getByRole('button', { name: 'Export personal data' }).click();
  expect((await exportDownload).suggestedFilename()).toBe(
    'chatloop-personal-data.json',
  );
  // The settings hub switches between real account sections without remounting.
  await a.getByRole('navigation',{name:'Workspace settings navigation'}).getByRole('link', { name: 'Notifications', exact: true }).click();
  await expect(a.getByRole('heading', { name: 'Notifications', exact: true })).toBeVisible();
  await expect(a.getByText('Show unread badge and allow notifications')).toBeVisible();
  await capture(a, 'settings-notifications');
  await a.getByRole('link', { name: 'Data & storage', exact: true }).click();
  await expect(a.getByRole('heading', { name: 'Data & storage', exact: true })).toBeVisible();
  await expect(a.getByText(/Maximum per attachment/)).toBeVisible();
  await capture(a, 'settings-storage');
  await a.getByRole('link', { name: 'Folders & focus', exact: true }).click();
  await expect(a.getByRole('heading', { name: 'Conversation folders', exact: true })).toBeVisible();
  await capture(a, 'settings-folders');
  await openWorkspace(a,'LoopStudio');
  await expect(a).toHaveURL(/settings\?.*section=appearance/);
  await expect(a.getByRole('heading',{name:'LoopStudio',exact:true})).toBeVisible();
  await expect(a.getByRole('navigation',{name:'Workspace settings navigation'})).toHaveCount(1);
  await capture(a,'settings-appearance');
  await openWorkspace(a,'Inbox');
  await a.getByLabel('LoopFind',{exact:true}).click();
  await expect(a).toHaveURL(/chats\?.*feature=find/);
  await expect(a.getByRole('dialog',{name:'LoopFind'})).toBeVisible();
  await a.getByLabel('Close LoopFind').click();
  await openWorkspace(a,'Settings');
  await openWorkspace(a,'Inbox');
  await a.getByLabel('LoopFocus',{exact:true}).click();
  await expect(a).toHaveURL(/chats\?.*feature=focus/);
  await expect(a.getByRole('heading',{name:'LoopFocus',exact:true})).toBeVisible();
  await a.getByRole('button',{name:'Exit Focus',exact:true}).click();
  await openWorkspace(a,'Settings');
  await expect(a.getByRole('heading', { name: 'Settings', exact: true })).toBeVisible();
  // Actual permission rejection: a fictional peer blocks direct messaging.
  // Preserve the exact selected PDF and caption, then retry after unblock.
  await b.getByRole('link', { name: 'Alex Updated', exact: true }).click();
  await b.getByRole('button', { name: 'Block', exact: true }).click();
  await expect(b.getByRole('status')).toContainText('Direct messaging blocked');
  await openWorkspace(a,'Inbox');
  await a.locator('.row').filter({ hasText: 'Bea' + id }).click();
  await input.fill('Permission retry caption');
  await a.locator('input[type=file]').setInputFiles({
    name: 'retry-sample.pdf', mimeType: 'application/pdf', buffer: samplePdf(),
  });
  await a.getByLabel('Send message').click();
  await expect(a.getByRole('alert')).toContainText('Your draft and selected attachment remain');
  await expect(input).toHaveValue('Permission retry caption');
  await expect(a.getByLabel('Selected attachment')).toContainText('retry-sample.pdf');
  await b.getByRole('button', { name: 'Unblock', exact: true }).click();
  await expect(b.getByRole('status')).toContainText('Unblocked');
  await openWorkspace(b,'Inbox');
  await b.locator('.row').filter({ hasText: 'Alex Updated' }).click();
  await a.getByLabel('Send message').click();
  await expect(b.locator('article').filter({ hasText: 'Permission retry caption' })).toContainText('retry-sample.pdf');
  await openWorkspace(a,'Sign out');
  await expect(a).toHaveURL(/login/);
  await Promise.all(contexts.map((c) => c.close()));
});

test('Email verification, recovery and replacement password work end to end', async ({
  page,
  request,
}) => {
  test.setTimeout(150000);
  await page.route('**/*', (r) =>
    new URL(r.request().url()).hostname === '127.0.0.1'
      ? r.continue()
      : r.abort(),
  );
  const email = 'recovery' + Date.now() + '@example.invalid';
  const code = async (kind: string,address=email) => {
    const response = await request.get(
      'http://127.0.0.1:9099/emulator/v1/projects/demo-chatloop/oobCodes',
    );
    const entries = await response.json();
    const entry = entries.oobCodes.find(
      (e: any) => e.email === address && e.requestType === kind,
    );
    expect(!!entry).toBeTruthy();
    return encodeURIComponent(entry.oobCode);
  };
  await page.goto('/register');
  await page.getByLabel('Display name').fill('Recovery Test');
  await page.getByLabel('Email address').fill(email);
  await page.locator('input[name=password]').fill('Original-Emulator-Only5!');
  await page.locator('input[name=confirmation]').fill('Mismatch-Emulator-Only6!');
  await page.getByRole('button', { name: /Create account/ }).click();
  await expect(page.getByRole('alert')).toContainText('both passwords match');
  await page.locator('input[name=confirmation]').fill('Original-Emulator-Only5!');
  await page.getByRole('button', { name: /Create account/ }).click();
  await expect(page.getByRole('heading', { name: 'Messages', exact: true })).toBeVisible({
    timeout: 18000,
  });
  await openWorkspace(page,'Sign out');
  await expect(page).toHaveURL(/login/);
  const verificationCode=await code('VERIFY_EMAIL');
  await page.goto('/auth/action?mode=resetPassword&oobCode='+verificationCode);
  await expect(page.getByRole('alert')).toContainText('does not match');
  await expect(page.getByLabel('New password',{exact:true})).toHaveCount(0);
  await expect.poll(()=>new URL(page.url()).search).toBe('');
  await page.goto('/auth/action?mode=verifyEmail&oobCode='+verificationCode+'&continueUrl='+encodeURIComponent('http://127.0.0.1:4193/app/settings?section=notifications'));
  await expect(page.getByRole('button',{name:'Verify email',exact:true})).toBeVisible();
  await capture(page,'auth-verify-ready');
  await page.getByRole('button', { name: 'Verify email' }).click();
  await expect(page.getByRole('status')).toContainText('Email verified');
  await expect(page.getByRole('link',{name:'Continue to ChatLoop'})).toHaveAttribute('href',/returnTo=.*settings/);
  await capture(page,'auth-verify-success');
  await page.goto('/auth/action?mode=verifyEmail&oobCode='+verificationCode);
  await expect(page.getByRole('alert')).toContainText('invalid, already used');
  await capture(page,'auth-used-link');
  await page.goto('/forgot-password');
  await page.getByLabel('Email address').fill(email);
  await page.getByRole('button', { name: /Send reset link/ }).click();
  await expect(page.getByRole('status')).toContainText('matching account');
  const resetCode=await code('PASSWORD_RESET');
  await page.goto('/auth/action?mode=resetPassword&oobCode='+resetCode+'&continueUrl='+encodeURIComponent('https://untrusted.example.invalid/app/chats'));
  await expect(page.getByLabel('New password',{exact:true})).toBeVisible();
  await capture(page,'auth-reset-ready');
  const priorViewport=page.viewportSize()!;
  await page.setViewportSize({width:320,height:720});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(320);
  await page.setViewportSize(priorViewport);
  await page.emulateMedia({colorScheme:'dark'});
  await expect(page.locator('body')).toHaveClass(/dark-mode/);
  await capture(page,'auth-reset-system-dark');
  await page.emulateMedia({colorScheme:'light'});
  await expect(page.locator('body')).not.toHaveClass(/dark-mode/);
  await page.getByLabel('New password',{exact:true}).fill('Replacement-Emulator-Only9!');
  await page.getByLabel('Confirm new password',{exact:true}).fill('Mismatched-Emulator-Only8!');
  await expect(page.getByText('Passwords do not match.')).toBeVisible();
  await page.getByRole('button',{name:'Save password'}).click();
  await expect(page.getByRole('alert')).toContainText('both passwords match');
  await page.getByLabel('Confirm new password',{exact:true}).fill('Replacement-Emulator-Only9!');
  await page.getByLabel('Show new password',{exact:true}).click();
  await expect(page.getByLabel('New password',{exact:true})).toHaveAttribute('type','text');
  await page.getByLabel('Hide new password',{exact:true}).click();
  await page.getByRole('button', { name: 'Save password' }).click();
  await expect(page.getByRole('status')).toContainText('Password updated');
  await expect(page.getByRole('link',{name:'Continue to ChatLoop'})).toHaveAttribute('href','/login?returnTo=%2Fapp%2Fchats');
  await capture(page,'auth-reset-success');
  await page.getByRole('link',{name:'Continue to ChatLoop'}).click();
  await page.getByLabel('Email address').fill(email);
  await page
    .locator('input[name=password]')
    .fill('Replacement-Emulator-Only9!');
  await page.getByRole('button', { name: /Sign in/ }).click();
  await expect(page.getByRole('heading', { name: 'Messages', exact: true })).toBeVisible({
    timeout: 12000,
  });
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Messages', exact: true })).toBeVisible();
  await openWorkspace(page,'Settings');
  await expect(page.getByText('Email verified')).toBeVisible();
  await page.getByRole('button',{name:'Link GitHub',exact:true}).click();
  await expect(page.getByRole('button',{name:'Confirm current sign-in'})).toBeDisabled();
  await page.getByLabel('Current password for linking').fill('incorrect-emulator-password');
  await page.getByRole('button',{name:'Confirm current sign-in'}).click();
  await expect(page.getByRole('button',{name:'Confirm current sign-in'})).toBeDisabled();
  await expect(page.getByRole('button',{name:'Continue linking GitHub'})).toHaveCount(0);
  await page.getByRole('button',{name:'Cancel linking'}).click();
  await page.getByText('Delete account', { exact: true }).click();
  await page.getByLabel('Current password').fill('Replacement-Emulator-Only9!');
  page.once('dialog', (d) => d.accept());
  await page
    .getByRole('button', { name: 'Permanently delete sign-in' })
    .click();
  await expect(page).toHaveURL(/login/);
});

test('Verified email change, recovery, and password change preserve the existing account',async({page,request})=>{
  test.setTimeout(150000);
  await page.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
  const email='credential-'+Date.now()+'@example.invalid',newEmail='changed-'+Date.now()+'@example.invalid';
  const original='Original-Local-Only7!',updated='Updated-Local-Only8!';
  const env=await initializeTestEnvironment({projectId:'demo-chatloop',firestore:{host:'127.0.0.1',port:8080}});
  const findCode=async(kind:string,address:string)=>{
    const result=await request.get('http://127.0.0.1:9099/emulator/v1/projects/demo-chatloop/oobCodes');
    const entries=(await result.json()).oobCodes;
    const entry=entries.find((e:any)=>e.email===address&&e.requestType===kind);
    expect(!!entry).toBeTruthy();
    return encodeURIComponent(entry.oobCode);
  };
  const signIn=async(address:string,password:string)=>{
    await page.goto('/login');await page.getByLabel('Email address').fill(address);
    await page.locator('input[name=password]').fill(password);
    await page.getByRole('button',{name:'Sign in',exact:true}).click();
    await expect(page.getByRole('heading',{name:'Messages',exact:true})).toBeVisible();
  };
  const settings=async()=>{await page.goto('/app/settings');await expect(page.getByRole('heading',{name:'Settings',exact:true})).toBeVisible();};
  const logout=async()=>{await settings();await openWorkspace(page,'Sign out');await expect(page.getByRole('heading',{name:'Welcome back'})).toBeVisible();};
  try{
    await page.goto('/register');await page.getByLabel('Display name').fill('Fictional credential review');
    await page.getByLabel('Email address').fill(email);await page.locator('input[name=password]').fill(original);await page.locator('input[name=confirmation]').fill(original);
    await page.getByRole('button',{name:'Create account',exact:true}).click();await expect(page.getByRole('heading',{name:'Messages',exact:true})).toBeVisible();
    let uid='';
    await env.withSecurityRulesDisabled(async admin=>{
      const list=await getDocs(collection(admin.firestore(),'users'));
      uid=list.docs.find(d=>d.get('email')===email)?.id||'';
      expect(uid).not.toBe('');
    });
    await page.goto('/auth/action?mode=verifyEmail&oobCode='+await findCode('VERIFY_EMAIL',email));
    await page.getByRole('button',{name:'Verify email'}).click();await expect(page.getByRole('status')).toContainText('Email verified');
    await settings();await page.getByRole('button',{name:'Change email',exact:true}).click();
    await page.getByLabel('Current password for account change').fill('Incorrect-Local-Only7!');
    await page.getByLabel('New email address').fill(newEmail);
    await page.getByRole('button',{name:'Send verification link'}).click();
    await expect(page.getByRole('status')).toContainText('current identity');
    await page.getByLabel('Current password for account change').fill(original);
    await page.getByRole('button',{name:'Send verification link'}).click();
    await expect(page.getByRole('status')).toContainText('current sign-in email remains unchanged');
    await expect(page.locator('.account-row')).toContainText(email);
    const changeCode=await findCode('VERIFY_AND_CHANGE_EMAIL',email);
    await page.goto('/auth/action?mode=verifyAndChangeEmail&oobCode='+changeCode);
    await expect(page.getByRole('button',{name:'Confirm email change'})).toBeVisible();
    await capture(page,'auth-email-change-ready');
    await page.getByRole('button',{name:'Confirm email change'}).click();await expect(page.getByRole('status')).toContainText('Email address updated');
    await expect(page.getByRole('link',{name:'Continue to ChatLoop'})).toBeVisible();
    await signIn(newEmail,original);await settings();await expect(page.locator('.account-row')).toContainText(newEmail);
    await env.withSecurityRulesDisabled(async admin=>{
      const db=admin.firestore();expect((await getDoc(doc(db,'users',uid))).get('email')).toBe(newEmail);
      expect((await getDoc(doc(db,'directory',uid))).get('name')).toBe('Fictional credential review');
    });
    // The installed emulator does not generate a RECOVER_EMAIL record from
    // the verified-change branch. Its local-only direct email update path
    // does generate a genuine revocation code. Use that exclusively as a
    // synthetic fixture; the ChatLoop application never uses direct update.
    const endpoint='http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/';
    const loginFixture=await request.post(endpoint+'accounts:signInWithPassword?key=demo-key',{data:{email:newEmail,password:original,returnSecureToken:true}});
    expect(loginFixture.ok()).toBeTruthy();
    const fixtureToken=(await loginFixture.json()).idToken;
    const fixtureUpdate=await request.post(endpoint+'accounts:update?key=demo-key',{data:{idToken:fixtureToken,email:'temporary-'+Date.now()+'@example.invalid',returnSecureToken:true}});
    expect(fixtureUpdate.ok()).toBeTruthy();
    const recoverCode=await findCode('RECOVER_EMAIL',newEmail);
    await page.goto('/auth/action?mode=recoverEmail&oobCode='+recoverCode);
    await expect(page.getByRole('button',{name:'Restore email'})).toBeVisible();
    await capture(page,'auth-email-recovery-ready');
    await page.getByRole('button',{name:'Restore email'}).click();await expect(page.getByRole('status')).toContainText('Email address restored');
    // Completion means the matching session is fully signed out, not just
    // that Firebase redeemed the code. The original account must sign in anew.
    await expect(page.getByRole('link',{name:'Continue to ChatLoop'})).toBeVisible();
    await capture(page,'auth-email-recovery-success');
    await page.getByRole('button',{name:'Request password reset'}).click();await expect(page.getByText('If a matching account is available, check your inbox')).toBeVisible();
    await page.getByRole('link',{name:'Continue to ChatLoop'}).click();
    await expect(page.getByRole('heading',{name:'Welcome back'})).toBeVisible();
    await signIn(newEmail,original);await settings();
    await page.getByRole('button',{name:'Change password',exact:true}).click();
    await page.getByLabel('Current password for account change').fill(original);
    await page.getByLabel('New account password',{exact:true}).fill(updated);
    await page.getByLabel('Confirm new account password',{exact:true}).fill(updated);
    await page.getByRole('button',{name:'Save new password'}).click();await expect(page.getByRole('status')).toContainText('Password changed');
    await logout();await signIn(newEmail,updated);
    await env.withSecurityRulesDisabled(async admin=>{const db=admin.firestore();expect((await getDoc(doc(db,'users',uid))).get('email')).toBe(newEmail);expect((await getDoc(doc(db,'directory',uid))).get('name')).toBe('Fictional credential review');});
    // Redeeming another fictional account's action must not silently sign
    // out the account currently open in this browser.
    const otherEmail='unrelated-'+Date.now()+'@example.invalid';
    const other=await request.post(endpoint+'accounts:signUp?key=demo-key',{data:{email:otherEmail,password:'Other-Local-Only9!',returnSecureToken:true}});
    expect(other.ok()).toBeTruthy();
    const otherReset=await request.post(endpoint+'accounts:sendOobCode?key=demo-key',{data:{requestType:'PASSWORD_RESET',email:otherEmail}});
    expect(otherReset.ok()).toBeTruthy();
    await page.goto('/auth/action?mode=resetPassword&oobCode='+await findCode('PASSWORD_RESET',otherEmail));
    await page.getByLabel('New password',{exact:true}).fill('Other-Replaced-Local9!');
    await page.getByLabel('Confirm new password',{exact:true}).fill('Other-Replaced-Local9!');
    await page.getByRole('button',{name:'Save password',exact:true}).click();
    await expect(page.getByRole('status')).toContainText('Password updated');
    await expect(page.getByRole('button',{name:'Sign out and continue',exact:true})).toBeVisible();
    await settings();await expect(page.locator('.account-row')).toContainText(newEmail);
  }finally{await env.cleanup();}
});

test('Account action rejects unsafe parameters and displays a simulated expired-code response',async({page})=>{
  await page.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
  for(const path of [
    '/auth/action?mode=unsupported&oobCode=InvalidFixture123',
    '/auth/action?mode=resetPassword&oobCode=InvalidFixture123&oobCode=DuplicateFixture123',
    '/auth/action?mode=verifyEmail&oobCode=InvalidFixture123&apiKey=DifferentProjectFixture',
  ]){
    await page.goto(path);await expect(page.getByRole('alert')).toContainText('incomplete or unsupported');
    await expect.poll(()=>new URL(page.url()).search).toBe('');
    await expect(page.locator('input[name=password]')).toHaveCount(0);
  }
  await page.goto('/action?mode=resetPassword&oobCode=InvalidFixture123');
  await expect(page.getByRole('alert')).toContainText('invalid, already used');
  // The installed Auth emulator stores OOB codes without timestamps/TTL.
  // Simulate only its official expiry error response to verify the UI mapping.
  await page.route(url=>url.hostname==='127.0.0.1'&&url.pathname.endsWith('/accounts:resetPassword'),r=>r.fulfill({status:400,contentType:'application/json',body:JSON.stringify({error:{code:400,message:'EXPIRED_OOB_CODE'}})}));
  await page.goto('/auth/action?mode=resetPassword&oobCode=ExpiredFixture123');
  await expect(page.getByRole('alert')).toContainText('has expired');
  await expect(page.locator('input[name=password]')).toHaveCount(0);
  await capture(page,'auth-expired-link');
});
test('Firebase Auth emulator handles both provider popups and linking', async ({
  page,
  context,
}) => {
  test.setTimeout(140000);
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
  await openWorkspace(page,'Settings');
  await expect(page.locator('.provider-list').getByText('Google', { exact: true })).toBeVisible();
  const originalEmail=await page.locator('.account-row .setting-copy b').textContent();
  await page.getByRole('button',{name:'Link GitHub',exact:true}).click();
  await expect(page.getByRole('group',{name:'Confirm account before linking'})).toBeVisible();
  await expect(page.getByRole('button',{name:'Continue linking GitHub'})).toHaveCount(0);
  const challenge=page.waitForEvent('popup',{timeout:32000});
  await page.getByRole('button',{name:'Confirm current sign-in'}).click();
  const existing=await challenge;
  await existing.waitForURL('http://127.0.0.1:9099/**');
  await existing.getByText(originalEmail!,{exact:true}).click();
  if(await existing.locator('#sign-in').isVisible())await existing.locator('#sign-in').click();
  await expect(page.getByText('Identity confirmed. Continue to link the new sign-in method.')).toBeVisible({timeout:12000});
  await login('Continue linking GitHub');
  await expect(page.locator('.provider-list').getByText('GitHub', { exact: true })).toBeVisible({
    timeout: 12000,
  });
  const accountEmail=(await page.locator('.account-row .setting-copy small').allTextContents()).find(text=>text.includes('@'));
  expect(accountEmail).toBeTruthy();
  await page.getByRole('button',{name:'Set password',exact:true}).click();
  await page.getByLabel('New account password',{exact:true}).fill('Added-Local-Password9!');
  await page.getByLabel('Confirm new account password',{exact:true}).fill('Added-Local-Password9!');
  const passwordProof=page.waitForEvent('popup',{timeout:32000});
  await page.getByRole('button',{name:'Add password',exact:true}).click();
  const proofPopup=await passwordProof;await proofPopup.waitForURL('http://127.0.0.1:9099/**');
  await proofPopup.getByText(originalEmail!,{exact:true}).click();
  if(await proofPopup.locator('#sign-in').isVisible())await proofPopup.locator('#sign-in').click();
  await expect(page.getByRole('status')).toContainText('Email and password sign-in added');
  await expect(page.locator('.provider-list').getByText('Email & password',{exact:true})).toBeVisible();
  await openWorkspace(page,'Sign out');
  await expect(page).toHaveURL(/login/);
  await page.getByLabel('Email address').fill(accountEmail!);
  await page.locator('input[name=password]').fill('Added-Local-Password9!');
  await page.getByRole('button',{name:'Sign in',exact:true}).click();
  await expect(page).toHaveURL(/app\/chats/);
  await openWorkspace(page,'Settings');
  await expect(page.locator('.provider-list').getByText('Google',{exact:true})).toBeVisible();
  await expect(page.locator('.provider-list').getByText('GitHub',{exact:true})).toBeVisible();
  await openWorkspace(page,'Sign out');
  await expect(page).toHaveURL(/login/);
  await login('GitHub');
  await expect(page).toHaveURL(/app\/chats/, { timeout: 16000 });
});
