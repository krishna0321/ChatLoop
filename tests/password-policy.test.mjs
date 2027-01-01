import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validNewPassword,passwordStrength,passwordStrengthLabel } from '../src/app/core/services/password-policy.ts';
test('Password policy requires long matching input without silently trimming it',()=>{
  assert.equal(validNewPassword('short','short'),false);
  assert.equal(validNewPassword('Local-Fictional-Only9!','Mismatch-Local-Only9!'),false);
  assert.equal(validNewPassword('Local-Fictional-Only9!','Local-Fictional-Only9!'),true);
  assert.equal(validNewPassword('  TwelveCharacters','TwelveCharacters'),false);
  assert.equal(passwordStrength('short'),0);
  assert.equal(passwordStrengthLabel('Local-Fictional-Only9!'),'Very strong');
});
