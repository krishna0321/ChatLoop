/** Allow only existing signed-in ChatLoop routes. A caller-controlled returnTo
 * must never become an external navigation, an auxiliary outlet or auth loop. */
const id = '[a-zA-Z0-9_-]{1,128}';
const simple = new Set([
  '/app', '/app/chats', '/app/studio', '/app/space', '/app/create-room',
  '/app/new-group', '/app/users', '/app/profile', '/app/settings',
  '/app/contact', '/app/about', '/app/faq',
]);
const detail = new RegExp(
  `^(?:/u/${id}|/app/(?:user|chat)/${id}|/app/group/${id}(?:/(?:info|add-members))?)$`,
);
const base = 'https://chatloop.invalid';
export const defaultReturnUrl = '/app/chats';

export function safeReturnUrl(value: string | null | undefined): string | null {
  if (!value || value.length > 2048 || value[0] !== '/' ||
      value.startsWith('//') || /[\x00-\x20\x7f\\]/.test(value)) return null;
  const path = value.split(/[?#]/, 1)[0];
  if (!simple.has(path) && !detail.test(path)) return null;
  try {
    // The URL API tolerates malformed percent escapes which Angular's router
    // decoder does not; fail closed rather than navigating to an error route.
    const decoded = decodeURIComponent(value);
    if (/[\x00-\x1f\x7f]/.test(decoded)) return null;
    const parsed = new URL(value, base);
    if (parsed.origin !== base || parsed.pathname !== path ||
        parsed.username || parsed.password) return null;
    return value;
  } catch { return null; }
}

/** Firebase's continuation URL is absolute. Require the literal current
 * origin plus the original allowlisted path, without normalization shortcuts. */
export function safeActionContinue(value:string|null,origin:string):string|null{
  if(!value||value.length>2048||!value.startsWith(origin+'/'))return null;
  return safeReturnUrl(value.slice(origin.length));
}
