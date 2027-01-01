// Run only within the local demo emulator shell. Generates new fictional accounts.
import {createReviewAccounts,seedReviewWorkspace} from './review-fixture.mjs';
const fixture=await createReviewAccounts();await seedReviewWorkspace(fixture);
console.log('LOCAL SYNTHETIC REVIEW ONLY: http://127.0.0.1:4193/login');
console.log('Generated temporary emulator email: '+fixture.owner.email);
console.log('Generated temporary emulator password: '+fixture.owner.password);
