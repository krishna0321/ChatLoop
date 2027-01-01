export const minimumPasswordLength=12;
export function passwordStrength(value:string):number{
  if(value.length<minimumPasswordLength)return 0;
  return 1+Number(/[A-Z]/.test(value)&&/[a-z]/.test(value))+Number(/[0-9]/.test(value))+Number(/[^a-zA-Z0-9]/.test(value));
}
export function passwordStrengthLabel(value:string):string{
  return ['Too short','Fair','Good','Strong','Very strong'][passwordStrength(value)];
}
// Deliberately do not trim passwords or impose unsupported complexity rules.
export function validNewPassword(password:string,confirmation:string):boolean {
  return password.length>=minimumPasswordLength&&password===confirmation;
}
