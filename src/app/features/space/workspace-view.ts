import { SpaceItem, SpaceKind } from '../../core/services/private-workspace.service';
export const editorKinds: SpaceKind[] = ['note','link','checklist'];
export function newItem(kind: SpaceKind = 'note'): SpaceItem {
  return {id:'',kind,title:'',body:'',done:false};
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
