# Rollback and data preservation

Baseline: 1f75c3c68e6a52acf979d61a4bd46d3953d25d7b (ChatLoop 3.0). The source work did not alter production, users, messages, GitHub, Firebase or Netlify.

Before integration:
1. Save the exact currently deployed Netlify deploy ID and repository HEAD; verify the baseline if newer changes exist. Retain the prior build and rules/index snapshot.
2. Keep a private, access-controlled data backup of relevant collections using existing free/authorized backup procedures. Do not enable billed managed export or upgrade plan. If a safe backup cannot be made within free limits, stop production rollout.
3. Confirm the correct project/site ID; never use demo data in production. Use emulator or isolated approved free staging; review changes and quota. Do not delete or recreate Firestore.
4. Merge the new directory/handle/space/draft rules cautiously; keep existing legacy rules and indexes. Verify existing clients and prior documents before enabling 4.0.

If rollback is needed:
- Revert application to exact previous Netlify publish and repository revision through authorized controls; avoid unnecessary deploys.
- Preserve new records (space, drafts, folder, handles, handleOwners). Do not purge or overwrite users/messages. Do not release handles.
- Prefer keeping the compatible additive 4.0 rules while rolling back the UI. Older 3.0 profile save replaces directory fields and is intentionally blocked for claimed usernames; if prior UI must permit profile edits, backport a merge-only directory write, or temporarily disable profile editing. Do not blindly restore old rules and strand/erase new fields. Evaluate rollback against a sanitized copy/emulator.
- If the rules themselves are unsafe, restrict the new paths under reviewed emergency rules and retain evidence/backup; restore an explicitly compatible rule set only after review. Existing old 3.0 clients may fail to manage new features until 4.0 returns.
- Re-test login, existing conversations, permissions and owner-only data. Record the actual rollback test results. Keep the emergency change within ₹0.
