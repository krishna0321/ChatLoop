import { Thread, Post, ChatService, key, Kind } from '../../core/services/chat.service';
import { inject } from '@angular/core';
import { environment } from '../../../environments/environment';
import { features } from '../../features-config';
export const types: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'application/pdf': '.pdf',
  'video/webm': '.webm',
  'video/mp4': '.mp4',
  'audio/webm': '.webm',
  'audio/mp4': '.m4a',
  'audio/ogg': '.ogg',
};
export async function validateFile(file: File) {
  const header = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  const ascii = String.fromCharCode(...header);
  const valid: Record<string, boolean> = {
    'image/jpeg': header[0] === 255 && header[1] === 216 && header[2] === 255,
    'image/png': header[0] === 137 && ascii.slice(1, 4) === 'PNG',
    'image/webp': ascii.startsWith('RIFF') && ascii.slice(8, 12) === 'WEBP',
    'application/pdf': ascii.startsWith('%PDF-'),
    'audio/ogg': ascii.startsWith('OggS'),
    'video/mp4': ascii.slice(4, 8) === 'ftyp',
    'audio/mp4': ascii.slice(4, 8) === 'ftyp',
    'audio/webm': header[0] === 26 && header[1] === 69 && header[2] === 223 && header[3] === 163,
    'video/webm': header[0] === 26 && header[1] === 69 && header[2] === 223 && header[3] === 163,
  };
  return (
    valid[file.type] === true &&
    file.size > 0 &&
    file.name.length <= 120 &&
    file.size <= (features.storage || environment.emulate ? 10485760 : 614400)
  );
}
export abstract class ConversationTools {
  protected api = inject(ChatService);
  abstract demo: boolean;
  abstract me: string;
  abstract active?: Thread;
  abstract posts: Post[];
  abstract rows: Thread[];
  abstract notice: string;
  abstract file: File | null;
  abstract draft: string;
  abstract mobile: boolean;
  abstract sending: boolean;
  abstract name(id: string): string;
  abstract select(t: Thread, mobile?: boolean): void;
  abstract example: Map<string, Post[]>;
  abstract bottom(): void;
  replying?: Post;
  focusPost?: Post;
  forwarding = false;
  reporting = false;
  bookmarks = false;
  archive = false;
  savedList: { kind: Kind; thread: string; message: string }[] = [];
  signals = new Map<string, any>();
  reactions = ['👍', '❤️', '😂', '🎉', '👏', '😮'];
  allowStatus = false;
  allowRead = false;
  live = true;
  private typingUntil = 0;
  private lastSignal = 0;
  private stopSignals?: () => void;
  private timer?: ReturnType<typeof setInterval>;
  private previous?: Thread;
  private retry?: ReturnType<typeof setTimeout>;
  private recorder?: MediaRecorder;
  private recordingTimer?: ReturnType<typeof setTimeout>;
  recording = false;
  requestingMic = false;
  private capture = 0;
  readonly mediaLimit = features.storage || environment.emulate ? '10 MiB' : '600 KiB';
  readonly smallAttachmentMode = !features.storage && !environment.emulate;
  processingRecording = false;
  readonly recordingMime = typeof MediaRecorder !== 'undefined' ? ['audio/webm', 'audio/mp4', 'audio/ogg'].find((s) => MediaRecorder.isTypeSupported(s)) : undefined;
  readonly micSupported = !!this.recordingMime && !!navigator.mediaDevices?.getUserMedia;
  media = new Map<string, string>();
  previewText = '';
  previewName = '';
  get readByPeer() {
    const d = this.active?.peer && this.signals.get(this.active.peer);
    return !!d && d.read > 0 && d.read >= Number(this.active?.sequence);
  }
  get activity() {
    const list = Array.from(this.signals).filter(([uid, s]) => uid !== this.me && s.at?.toMillis);
    const typing = list.find(([, s]) => s.typing && Date.now() - s.at.toMillis() < 4500);
    if (typing) return this.name(typing[0]) + ' is typing…';
    if (this.active?.peer && list.some(([, s]) => s.online && Date.now() - s.at.toMillis() < 65000))
      return 'Online here';
    return '';
  }
  protected get conversationVisible(){return !document.hidden && (this.mobile || innerWidth > 760);}
  pulse(force = false) {
    const t = this.active;
    if (!t || t.legacyDirect || this.demo || !this.live) return;
    const visible = this.conversationVisible;
    const typing = visible && this.allowStatus && this.typingUntil > Date.now();
    const now = Date.now();
    if (!this.allowStatus && (!force || !this.allowRead || !t.peer)) return;
    if (!visible && !force) return;
    if (!force && now - this.lastSignal < (typing ? 2100 : 28000)) return;
    if (now - this.lastSignal < 350) {
      if (force) {
        clearTimeout(this.retry);
        this.retry = setTimeout(() => this.pulse(true), 380);
      }
      return;
    }
    this.lastSignal = now;
    if (!this.allowStatus && !this.allowRead) return;
    void this.api
      .signal(
        t,
        visible && this.allowStatus,
        typing,
        this.allowRead && t.peer && visible ? t.sequence || 0 : 0,
      )
      .catch(() => {});
  }
  composing() {
    this.typingUntil = Date.now() + 3200;
    this.pulse();
  }
  watch(t: Thread) {
    this.resetThread();
    this.previous = t;
    if (this.demo || t.legacyDirect) return;
    this.stopSignals = this.api.signals(t, (s) => (this.signals = s));
    this.timer = setInterval(() => this.pulse(), 2000);
    this.pulse(true);
  }
  resetThread() {
    this.focusPost = this.replying = undefined;
    this.forwarding = this.reporting = false;
    this.stopRecording(true);
    this.previewText = '';
    this.stopSignals?.();
    clearInterval(this.timer);
    clearTimeout(this.retry);
    if (this.previous && !this.previous.legacyDirect && !this.demo) void this.api.clearSignal(this.previous, this.me).catch(() => {});
    this.previous = undefined;
    this.signals = new Map();
    this.typingUntil = this.lastSignal = 0;
    this.media.forEach((url) => URL.revokeObjectURL(url));
    this.media.clear();
  }
  forThread(b: { kind: string; thread: string }) {
    return this.rows.find((t) => t.kind === b.kind && t.id === b.thread);
  }
  saved(p: Post) {
    return this.savedList.some(
      (b) => b.thread === this.active?.id && b.kind === this.active?.kind && b.message === p.id,
    );
  }
  async bookmark(p: Post) {
    const t = this.active!,
      remove = this.saved(p);
    try {
      if (this.demo)
        this.savedList = remove
          ? this.savedList.filter((b) => b.kind !== t.kind || b.thread !== t.id || b.message !== p.id)
          : [{ kind: t.kind, thread: t.id, message: p.id }, ...this.savedList];
      else await this.api.save(t, p, remove);
      this.focusPost = undefined;
    } catch {
      this.notice = 'Could not update saved messages.';
    }
  }
  async openSaved(b: { kind: Kind; thread: string; message: string }) {
    const t = this.forThread(b);
    if (!t) {
      this.notice = 'You no longer have access to this conversation.';
      return;
    }
    this.bookmarks = false;
    this.select(t);
    await this.showMessage(t, b.message);
  }
  quoted(id: string) {
    const post = this.posts.find((p) => p.id === id);
    return post && !post.isDeleted ? post.text.slice(0, 100) : 'View earlier message';
  }
  async showMessage(t: Thread, id: string) {
    const p = this.posts.find((p) => p.id === id);
    try {
      const text =
        p && !p.isDeleted ? p.text : this.demo ? 'Message unavailable' : await this.api.lookup(t, id);
      if (this.active && key(this.active) === key(t)) {
        this.previewText = text;
        this.previewName = p ? this.name(p.senderId) : 'Message';
      }
    } catch {
      this.notice = 'Message unavailable.';
    }
  }
  async pin(p: Post) {
    const t = this.active!,
      id = t.pinId === p.id ? '' : p.id;
    try {
      if (this.demo) t.pinId = id;
      else await this.api.pinMessage(t, id);
      this.focusPost = undefined;
    } catch {
      this.notice = 'Could not change the pinned message.';
    }
  }
  async archiveChat(t: Thread) {
    try {
      if (this.demo) t.archived = !t.archived;
      else await this.api.prefer(t, { archive: !t.archived });
      this.mobile = false;
    } catch {
      this.notice = 'Could not update the archive.';
    }
  }
  async react(p: Post, symbol: string) {
    try {
      if (this.demo) {
        p.reactions ??= {};
        if (p.reactions[this.me] === symbol) delete p.reactions[this.me];
        else p.reactions[this.me] = symbol;
      } else await this.api.react(this.active!, p, symbol);
      this.focusPost = undefined;
    } catch {
      this.notice = 'Could not change this reaction.';
    }
  }
  reactionsFor(p: Post) {
    return Object.entries(
      Object.values(p.reactions || {}).reduce((all: Record<string, number>, v) => {
        if (this.reactions.includes(v)) all[v] = (all[v] || 0) + 1;
        return all;
      }, {}),
    );
  }
  async forward(t: Thread) {
    const p = this.focusPost;
    if (!p || p.isDeleted || this.sending) return;
    try {
      this.sending = true;
      if (this.demo) {
        const rows = this.example.get(key(t)) || [];
        const post = { id: crypto.randomUUID(), text: p.text, time: Date.now(), senderId: this.me };
        rows.push(post);
        this.example.set(key(t), rows);
        t.lastId = post.id;
        t.lastMessage = p.text;
        t.lastSenderId = this.me;
        t.time = post.time;
      } else await this.api.send(t, p.text, null);
      this.sending = false;
      this.select(t);
    } catch {
      this.notice = 'Could not forward. Try again in a moment.';
    } finally {
      this.sending = false;
    }
  }
  async report(reason: string) {
    if (!this.focusPost || this.demo) return;
    try {
      await this.api.report(this.active!, this.focusPost, reason);
      this.notice = 'Report submitted for review.';
    } catch {
      this.notice = 'Unable to submit. You may have already reported this message.';
    }
    this.focusPost = undefined;
  }
  async record() {
    if (this.recording) {
      this.stopRecording(false);
      return;
    }
    if (this.requestingMic || this.processingRecording || this.sending) return;
    this.requestingMic = true;
    const seq = ++this.capture;
    let stream: MediaStream | undefined;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (seq !== this.capture) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      const mime = this.recordingMime;
      if (!mime) throw Error();
      const recorder = (this.recorder = new MediaRecorder(stream, {
        mimeType: mime,
        audioBitsPerSecond: 32000,
      }));
      const chunks: Blob[] = [];
      recorder.ondataavailable = (e) => chunks.push(e.data);
      recorder.onstop = async () => {
        stream?.getTracks().forEach((track) => track.stop());
        if (seq !== this.capture) return;
        const f = new File(chunks, ['Voice note', types[mime]].join(''), { type: mime });
        try {
          if (await validateFile(f)) {
            if (this.capture === seq) this.file = f;
          } else if (this.capture === seq) this.notice = 'Recording could not be attached. Try a shorter note.';
        } catch {
          if (this.capture === seq) this.notice = 'Recording could not be prepared.';
        } finally {
          if (this.capture === seq) this.processingRecording = false;
        }
      };
      recorder.start();
      this.recording = true;
      this.recordingTimer = setTimeout(() => this.stopRecording(false), 60000);
    } catch {
      stream?.getTracks().forEach((track) => track.stop());
      this.notice = 'Microphone unavailable. Check browser permissions.';
    } finally {
      this.requestingMic = false;
    }
  }
  stopRecording(cancel: boolean) {
    if (cancel) {
      this.capture++;
      this.processingRecording = false;
    }
    clearTimeout(this.recordingTimer);
    if (this.recorder?.state === 'recording') {
      this.processingRecording = !cancel;
      this.recorder.stop();
    }
    this.recording = false;
  }
  async viewMedia(p: Post) {
    const t = this.active!;
    try {
      const blob = await this.api.download(t, p);
      if (!this.active || key(t) !== key(this.active) || p.isDeleted) return;
      const f = new File([blob], 'media', { type: p.mimeType });
      if (!(await validateFile(f)) || !this.active || key(t) !== key(this.active)) throw Error();
      this.media.set(p.id, URL.createObjectURL(f));
    } catch {
      this.notice = 'Cannot play this attachment.';
    }
  }
}
