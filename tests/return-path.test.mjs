import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaultReturnUrl, safeReturnUrl, safeActionContinue } from '../src/app/core/guards/return-path.ts';

test('Authentication return paths preserve existing local workspace destinations', () => {
  const allowed = [
    '/app', '/app/chats', '/app/chats?feature=find',
    '/app/chats?room=room_1&kind=rooms', '/app/chats?room=room_1&kind=chats',
    '/app/chats?uid=peer_1&saved=1', '/app/chats?uid=a%20b',
    '/app/settings?section=appearance', '/app/settings?section=privacy#preferences',
    '/u/FirebaseUid123', '/app/user/ABC_123', '/app/chat/a-b',
    '/app/group/myroom', '/app/group/create', '/app/group/room_1/info',
    '/app/group/room_1/add-members', '/app/space', '/app/profile',
    '/app/studio', '/app/contact', '/app/users', '/app/create-room',
    '/app/new-group', '/app/about', '/app/faq',
  ];
  for (const value of allowed) assert.equal(safeReturnUrl(value), value, value);
  assert.equal(defaultReturnUrl, '/app/chats');
});

test('Authentication return paths reject external, encoded, malformed and looping destinations', () => {
  const rejected = [
    null, undefined, '', '/', '/login', '/register', '/forgot-password', '/action',
    '/demo', '/preview-unavailable', 'https://evil.example/app/chats',
    '//evil.example/app/chats', '/\\evil.example/app/chats', '/%2f%2fevil.example',
    '/app/../login', '/app/chats;returnTo=evil', '/app/chats(aux:login)',
    '/app/%63hats', '/app/group/room/../../login', '/app/group/room/other',
    '/app/chats\n', '/app/chats?x=hello world', '/app/chats/', '/app/chats//',
    '/app/group/' + 'x'.repeat(129), '/app/chats?x=' + 'a'.repeat(2050),
    '/app/chats?x=%', '/app/chats?x=%FF', '/app/settings?section=%0d%0a',
    '/app/profile#%ZZ',
  ];
  for (const value of rejected) assert.equal(safeReturnUrl(value), null, String(value));
});

test('Email action continuation accepts only literal same-origin allowlisted paths',()=>{
  const origin='https://chat-loop.netlify.app';
  assert.equal(safeActionContinue(origin+'/app/settings?section=notifications',origin),'/app/settings?section=notifications');
  for(const value of [null,'/app/chats','https://untrusted.example/app/chats',origin+'.evil.example/app/chats',
    'https://user@chat-loop.netlify.app/app/chats',origin+'//untrusted.example/app/chats',origin+'/app/../app/chats',
    origin+'/app/%63hats',origin+'/login',origin+'/auth/action',origin+'/app/chats?x=%0d%0a'])assert.equal(safeActionContinue(value,origin),null,String(value));
});
