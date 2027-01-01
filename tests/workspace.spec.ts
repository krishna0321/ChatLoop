import { test, expect } from '@playwright/test';

const preview = 'http://127.0.0.1:4194';
test.beforeEach(async ({page}) => {
  page.on('pageerror', error => expect.soft(error.message, 'Uncaught workspace error').toBe(''));
  await page.route('**/*', route => route.request().url().startsWith(preview + '/') ? route.continue() : route.abort());
});

test('Workspace collection ordering, display mode, desktop navigation and local appearance preview', async ({page}) => {
  await page.goto(preview + '/demo/space');
  await expect(page.getByRole('heading',{name:'LoopSpace',exact:true})).toBeVisible();
  const railHeight=await page.getByRole('navigation',{name:'Workspace settings navigation'}).evaluate(el=>el.getBoundingClientRect().height/innerHeight);
  expect(railHeight,'Desktop workspace rail should fill available height').toBeGreaterThan(.90);
  await page.getByLabel('Sort collection').selectOption('title');
  await expect(page.locator('.collection-item h3')).toHaveText(['Design reference','Pack the camera','Weekend ideas']);
  const view = page.getByRole('group',{name:'Collection view'});
  await view.getByRole('button',{name:'list',exact:true}).click();
  await expect(page.locator('.library')).toHaveClass(/list-view/);
  await view.getByRole('button',{name:'grid',exact:true}).click();
  await expect(page.locator('.library')).not.toHaveClass(/list-view/);
  await page.getByRole('button',{name:'Collapse workspace navigation'}).click();
  await expect(page.locator('cl-settings-navigation')).toHaveClass(/nav-collapsed/);
  await page.getByRole('link',{name:'LoopStudio',exact:true}).click();
  await expect(page.getByRole('heading',{name:'LoopStudio',exact:true})).toBeVisible();
  await expect(page.locator('cl-settings-navigation')).toHaveClass(/nav-collapsed/);
  await page.getByRole('button',{name:'Expand workspace navigation'}).click();
  const presets=page.getByRole('group',{name:'Appearance presets'});
  await presets.getByRole('button',{name:'Midnight',exact:true}).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme-mode','dark');
  await presets.getByRole('button',{name:'Minimal',exact:true}).click();
  await expect(page.locator('html')).toHaveAttribute('data-solid','true');
  await expect(page.locator('html')).toHaveAttribute('data-wallpaper','plain');
  await page.getByLabel('Sample message',{exact:true}).fill('Local-only sample preview');
  await page.getByRole('button',{name:'Send sample message'}).click();
  await expect(page.locator('.preview-dialog')).toContainText('Local-only sample preview');
  await presets.getByRole('button',{name:'Frost',exact:true}).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme-mode','light');
  // All Loop pages and the inbox share one explicit desktop rail preference.
  await page.getByRole('button',{name:'Collapse workspace navigation'}).click();
  await page.getByRole('link',{name:/^(?:Demo )?inbox$/i}).click();
  await expect(page.getByRole('button',{name:'Expand navigation',exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Expand navigation',exact:true}).click();
  await page.getByRole('link',{name:'LoopSpace',exact:true}).click();
  await expect(page.getByRole('button',{name:'Collapse workspace navigation'})).toBeVisible();
});

test('Workspace adapts from small phone to 4K without clipped controls', async ({page}) => {
  test.setTimeout(120000);
  for(const [width,height] of [[320,740],[390,844],[844,390],[768,1024],[1440,900],[1920,1080],[3840,2160]]) {
    await page.setViewportSize({width,height});
    for(const [route, heading] of [['/demo/space','LoopSpace'],['/demo/studio','LoopStudio'],['/demo/shield','Settings · LoopShield']]) {
      await page.goto(preview + route);
      await expect(page.getByRole('heading',{name:heading,exact:true})).toBeVisible();
      const bounds = await page.evaluate(() => ({
        viewport: innerWidth, document: document.documentElement.scrollWidth,
        clipped: [...document.querySelectorAll('button:not(:disabled),a[href],input:not([type=hidden]),select')].filter(element=>{
          const r=element.getBoundingClientRect();
          return r.width>2&&r.height>2&&getComputedStyle(element).visibility!=='hidden'&&(r.left< -1||r.right>innerWidth+1);
        }).map(e=>e.getAttribute('aria-label')||e.textContent?.trim()),
      }));
      expect(bounds.document,heading+' '+width+' page width').toEqual(bounds.viewport);
      expect(bounds.clipped,heading+' '+width+' clipped controls').toEqual([]);
    }
  }
});

test('Multi-task checklists preserve legacy items and volatile collection view across guest navigation', async ({page}) => {
  await page.goto(preview + '/demo/space');
  const legacy=page.locator('.collection-item').filter({hasText:'Pack the camera'});
  await expect(legacy.getByLabel('Mark complete')).not.toBeChecked();
  await page.getByRole('button',{name:'New checklist',exact:true}).click();
  await page.getByLabel('Title').fill('Local task list');
  await page.getByRole('textbox',{name:'Details',exact:true}).fill('First task\nSecond task');
  await page.getByRole('button',{name:'Save item',exact:true}).click();
  const item=page.locator('.collection-item').filter({hasText:'Local task list'});
  await expect(item.getByLabel('First task',{exact:true})).not.toBeChecked();
  await item.getByLabel('First task',{exact:true}).check();
  await expect(item.getByLabel('Second task',{exact:true})).not.toBeChecked();
  await item.getByLabel('Second task',{exact:true}).check();
  await expect(page.getByRole('progressbar',{name:'Checklist completion'})).toHaveAttribute('aria-valuetext','1 of 2 checklists complete');
  await page.getByLabel('Search LoopSpace').fill('Local task list');
  await page.getByLabel('Sort collection').selectOption('title');
  await page.getByRole('group',{name:'Collection view'}).getByRole('button',{name:'list',exact:true}).click();
  await page.getByRole('link',{name:'LoopStudio',exact:true}).click();
  await page.getByRole('link',{name:'LoopSpace',exact:true}).click();
  await expect(page.getByLabel('Search LoopSpace')).toHaveValue('Local task list');
  await expect(page.getByLabel('Sort collection')).toHaveValue('title');
  await expect(page.locator('.library')).toHaveClass(/list-view/);
  await expect(item.getByLabel('First task',{exact:true})).toBeChecked();
  await expect(item.getByLabel('Second task',{exact:true})).toBeChecked();
  await item.getByLabel('First task',{exact:true}).uncheck();
  await expect(page.getByRole('progressbar',{name:'Checklist completion'})).toHaveAttribute('aria-valuetext','0 of 2 checklists complete');
  await page.getByLabel('Clear LoopSpace search').click();
  await expect(legacy.getByLabel('Mark complete')).not.toBeChecked();
});
