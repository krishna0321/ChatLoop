// Synthetic local review fixture. Never call this against a real Firebase project.
import { randomBytes } from 'node:crypto';
import { initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { doc, setDoc, Timestamp } from 'firebase/firestore';
const PROJECT='demo-chatloop';
function requiredLocal(name,port){
  if(process.env[name]!=='127.0.0.1:'+port && process.env[name]!=='localhost:'+port)
    throw Error(name+' must point to the local demo emulator on port '+port);
}
export async function createReviewAccounts(){
  requiredLocal('FIREBASE_AUTH_EMULATOR_HOST',9099);
  requiredLocal('FIRESTORE_EMULATOR_HOST',8080);
  const password='LocalReview-'+randomBytes(12).toString('hex')+'!';
  const tag=randomBytes(5).toString('hex');
  async function account(name,i){
    const email='review-'+tag+'-'+i+'@example.invalid';
    const res=await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-key',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({email,password,displayName:name,returnSecureToken:true})});
    if(!res.ok)throw Error('Could not create fictional emulator account');
    const data=await res.json();return {uid:data.localId,email,password,name};
  }
  return {owner:await account('Review Avery',1),peer:await account('Review Morgan',2),tag};
}
export async function seedReviewWorkspace(fixture){
  requiredLocal('FIRESTORE_EMULATOR_HOST',8080);
  const {owner,peer,tag}=fixture,me=owner.uid,other=peer.uid;
  const ids=[me,other].sort(),directId=ids.join('_'),legacyId='history-'+tag,groupId='group-'+tag,hiddenId='archive-'+tag;
  const env=await initializeTestEnvironment({projectId:PROJECT,firestore:{host:'127.0.0.1',port:8080}});
  try{
    await env.withSecurityRulesDisabled(async ctx=>{
      const db=ctx.firestore(),put=(path,data)=>setDoc(doc(db,path),data);
      const at=Timestamp.fromMillis(Date.now()-600000),later=Timestamp.fromMillis(Date.now()-300000);
      for(const a of [owner,peer]){
        await put('users/'+a.uid,{uid:a.uid,name:a.name,email:a.email,bio:'Fictional local review profile',blocked:[],createdAt:at});
        await put('directory/'+a.uid,{name:a.name,status:'Review only'});
      }
      const base={createdAt:at,updatedAt:later,lastMessageAt:later,lastSenderId:other};
      await put('chats/'+directId,{...base,users:ids,lastMessage:'Current member-scoped chat',unread:{[me]:2},lastId:'current'});
      await put('chats/'+directId+'/messages/current',{senderId:other,text:'Current member-scoped chat',createdAt:later,type:'text'});
      await put('rooms/'+legacyId,{...base,type:'dm',name:'',members:ids,ownerId:me,admins:[me],lastMessage:'Historical room message',unread:{[me]:1}});
      await put('rooms/'+legacyId+'/messages/history',{senderId:other,text:'Historical room message',createdAt:later,type:'text'});
      await put('rooms/'+groupId,{...base,type:'group',name:'Review design team',description:'Fictional local group',members:ids,ownerId:me,admins:[me],lastMessage:'Pinned group',unread:{[me]:0}});
      await put('rooms/'+groupId+'/messages/pinned',{senderId:other,text:'Pinned group',createdAt:later,type:'text'});
      await put('users/'+me+'/preferences/rooms_'+groupId,{pin:true});
      await put('rooms/'+hiddenId,{...base,type:'group',name:'Archived review group',description:'Fictional hidden legacy group',members:ids,ownerId:me,admins:[me],lastMessage:'Archive',hidden:{[me]:true}});
      await put('rooms/'+hiddenId+'/messages/archive',{senderId:other,text:'Archive',createdAt:later,type:'text'});
    });
  }finally{await env.cleanup();}
  return {directId,legacyId,groupId,hiddenId};
}
// Test-only reset, guarded to an explicitly local demo emulator.
export async function clearReviewFirestoreForTest(){
  requiredLocal('FIRESTORE_EMULATOR_HOST',8080);
  const env=await initializeTestEnvironment({projectId:PROJECT,firestore:{host:'127.0.0.1',port:8080}});
  try{await env.clearFirestore();}finally{await env.cleanup();}
}
