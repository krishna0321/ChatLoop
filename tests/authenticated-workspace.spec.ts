import { test, expect } from '@playwright/test';
import { initializeTestEnvironment, assertFails } from '@firebase/rules-unit-testing';
import { createReviewAccounts } from './review-fixture.mjs';
import { collection, doc, getDocs, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import { readFileSync } from 'node:fs';

test('Authenticated profile keeps a saved public identity, protects legacy private fields, and fails closed offline', async ({browser}) => {
  test.setTimeout(120000);
  const env=await initializeTestEnvironment({projectId:'demo-chatloop',firestore:{host:'127.0.0.1',port:8080,rules:readFileSync('firestore.rules','utf8')}});
  const context=await browser.newContext({viewport:{width:1440,height:900}});
  const page=await context.newPage(), errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
  const base='http://127.0.0.1:4193';
  const email='workspace-fixture-'+Date.now()+'@example.invalid',password='LocalOnlyFixture8!password';
  try{
    await page.goto(base+'/register');
    await page.getByLabel('Display name').fill('Initial fictional member');
    await page.getByLabel('Email address').fill(email);
    await page.locator('input[name=password]').fill(password);
    await page.locator('input[name=confirmation]').fill(password);
    await page.getByRole('button',{name:/Create account/}).click();
    await expect(page.getByRole('heading',{name:'Messages',exact:true})).toBeVisible();
    await page.goto(base+'/app/settings');
    await page.getByRole('button',{name:'Sign out',exact:true}).click();
    await expect(page.getByRole('heading',{name:'Welcome back'})).toBeVisible();
    let uid='';
    await env.withSecurityRulesDisabled(async admin=>{
      const db=admin.firestore(),list=await getDocs(collection(db,'users'));
      uid=list.docs.find(d=>d.get('email')===email)?.id||'';
      expect(uid).not.toBe('');
      await updateDoc(doc(db,'users',uid),{name:'Legacy private name',bio:'Actual private bio',phone:'5550101',photoURL:'legacy private photo',status:'legacy private status',username:'legacy_private_unclaimed'});
      await setDoc(doc(db,'directory',uid),{name:'Actual public name',status:'Actual public status'});
      await setDoc(doc(db,'settings',uid),{notifyMessages:false,readReceipts:false,allowFriendRequests:true,showOnlineStatus:true});
    });
    await page.getByLabel('Email address').fill(email);
    await page.locator('input[name=password]').fill(password);
    await page.getByRole('button',{name:'Sign in',exact:true}).click();
    await expect(page.getByRole('heading',{name:'Messages',exact:true})).toBeVisible();
    await page.goto(base+'/app/profile');
    await expect(page.getByLabel('Display name')).toHaveValue('Actual public name');
    await expect(page.getByLabel('Bio · private')).toHaveValue('Actual private bio');
    await expect(page.getByLabel('Phone · private')).toHaveValue('5550101');
    await expect(page.getByLabel('Public status')).toHaveValue('Actual public status');
    const rail=page.getByRole('navigation',{name:'Workspace settings navigation'});
    await expect(rail.getByRole('link',{name:'Inbox',exact:true})).toContainText('ChatLoop');
    await expect(rail.getByRole('link',{name:'Messages',exact:true})).toBeVisible();
    expect(await rail.evaluate(el=>Math.round(el.getBoundingClientRect().width))).toBe(196);
    await page.getByRole('button',{name:'Collapse workspace navigation'}).click();
    expect(await rail.evaluate(el=>Math.round(el.getBoundingClientRect().width))).toBe(70);
    await page.getByRole('button',{name:'Expand workspace navigation'}).click();
    const columns=await page.evaluate(()=>({publicRight:document.querySelector('.profile-public')!.getBoundingClientRect().right,privateLeft:document.querySelector('.profile-private')!.getBoundingClientRect().left}));
    expect(columns.privateLeft).toBeGreaterThanOrEqual(columns.publicRight);

    const qr=page.getByAltText('Profile QR code');
    await expect(qr).toBeVisible();
    expect(await qr.evaluate((element:HTMLImageElement)=>element.naturalWidth)).toBeGreaterThan(0);
    await page.getByLabel('Display name').fill('New fictional public name');
    await page.getByRole('button',{name:'Save changes',exact:true}).click();
    await expect(page.getByRole('status')).toContainText('Profile saved');
    await env.withSecurityRulesDisabled(async admin=>{
      const db=admin.firestore(),own=await getDoc(doc(db,'users',uid)),pub=await getDoc(doc(db,'directory',uid));
      expect(own.get('photoURL')).toBe('legacy private photo');
      expect(own.get('status')).toBe('legacy private status');
      expect(own.get('username')).toBe('legacy_private_unclaimed');
      expect(pub.get('name')).toBe('New fictional public name');
      expect(pub.get('status')).toBe('Actual public status');
    });
    await page.getByRole('link',{name:'Settings',exact:true}).click();
    await expect(page.getByText('New fictional public name',{exact:true})).toBeVisible();
    await expect(page.getByLabel('Share read receipts')).not.toBeChecked();
    await expect(page.getByLabel('Show when I’m online and typing in a chat')).toBeChecked();
    await page.getByRole('link',{name:'Notifications',exact:true}).click();
    await expect(page.getByLabel('Show unread badge and allow notifications')).not.toBeChecked();
    await page.getByLabel('Show unread badge and allow notifications').check();
    await page.getByRole('button',{name:'Save preferences',exact:true}).click();
    await expect(page.getByRole('status')).toContainText('Preferences saved');
    await env.withSecurityRulesDisabled(async admin=>{
      const prefs=await getDoc(doc(admin.firestore(),'settings',uid));
      expect(prefs.get('notifyMessages')).toBe(true);
      expect(prefs.get('readReceipts')).toBe(false);
      expect(prefs.get('allowFriendRequests')).toBe(true);
      expect(prefs.get('showOnlineStatus')).toBe(true);
    });
    await page.getByRole('link',{name:'Profile',exact:true}).click();
    await expect(page.getByLabel('Display name')).toHaveValue('New fictional public name');
    await page.setViewportSize({width:390,height:844});
    await expect(page.getByRole('button',{name:'Workspace menu'})).toBeVisible();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(390);
    await page.getByRole('button',{name:'Workspace menu'}).click();
    await page.getByRole('link',{name:'Settings',exact:true}).click();
    await expect(page.getByText('New fictional public name',{exact:true})).toBeVisible();
    await context.setOffline(true);
    await page.getByRole('button',{name:'Workspace menu'}).click();
    await page.getByRole('link',{name:'Profile',exact:true}).click();
    await expect(page.getByRole('heading',{name:'Account information unavailable'})).toBeVisible({timeout:20000});
    await expect(page.getByRole('button',{name:'Save changes',exact:true})).toHaveCount(0);
    await context.setOffline(false);
    await page.getByRole('button',{name:'Retry account information'}).click();
    await expect(page.getByLabel('Display name')).toHaveValue('New fictional public name',{timeout:20000});
    expect(errors).toEqual([]);
  }finally{await context.close();await env.cleanup();}
});

test('Existing legacy accounts initialize only their own minimal directory and preserve records', async ({browser})=>{
  test.setTimeout(120000);
  const {owner,peer}=await createReviewAccounts();
  const env=await initializeTestEnvironment({projectId:'demo-chatloop',firestore:{host:'127.0.0.1',port:8080,rules:readFileSync('firestore.rules','utf8')}});
  const initial={uid:owner.uid,name:'Legacy display name',email:owner.email,phone:'5550102',bio:'private legacy bio',blocked:[peer.uid],photoURL:'private legacy avatar',status:'private legacy status',username:'unclaimed_private_handle'};
  const second={uid:peer.uid,name:peer.email,email:peer.email,phone:'+15550103',blocked:[],bio:'private peer bio'};
  await env.withSecurityRulesDisabled(async admin=>{
    const db=admin.firestore();
    await setDoc(doc(db,'users',owner.uid),initial);
    await setDoc(doc(db,'users',peer.uid),second);
    expect((await getDoc(doc(db,'directory',owner.uid))).exists()).toBe(false);
    expect((await getDoc(doc(db,'directory',peer.uid))).exists()).toBe(false);
  });
  const context=await browser.newContext({viewport:{width:1440,height:900}});
  await context.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
  const page=await context.newPage(), base='http://127.0.0.1:4193';
  const login=async(account:typeof owner)=>{
    await page.goto(base+'/login');
    await expect(page.locator('.auth-brand')).toHaveText('ChatLoop');
    await page.getByLabel('Email address').fill(account.email);
    await page.locator('input[name=password]').fill(account.password);
    await page.getByRole('button',{name:'Sign in',exact:true}).click();
    await expect(page.getByRole('heading',{name:'Messages',exact:true})).toBeVisible();
  };
  const logout=async()=>{
    await page.goto(base+'/app/settings');
    await page.getByRole('button',{name:'Sign out',exact:true}).click();
    await expect(page.getByRole('heading',{name:'Welcome back'})).toBeVisible();
  };
  try{
    await login(owner);
    await env.withSecurityRulesDisabled(async admin=>{
      const db=admin.firestore();
      expect((await getDoc(doc(db,'users',owner.uid))).data()).toEqual(initial);
      expect((await getDoc(doc(db,'directory',owner.uid))).data()).toEqual({name:'Legacy display name'});
      expect((await getDoc(doc(db,'directory',peer.uid))).exists()).toBe(false);
      await updateDoc(doc(db,'directory',owner.uid),{name:'Chosen public name',status:'Public status'});
    });
    const peerDb=env.authenticatedContext(peer.uid).firestore();
    await assertFails(getDoc(doc(peerDb,'users',owner.uid)));
    await assertFails(updateDoc(doc(peerDb,'directory',owner.uid),{name:'Forged name'}));
    expect((await getDoc(doc(peerDb,'directory',owner.uid))).data()).toEqual({name:'Chosen public name',status:'Public status'});
    await logout();await login(owner);
    await page.goto(base+'/app/profile');
    await expect(page.getByLabel('Display name')).toHaveValue('Chosen public name');
    await env.withSecurityRulesDisabled(async admin=>{
      const db=admin.firestore();
      expect((await getDoc(doc(db,'users',owner.uid))).data()).toEqual(initial);
      expect((await getDoc(doc(db,'directory',owner.uid))).data()).toEqual({name:'Chosen public name',status:'Public status'});
    });
    await logout();await login(peer);
    await env.withSecurityRulesDisabled(async admin=>{
      const db=admin.firestore(),directory=(await getDoc(doc(db,'directory',peer.uid))).data()!;
      expect((await getDoc(doc(db,'users',peer.uid))).data()).toEqual(second);
      expect(Object.keys(directory)).toEqual(['name']);
      expect(directory['name']).not.toContain('@');
      expect(directory['name']).not.toContain(second.phone);
    });
    await page.goto(base+'/app/about');
    await expect(page.getByRole('heading',{name:'ChatLoop',exact:true})).toBeVisible();
    await page.goto(base+'/app/faq');
    await expect(page.getByRole('heading',{name:'ChatLoop',exact:true})).toBeVisible();
  }finally{await context.close();await env.cleanup();}
});
