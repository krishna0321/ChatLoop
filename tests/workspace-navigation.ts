import { Page, expect, Locator } from '@playwright/test';

async function followRoute(page:Page,link:Locator){
  const href=await link.evaluate((a:HTMLAnchorElement)=>a.href);
  await link.click();
  await expect(page).toHaveURL(href);
}

/** Follow the same user-facing integrated navigation on any viewport. */
export async function openWorkspace(page: Page, name: string) {
  if (name === 'Inbox' || name === 'Demo inbox') {
    await page.getByRole('button',{name:'Close workspace panel',exact:true}).click();
    await expect(page.getByRole('dialog',{name:'Workspace panel'})).toHaveCount(0);
    return;
  }
  const panel = page.getByRole('dialog',{name:'Workspace panel'});
  // A deep-link navigation may finish before Angular's lazy outlet paints.
  const path=new URL(page.url()).pathname;
  if (path.startsWith('/app/') && path!=='/app/chats' && !/^\/app\/(?:chat|group)\/[^/]+$/.test(path) || /^\/demo\/(?:studio|space|shield)$/.test(path))
    await expect(panel).toBeVisible();
  if (await panel.isVisible()) {
    const entry = panel.getByRole('link',{name:name==='LoopShield'?'Privacy LoopShield':name,exact:true});
    if (await entry.isVisible()) { await followRoute(page,entry); return; }
    if(['LoopSpace','Profile','People','Contacts','About ChatLoop','Help'].includes(name)){
      const sections=panel.locator('details.more-sections');
      // Native details toggles during the default click action; the first
      // visibility probe can precede that toggle/layout. The target is known
      // to live in this menu, so wait for it instead of closing the panel and
      // attempting to click a deliberately inert sidebar.
      if(await sections.getAttribute('open')===null)await sections.locator('summary').click();
      await expect(sections).toHaveAttribute('open','');
      await expect(entry).toBeVisible();
      await followRoute(page,entry);
      return;
    }
    const button = panel.getByRole('button',{name,exact:true});
    if(name==='Sign out'&&path==='/app/settings'&&!new URL(page.url()).searchParams.has('section'))await expect(button).toBeVisible();
    if (await button.isVisible()) { await button.click(); return; }
    await panel.getByRole('button',{name:'Close workspace panel'}).click();
    await expect(panel).toHaveCount(0);
  }
  let menu=page.getByRole('dialog',{name:'More workspace actions'});
  if(!await menu.isVisible()){
    const trigger=page.getByRole('button',{name:'More workspace actions',exact:true});
    if(await trigger.isVisible())await trigger.click();
    else await page.getByRole('button',{name:'Open workspace menu from chat',exact:true}).click();
    await expect(menu).toBeVisible();
  }
  const link=menu.getByRole('link',{name,exact:true});
  if(await link.isVisible())await followRoute(page,link);
  else await menu.getByRole('button',{name,exact:true}).click();
}
