import { initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { getMessaging } from 'firebase-admin/messaging';
import { onDocumentCreated } from 'firebase-functions/v2/firestore';
initializeApp();
const db = getFirestore();
function notify(kind) {
  return onDocumentCreated(
    { document: kind + '/{thread}/messages/{message}', maxInstances: 3, retry: false },
    async (event) => {
      const { thread, message } = event.params;
      const parent = db.doc(kind + '/' + thread);
      const [current, post] = await db.getAll(parent, parent.collection('messages').doc(message));
      if (!current.exists || !post.exists || post.get('isDeleted')) return;
      const sender = post.get('senderId'),
        members = current.get(kind === 'chats' ? 'users' : 'members');
      if (!Array.isArray(members) || !members.includes(sender) || members.length > 100) return;
      const targets = members.filter(
        (uid) => typeof uid === 'string' && /^[a-zA-Z0-9_-]{1,128}$/.test(uid) && uid !== sender,
      );
      if (!targets.length) return;
      const entries = await db.getAll(
        ...targets.map((uid) => db.doc('users/' + uid + '/devices/browser')),
      );
      const tokens = [];
      for (const device of entries) {
        if (!device.exists) continue;
        const uid = device.ref.parent.parent.id;
        const [settings, pref, profile] = await db.getAll(
          db.doc('settings/' + uid),
          db.doc('users/' + uid + '/preferences/' + kind + '_' + thread),
          db.doc('users/' + uid),
        );
        if (
          settings.get('notifyMessages') === false ||
          pref.get('mute') ||
          pref.get('archive') ||
          profile.get('blocked')?.includes(sender)
        )
          continue;
        tokens.push(device.get('token'));
      }
      if (tokens.length)
        await getMessaging().sendEachForMulticast({
          tokens: [...new Set(tokens)],
          data: { event: 'message' },
          webpush: { headers: { TTL: '180' } },
        });
    },
  );
}
export const chatAlert = notify('chats');
export const roomAlert = notify('rooms');
