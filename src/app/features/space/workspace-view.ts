import type { SpaceItem, SpaceKind } from '../../core/services/private-workspace.service';
export const editorKinds: SpaceKind[] = ['note','link','checklist'];
export function newItem(kind: SpaceKind = 'note'): SpaceItem {
  return {id:'',kind,title:'',body:'',done:false};
}
/** Shared validation for guest notes and authenticated workspace forms. */
export function isSafeWorkspaceLink(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !!url.hostname && !url.username &&
      !url.password && value.length <= 2000;
  } catch { return false; }
}
export function validateSpaceItem(item: SpaceItem): string {
  if (!editorKinds.includes(item.kind)) return 'Choose a valid item type.';
  if (!item.title.trim() || item.title.trim().length > 100) return 'Enter a title of 1–100 characters.';
  if (item.body.length > 4000) return 'Details must be 4,000 characters or fewer.';
  if (item.kind === 'link' && !isSafeWorkspaceLink(item.body.trim()))
    return 'Enter a valid HTTPS link without credentials.';
  return '';
}
export function normalizedSpaceItem(item: SpaceItem): SpaceItem {
  return { ...item, title: item.title.trim(), body: item.body.trim(),
    done: item.kind === 'checklist' && item.done };
}
export function linkHost(value: string): string {
  try {return new URL(value).hostname || 'Saved link';}
  catch {return 'Saved link';}
}
export function openWorkspaceEditor(dialog?: HTMLDialogElement) {
  if (!dialog || dialog.open) return;
  dialog.showModal();
  requestAnimationFrame(() => dialog.querySelector<HTMLInputElement>('input[name=title]')?.focus());
}
export function closeWorkspaceEditor(dialog?: HTMLDialogElement) {
  if (dialog?.open) dialog.close();
}
