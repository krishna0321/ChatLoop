import { Component, ElementRef, Input, inject } from '@angular/core';
import {
  createElement,
  MessagesSquare,
  Users,
  Settings,
  LogOut,
  Search,
  SquarePen,
  Pin,
  PinOff,
  BellOff,
  Bell,
  Info,
  Send,
  Smile,
  Paperclip,
  X,
  ChevronLeft,
  CheckCheck,
  Pencil,
  Trash2,
  Copy,
  Download,
  FileText,
  Plus,
  Contact,
  UserRound,
  Megaphone,
  Mountain,
  Menu,
  ArrowUpRight,
  Inbox,
  ChevronDown,
} from 'lucide';
const icons = {
  MessagesSquare,
  Users,
  Settings,
  LogOut,
  Search,
  SquarePen,
  Pin,
  PinOff,
  BellOff,
  Bell,
  Info,
  Send,
  Smile,
  Paperclip,
  X,
  ChevronLeft,
  CheckCheck,
  Pencil,
  Trash2,
  Copy,
  Download,
  FileText,
  Plus,
  Contact,
  UserRound,
  Megaphone,
  Mountain,
  Menu,
  ArrowUpRight,
  Inbox,
  ChevronDown,
};
@Component({
  selector: 'cl-icon',
  template: '',
  host: { 'aria-hidden': 'true' },
  styles: [':host{display:inline-grid;place-items:center;flex:none;width:1em;height:1em}'],
})
export class Icon {
  private host = inject(ElementRef<HTMLElement>);
  @Input({ required: true }) set name(n: keyof typeof icons) {
    const svg = createElement(icons[n]);
    svg.setAttribute('width', '100%');
    svg.setAttribute('height', '100%');
    svg.setAttribute('stroke-width', '1.85');
    this.host.nativeElement.replaceChildren(svg);
  }
}
