import type { Post, Thread } from '../../core/services/chat.service';
export const names: Record<string, string> = {
  self: 'Krishna',
  maya: 'Maya Shah',
  dev: 'Dev Mehta',
  isha: 'Isha Rao',
  jay: 'Jay Patel',
  zoya: 'Zoya Khan',
  rohan: 'Rohan Joshi',
  tara: 'Tara Desai',
};
export function samples() {
  const time = Date.now(),
    threads: Thread[] = [],
    posts = new Map<string, Post[]>();
  function add(
    id: string,
    name: string,
    people: string[],
    type: Thread['type'],
    minutes: number,
    lines: string[],
    unread = false,
    pin = false,
  ) {
    const rows = lines.map((line, i) => {
      const [senderId, text] = line.split('|');
      return {
        id: id + '-' + i,
        senderId,
        text,
        ...(text === 'The view from the north trail.' ? { fileName: 'lake-postcard.svg', mimeType: 'image/svg+xml' } : {}),
        time: time - (minutes + (lines.length - i - 1) * 3) * 60000,
      };
    });
    const kind = type === 'dm' ? 'chats' : 'rooms',
      last = rows.at(-1)!;
    threads.push({
      id,
      kind,
      name,
      time: last.time,
      members: ['self', ...people],
      peer: type === 'dm' ? id : undefined,
      type,
      admins: type === 'group' ? ['self'] : [people[0]],
      lastId: last.id,
      lastSenderId: last.senderId,
      lastMessage: last.text,
      unread,
      pin,
    });
    posts.set(kind + '_' + id, rows);
  }
  add(
    'trail',
    'Weekend Hikers',
    ['maya', 'dev', 'isha', 'jay'],
    'group',
    4,
    [
      'maya|Are we still on for Saturday?',
      'self|Absolutely! I’ve packed the camera.',
      'dev|The view from the north trail.',
      'dev|Let’s get there before sunset ☀️',
      'self|I’ll bring the picnic blanket.',
      'maya|Perfect! Meet at the lake at five?',
    ],
    false,
    true,
  );
  add(
    'isha',
    names['isha'],
    ['isha'],
    'dm',
    11,
    ['self|How did the photo walk go?', 'isha|I’ll send the photos after lunch!'],
    true,
    true,
  );
  add(
    'dev',
    names['dev'],
    ['dev'],
    'dm',
    16,
    ['self|Can you review the new layout?', 'dev|Looks great on mobile 🙌'],
    true,
  );
  add('studio', 'Studio updates', ['tara', 'isha', 'dev', 'jay', 'maya', 'rohan'], 'channel', 32, [
    'tara|The new icon set is ready to try.',
    'tara|Design review moved to Friday.',
  ]);
  add('jay', names['jay'], ['jay'], 'dm', 62, ['jay|Coffee near the library?', 'self|See you there!']);
  add(
    'reads',
    'Book Club',
    ['tara', 'jay', 'dev'],
    'group',
    98,
    ['jay|Next up is a short story.', 'tara|Which edition are you reading?'],
    true,
  );
  add('maya', names['maya'], ['maya'], 'dm', 120, [
    'maya|Saved a spot for you.',
    'self|Thank you, Maya!',
  ]);
  add('zoya', names['zoya'], ['zoya'], 'dm', 260, ['zoya|Ready for the next sprint?']);
  add('rohan', names['rohan'], ['rohan'], 'dm', 1490, ['rohan|I have the tickets.']);
  return { threads, posts };
}
