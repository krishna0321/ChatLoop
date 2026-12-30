import { test, before, after } from 'node:test';
import { readFileSync } from 'node:fs';
import {
  initializeTestEnvironment,
  assertFails as deny,
  assertSucceeds as ok,
} from '@firebase/rules-unit-testing';
import {
  doc,
  collection,
  query,
  where,
  getDocs,
  getDoc,
  setDoc,
  updateDoc,
  deleteField,
  deleteDoc,
  serverTimestamp as now,
  writeBatch,
} from 'firebase/firestore';
let env, a, b, c, guest;
const dm = 'chats/a_b',
  group = 'rooms/team',
  channel = 'rooms/news';
const ref = (db, path) => doc(db, path);
function send(db, path, author, text, id = 'msg', extra = {}) {
  const batch = writeBatch(db);
  batch.set(ref(db, path + '/messages/' + id), {
    senderId: author,
    text,
    type: 'text',
    createdAt: now(),
    ...extra,
  });
  batch.update(ref(db, path), {
    lastId: id,
    lastMessage: text,
    lastSenderId: author,
    updatedAt: now(),
    lastMessageAt: now(),
  });
  return batch.commit();
}
before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-chatloop',
    firestore: { host: '127.0.0.1', port: 8080, rules: readFileSync('firestore.rules', 'utf8') },
  });
  await env.clearFirestore();
  [a, b, c] = ['a', 'b', 'c'].map((uid) => env.authenticatedContext(uid).firestore());
  guest = env.unauthenticatedContext().firestore();
  const base = {
    lastMessage: '',
    lastSenderId: '',
    lastMessageAt: now(),
    updatedAt: now(),
    createdAt: now(),
  };
  await setDoc(ref(a, dm), { ...base, users: ['a', 'b'] });
  for (const [path, type] of [
    [group, 'group'],
    [channel, 'channel'],
  ]) {
    await setDoc(ref(a, path), {
      ...base,
      type,
      name: 'Team',
      description: '',
      members: ['a', 'b'],
      admins: ['a'],
      ownerId: 'a',
    });
  }
});
after(() => env?.cleanup());
test('Private account, contact and setting documents stay with their owner', async () => {
  for (const path of ['users/a', 'users/a/contacts/b', 'settings/a', 'users/a/preferences/dm']) {
    await ok(setDoc(ref(a, path), { uid: 'a' }));
    await deny(getDoc(ref(b, path)));
    await deny(setDoc(ref(b, path), { uid: 'b' }));
  }
  await deny(getDocs(collection(a, 'users')));
  await deny(getDoc(ref(guest, 'users/a')));
});
test('Directory allows member display names only', async () => {
  await ok(setDoc(ref(a, 'directory/a'), { name: 'Anya' }));
  await ok(getDoc(ref(b, 'directory/a')));
  await deny(getDoc(ref(guest, 'directory/a')));
  await deny(setDoc(ref(b, 'directory/a'), { name: 'Imposter' }));
  await deny(updateDoc(ref(a, 'directory/a'), { phone: 'private' }));
  await deny(getDoc(ref(a, 'phone_index/123')));
});
test('Conversation queries require membership', async () => {
  for (const [kind, field] of [
    ['chats', 'users'],
    ['rooms', 'members'],
  ]) {
    await ok(getDocs(query(collection(a, kind), where(field, 'array-contains', 'a'))));
    await deny(getDocs(collection(b, kind)));
    await deny(getDocs(query(collection(c, kind), where(field, 'array-contains', 'b'))));
  }
  await ok(getDoc(ref(a, 'chats/a_c')));
  await deny(getDoc(ref(c, dm)));
  await deny(getDoc(ref(guest, dm)));
  await deny(updateDoc(ref(b, dm), { users: ['b', 'c'] }));
});
test('Message sender, timestamp, content and preview travel together', async () => {
  await ok(send(a, dm, 'a', 'Hello'));
  await ok(getDoc(ref(b, dm + '/messages/msg')));
  await deny(getDoc(ref(c, dm + '/messages/msg')));
  await deny(getDocs(collection(guest, dm + '/messages')));
  await deny(send(b, dm, 'a', 'Spoof', 'spoof'));
  await deny(send(c, dm, 'c', 'Outside', 'out'));
  await deny(send(b, dm, 'b', '   ', 'blank'));
  await deny(send(b, dm, 'b', 'x'.repeat(4001), 'long'));
  await deny(send(b, dm, 'b', 'Link', 'weird', { fileUrl: 'https://example.org' }));
  await deny(updateDoc(ref(b, dm), { lastMessage: 'Fake', lastSenderId: 'a' }));
  await ok(
    send(b, dm, 'b', 'Photo', 'photo', {
      type: 'image',
      fileId: 'file',
      mimeType: 'image/png',
      fileSize: 1024,
      fileName: 'sample.png',
    }),
  );
});
test('Only author may edit. Deleted messages cannot be restored or forged', async () => {
  await ok(send(a, group, 'a', 'Hello'));
  const path = group + '/messages/msg';
  await deny(updateDoc(ref(b, path), { text: 'Fake', editedAt: now() }));
  await ok(updateDoc(ref(a, path), { text: 'Correction', editedAt: now() }));
  await deny(updateDoc(ref(a, path), { senderId: 'b', editedAt: now() }));
  await ok(
    updateDoc(ref(a, path), {
      text: 'Message deleted',
      editedAt: deleteField(),
      deletedAt: now(),
      isDeleted: true,
    }),
  );
  await deny(updateDoc(ref(a, path), { text: 'Restore', editedAt: now() }));
  await deny(deleteDoc(ref(a, path)));
});
test('Blocks prevent both directions of new direct messages', async () => {
  await setDoc(ref(b, 'users/b'), { blocked: ['a'] });
  await deny(send(a, dm, 'a', 'Spam', 'bad'));
  await deny(send(b, dm, 'b', 'Reply', 'bad'));
  await updateDoc(ref(b, 'users/b'), { blocked: [] });
  await ok(send(b, dm, 'b', 'Allowed', 'reply'));
});
test('Members cannot promote themselves or publish in an announcement channel', async () => {
  await deny(send(b, channel, 'b', 'News'));
  await ok(send(a, channel, 'a', 'News'));
  await deny(updateDoc(ref(b, channel), { admins: ['b'] }));
  await deny(updateDoc(ref(b, group), { members: ['a', 'b', 'c'], updatedAt: now() }));
  await ok(updateDoc(ref(a, group), { members: ['a', 'b', 'c'], updatedAt: now() }));
  await ok(send(c, group, 'c', 'Joined', 'joined'));
  await ok(updateDoc(ref(c, group), { members: ['a', 'b'], admins: ['a'], updatedAt: now() }));
  await deny(getDoc(ref(c, group + '/messages/joined')));
});
test('Room closure cannot be undone to read old messages', async () => {
  await deny(deleteDoc(ref(a, group)));
  await deny(updateDoc(ref(b, group), { members: [], updatedAt: now() }));
  await ok(updateDoc(ref(a, group), { members: [], updatedAt: now() }));
  await deny(getDoc(ref(a, group + '/messages/msg')));
  await deny(updateDoc(ref(a, group), { members: ['a'], updatedAt: now() }));
});
