import { defaultReturnUrl, safeReturnUrl,safeActionContinue } from './return-path';

export const emailActionOperations = {
  resetPassword: 'PASSWORD_RESET',
  verifyEmail: 'VERIFY_EMAIL',
  verifyAndChangeEmail: 'VERIFY_AND_CHANGE_EMAIL',
  recoverEmail: 'RECOVER_EMAIL',
} as const;
export type EmailActionMode = keyof typeof emailActionOperations;
export type EmailActionLink = {mode:EmailActionMode;code:string;returnTo:string};
interface Values {getAll(key:string):string[];get(key:string):string|null}

export function parseEmailAction(params:Values,origin:string,configuredApiKey:string,emulator=false):EmailActionLink|null{
  for(const key of ['mode','oobCode','apiKey','continueUrl','returnTo'])
    if(params.getAll(key).length>1)return null;
  const mode=params.get('mode'),code=params.get('oobCode'),key=params.get('apiKey');
  if(!mode||!Object.hasOwn(emailActionOperations,mode)||!code||!/^[-_A-Za-z0-9]{8,2048}$/.test(code))return null;
  // Never initialize Auth with untrusted URL credentials. Emulator's built-in
  // link generator uses fake-api-key; permit only that known local fixture.
  if(key!==null&&key!==configuredApiKey&&!(emulator&&key==='fake-api-key'))return null;
  return {mode:mode as EmailActionMode,code,returnTo:safeActionContinue(params.get('continueUrl'),origin)||safeReturnUrl(params.get('returnTo'))||defaultReturnUrl};
}
