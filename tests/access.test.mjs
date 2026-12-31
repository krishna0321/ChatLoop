import { test, before, after } from "node:test";
import { readFileSync } from "node:fs";
import {
  initializeTestEnvironment,
  assertFails as deny,
  assertSucceeds as ok,
} from "@firebase/rules-unit-testing";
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
  increment,
  Timestamp,
} from "firebase/firestore";
let env, a, b, c, guest;
const dm = "chats/a_b",
  group = "rooms/team",
  channel = "rooms/news";
const ref = (db, path) => doc(db, path);
function send(db, path, author, text, id = "msg", extra = {}) {
  const batch = writeBatch(db);
  batch.set(ref(db, path + "/messages/" + id), {
    senderId: author,
    text,
    type: "text",
    createdAt: now(),
    ...extra,
  });
  const [kind, tid] = path.split("/");
  batch.set(ref(db, "sendWindows/" + author), {
    kind,
    tid,
    mid: id,
    at: now(),
  });
  batch.update(ref(db, path), {
    sequence: increment(1),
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
    projectId: "demo-chatloop",
    ...(process.env.FIREBASE_STORAGE_EMULATOR_HOST
      ? {
          storage: {
            host: "127.0.0.1",
            port: 9199,
            rules: readFileSync("storage.rules", "utf8"),
          },
        }
      : {}),
    firestore: {
      host: "127.0.0.1",
      port: 8080,
      rules: readFileSync("firestore.rules", "utf8"),
    },
  });
  await env.clearFirestore();
  [a, b, c] = ["a", "b", "c"].map((uid) =>
    env.authenticatedContext(uid).firestore(),
  );
  guest = env.unauthenticatedContext().firestore();
  const base = {
    lastMessage: "",
    lastSenderId: "",
    lastMessageAt: now(),
    updatedAt: now(),
    createdAt: now(),
  };
  await setDoc(ref(a, dm), { ...base, users: ["a", "b"] });
  for (const [path, type] of [
    [group, "group"],
    [channel, "channel"],
  ]) {
    await setDoc(ref(a, path), {
      ...base,
      type,
      name: "Team",
      description: "",
      members: ["a", "b"],
      admins: ["a"],
      ownerId: "a",
    });
  }
});
after(() => env?.cleanup());
test("Private account, contact and setting documents stay with their owner", async () => {
  for (const path of [
    "users/a",
    "users/a/contacts/b",
    "settings/a",
    "users/a/preferences/dm",
  ]) {
    await ok(setDoc(ref(a, path), { uid: "a" }));
    await deny(getDoc(ref(b, path)));
    await deny(setDoc(ref(b, path), { uid: "b" }));
  }
  await deny(getDocs(collection(a, "users")));
  await deny(getDoc(ref(guest, "users/a")));
});
test("Directory allows member display names only", async () => {
  await ok(setDoc(ref(a, "directory/a"), { name: "Anya" }));
  await ok(getDoc(ref(b, "directory/a")));
  await deny(getDoc(ref(guest, "directory/a")));
  await deny(setDoc(ref(b, "directory/a"), { name: "Imposter" }));
  await deny(updateDoc(ref(a, "directory/a"), { phone: "private" }));
  await deny(getDoc(ref(a, "phone_index/123")));
});
test("Conversation queries require membership", async () => {
  for (const [kind, field] of [
    ["chats", "users"],
    ["rooms", "members"],
  ]) {
    await ok(
      getDocs(query(collection(a, kind), where(field, "array-contains", "a"))),
    );
    await deny(getDocs(collection(b, kind)));
    await deny(
      getDocs(query(collection(c, kind), where(field, "array-contains", "b"))),
    );
  }
  await ok(getDoc(ref(a, "chats/a_c")));
  await deny(getDoc(ref(c, dm)));
  await deny(getDoc(ref(guest, dm)));
  await deny(updateDoc(ref(b, dm), { users: ["b", "c"] }));
});
test("Message sender, timestamp, content and preview travel together", async () => {
  await new Promise((r) => setTimeout(r, 520));
  await ok(send(a, dm, "a", "Hello"));
  await ok(getDoc(ref(b, dm + "/messages/msg")));
  await deny(getDoc(ref(c, dm + "/messages/msg")));
  await deny(getDocs(collection(guest, dm + "/messages")));
  await deny(send(b, dm, "a", "Spoof", "spoof"));
  await deny(send(c, dm, "c", "Outside", "out"));
  await deny(send(b, dm, "b", "   ", "blank"));
  await deny(send(b, dm, "b", "x".repeat(4001), "long"));
  await deny(
    send(b, dm, "b", "Link", "weird", { fileUrl: "https://example.org" }),
  );
  await deny(updateDoc(ref(b, dm), { lastMessage: "Fake", lastSenderId: "a" }));
  await ok(
    send(b, dm, "b", "Photo", "photo", {
      type: "image",
      fileId: "photo",
      mimeType: "image/png",
      fileSize: 1024,
      fileName: "sample.png",
    }),
  );
});
test("Legacy conversation documents remain readable and support new messages without a migration", async () => {
  const path = "chats/legacy_room";
  const oldAt = Timestamp.fromMillis(1600000000000);
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(ref(db, path), {
      users: ["a", "b"],
      createdAt: oldAt,
      updatedAt: oldAt,
      lastMessageAt: oldAt,
      lastMessage: "Historical",
      lastSenderId: "a",
      unread: { b: 1 },
    });
    await setDoc(ref(db, path + "/messages/history"), {
      senderId: "a",
      text: "Historical",
      createdAt: oldAt,
    });
  });
  await ok(getDoc(ref(b, path + "/messages/history")));
  await deny(getDoc(ref(c, path + "/messages/history")));
  await new Promise((r) => setTimeout(r, 520));
  await ok(send(b, path, "b", "New message", "new"));
  await ok(getDoc(ref(a, path + "/messages/new")));
  await ok(getDoc(ref(a, path + "/messages/history")));
});
test("Only author may edit. Deleted messages cannot be restored or forged", async () => {
  await new Promise((r) => setTimeout(r, 520));
  await ok(send(a, group, "a", "Hello"));
  const path = group + "/messages/msg";
  await deny(updateDoc(ref(b, path), { text: "Fake", editedAt: now() }));
  await ok(updateDoc(ref(a, path), { text: "Correction", editedAt: now() }));
  await deny(updateDoc(ref(a, path), { senderId: "b", editedAt: now() }));
  await ok(
    updateDoc(ref(a, path), {
      text: "Message deleted",
      editedAt: deleteField(),
      deletedAt: now(),
      isDeleted: true,
    }),
  );
  await deny(updateDoc(ref(a, path), { text: "Restore", editedAt: now() }));
  await deny(deleteDoc(ref(a, path)));
});
test("Blocks prevent both directions of new direct messages", async () => {
  await setDoc(ref(b, "users/b"), { blocked: ["a"] });
  await deny(send(a, dm, "a", "Spam", "bad"));
  await deny(send(b, dm, "b", "Reply", "bad"));
  await updateDoc(ref(b, "users/b"), { blocked: [] });
  await new Promise((r) => setTimeout(r, 520));
  await ok(send(b, dm, "b", "Allowed", "reply"));
});
test("Members cannot promote themselves or publish in an announcement channel", async () => {
  await deny(send(b, channel, "b", "News"));
  await new Promise((r) => setTimeout(r, 520));
  await ok(send(a, channel, "a", "News"));
  await deny(updateDoc(ref(b, channel), { admins: ["b"] }));
  await deny(
    updateDoc(ref(b, group), { members: ["a", "b", "c"], updatedAt: now() }),
  );
  await ok(
    updateDoc(ref(a, group), { members: ["a", "b", "c"], updatedAt: now() }),
  );
  await new Promise((r) => setTimeout(r, 520));
  await ok(send(c, group, "c", "Joined", "joined"));
  await ok(
    updateDoc(ref(c, group), {
      members: ["a", "b"],
      admins: ["a"],
      updatedAt: now(),
    }),
  );
  await deny(getDoc(ref(c, group + "/messages/joined")));
});
test("Room closure cannot be undone to read old messages", async () => {
  await deny(deleteDoc(ref(a, group)));
  await deny(updateDoc(ref(b, group), { members: [], updatedAt: now() }));
  await ok(updateDoc(ref(a, group), { members: [], updatedAt: now() }));
  await deny(getDoc(ref(a, group + "/messages/msg")));
  await deny(updateDoc(ref(a, group), { members: ["a"], updatedAt: now() }));
});
test("Only recipients can accept requests and privacy settings are honored", async () => {
  await setDoc(ref(b, "directory/b"), { name: "Bea" });
  const request = ref(a, "friendRequests/a_b");
  const data = { from: "a", to: "b", at: now(), state: "pending" };
  await setDoc(ref(b, "settings/b"), { allowFriendRequests: false });
  await deny(setDoc(request, data));
  await setDoc(ref(b, "settings/b"), { allowFriendRequests: true });
  await ok(setDoc(request, data));
  await deny(getDoc(ref(c, "friendRequests/a_b")));
  await deny(updateDoc(request, { state: "accepted" }));
  await ok(updateDoc(ref(b, "friendRequests/a_b"), { state: "accepted" }));
  await deny(updateDoc(ref(b, "friendRequests/a_b"), { from: "c" }));
});
test("Reactions belong to the sender and pins require conversation access", async () => {
  const path = dm + "/messages/msg";
  await ok(updateDoc(ref(b, path), { "reactions.b": "👍" }));
  await deny(updateDoc(ref(a, path), { "reactions.b": "😂" }));
  await deny(updateDoc(ref(a, path), { "reactions.a": "invalid" }));
  await deny(updateDoc(ref(c, dm), { pinId: "msg" }));
  await deny(updateDoc(ref(b, channel), { pinId: "msg" }));
  await ok(updateDoc(ref(a, dm), { pinId: "msg" }));
  await deny(updateDoc(ref(a, dm), { pinId: "missing" }));
});
test("Signals, bookmarks and reports enforce ownership and membership", async () => {
  const signal = { typing: true, online: true, read: 1, at: now() };
  await ok(setDoc(ref(a, dm + "/signals/a"), signal));
  await deny(setDoc(ref(b, dm + "/signals/a"), signal));
  await deny(getDoc(ref(c, dm + "/signals/a")));
  await deny(setDoc(ref(b, dm + "/signals/b"), { ...signal, read: 9999 }));
  const bookmark = { thread: "a_b", kind: "chats", message: "msg", at: now() };
  await ok(setDoc(ref(a, "users/a/saved/first"), bookmark));
  await deny(getDoc(ref(b, "users/a/saved/first")));
  await ok(
    setDoc(ref(b, "reports/b_chats_a_b_msg"), {
      ...bookmark,
      author: "b",
      reason: "Spam",
    }),
  );
  await deny(getDoc(ref(a, "reports/b_chats_a_b_msg")));
  await deny(
    setDoc(ref(c, "reports/c_chats_a_b_msg"), {
      ...bookmark,
      author: "c",
      reason: "Spam",
    }),
  );
});

if (process.env.FIREBASE_STORAGE_EMULATOR_HOST)
  test("Storage checks membership, sender, allowed content types and channel publishing", async () => {
    const store = (uid) =>
      env.authenticatedContext(uid).storage("gs://demo-chatloop.appspot.com");
    const path = "attachments/chats/a_b/a/file1";
    const bytes = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
    const upload = (who, name, mime = "image/png") =>
      store(who).ref(name).put(bytes, { contentType: mime });
    await ok(upload("a", path));
    await ok(store("b").ref(path).getMetadata());
    await deny(store("c").ref(path).getMetadata());
    await deny(upload("a", path + "2", "text/html"));
    await deny(upload("b", path + "3"));
    await deny(upload("b", "attachments/rooms/news/b/post"));
    await deny(store("b").ref(path).delete());
    await ok(store("a").ref(path).delete());
  });

test("LoopSpace enforces ownership, allowed fields and link validation", async () => {
  const data={kind:"note",title:"Private note",body:"Owner only",done:false,updatedAt:now()};
  const path="users/a/space/note1";
  await ok(setDoc(ref(a,path),data));
  await ok(getDoc(ref(a,path)));
  await deny(getDoc(ref(b,path)));
  await deny(getDoc(ref(guest,path)));
  await deny(setDoc(ref(b,path),data));
  await deny(setDoc(ref(a,path),{...data,kind:"link",body:"javascript:alert(1)"}));
  await deny(setDoc(ref(a,path),{...data,unexpected:true}));
  await ok(setDoc(ref(a,path),{...data,kind:"link",body:"https://example.com/"}));
  await ok(deleteDoc(ref(a,path)));
});
test("Drafts are private, membership-bound and size-limited", async () => {
  const path="users/a/drafts/chats_a_b";
  const data={kind:"chats",thread:"a_b",text:"Private draft",updatedAt:now()};
  await ok(setDoc(ref(a,path),data));
  await ok(getDoc(ref(a,path)));
  await deny(getDoc(ref(b,path)));
  await deny(setDoc(ref(c,"users/c/drafts/chats_a_b"),data));
  await deny(setDoc(ref(a,path),{...data,text:"a".repeat(4001)}));
  await deny(setDoc(ref(a,"users/a/drafts/bad"),data));
  await ok(deleteDoc(ref(a,path)));
});
test("A unique handle requires atomic immutable ownership and public directory",async()=>{
  const h="chatloop_a";
  const reserve=(db,uid,handle)=>{const batch=writeBatch(db);batch.set(ref(db,"handles/"+handle),{uid});batch.set(ref(db,"handleOwners/"+uid),{handle});batch.set(ref(db,"directory/"+uid),{name:"Member "+uid,username:handle,status:"Available"},{merge:true});return batch.commit();};
  await deny(setDoc(ref(a,"handles/"+h),{uid:"a"}));
  await ok(reserve(a,"a",h));
  await deny(reserve(b,"b",h));
  await deny(reserve(a,"a","another_handle"));
  await deny(updateDoc(ref(a,"directory/a"),{username:"another_handle"}));
  await deny(deleteDoc(ref(a,"handles/"+h)));
  await deny(getDoc(ref(b,"handleOwners/a")));
  await ok(getDoc(ref(b,"handles/"+h)));
  await deny(getDocs(collection(b,"handles")));
  await ok(updateDoc(ref(a,"directory/a"),{name:"Updated name"}));
});
