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
  const lines = checklistLines(item.body);
  if (item.kind==='checklist' && (!item.id || lines.every(line=>/^\[( |x)\] .+/i.test(line))) && lines.length>50)
    return 'Use at most 50 checklist tasks.';
  if (normalizedSpaceItem(item).body.length > 4000) return 'Details and checklist markers must fit within 4,000 characters.';
  if (item.kind === 'link' && !isSafeWorkspaceLink(item.body.trim()))
    return 'Enter a valid HTTPS link without credentials.';
  return '';
}
export type ChecklistTask = { label: string; done: boolean };
const checklistLines=(body:string)=>body.split(/\r?\n/).map(line=>line.trim()).filter(Boolean);
export function checklistTasks(item: SpaceItem): ChecklistTask[] {
  if(item.kind!=='checklist') return [];
  const lines=checklistLines(item.body);
  if(!lines.length||lines.length>50) return [];
  const parsed=lines.map(line=>/^\[( |x)\] (.+)$/i.exec(line));
  if(parsed.some(match=>!match)) return [];
  return parsed.map(match=>({label:match![2],done:match![1].toLowerCase()==='x'}));
}
const encodeTasks=(tasks:ChecklistTask[])=>tasks.map(task=>'['+(task.done?'x':' ')+'] '+task.label).join('\n');
export function normalizedSpaceItem(item: SpaceItem): SpaceItem {
  let body=item.body.trim();
  const lines=checklistLines(body);
  // New multi-line checklists are converted to readable Markdown task lines.
  // Legacy single-item descriptions remain literal, with their aggregate flag.
  // Existing legacy descriptions are converted only if edited into explicit markers.
  if(item.kind==='checklist'&&!item.id&&lines.length>1) {
    body=encodeTasks(lines.map(line=>{
      const match=/^\[( |x)\] (.+)$/i.exec(line);
      return match?{label:match[2],done:match[1].toLowerCase()==='x'}:{label:line,done:item.done};
    }));
  }
  const next={...item,title:item.title.trim(),body,done:item.kind==='checklist'&&item.done};
  const tasks=checklistTasks(next);
  return tasks.length?{...next,done:tasks.every(task=>task.done)}:next;
}
export function toggledChecklistTask(item:SpaceItem,index:number):SpaceItem|null {
  const tasks=checklistTasks(item);
  if(!tasks[index])return null;
  tasks[index]={...tasks[index],done:!tasks[index].done};
  return {...item,body:encodeTasks(tasks),done:tasks.every(task=>task.done)};
}
type WorkspaceViewState={filter:string;sortOrder:string;viewMode:string;term:string};
const viewStates=new WeakMap<object,WorkspaceViewState>();
/** Volatile per-account/session state; no search terms are persisted to disk. */
export function workspaceViewFor(owner:object):WorkspaceViewState{
  let state=viewStates.get(owner);
  if(!state){state={filter:'all',sortOrder:'recent',viewMode:'grid',term:''};viewStates.set(owner,state);}
  return state;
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

/** Sort the already-loaded private collection without modifying stored records. */
export function orderSpaceItems(items: SpaceItem[], order: string): SpaceItem[] {
  const result = [...items];
  if (order === 'title') return result.sort((a,b) => a.title.localeCompare(b.title));
  if (order === 'type') return result.sort((a,b) => a.kind.localeCompare(b.kind) || a.title.localeCompare(b.title));
  if (order === 'open') return result.sort((a,b) => Number(!(a.kind==='checklist'&&!a.done)) - Number(!(b.kind==='checklist'&&!b.done)));
  return result;
}
