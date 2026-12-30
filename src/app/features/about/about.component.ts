import {ChangeDetectionStrategy} from '@angular/core';
import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';

type Highlight = {
  title: string;
  icon: string;
  desc: string;
};

@Component({
  changeDetection: ChangeDetectionStrategy.Eager,
  selector: 'app-about',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './about.component.html',
  styleUrl: './about.component.css',
})
export class AboutComponent {
  year = new Date().getFullYear();

  // ✅ Creator / College Project Info
  creatorName = 'Krishna Pathak';
  projectType = 'College Project';
  appName = 'ChatLoop';

  highlights: Highlight[] = [
    {
      title: 'Real-time Messaging',
      icon: '⚡',
      desc: 'ChatLoop uses Firebase Firestore so messages update instantly without refresh.',
    },
    {
      title: 'Secure Authentication',
      icon: '🔐',
      desc: 'Firebase Authentication handles login/register and route protection.',
    },
    {
      title: 'Rooms System',
      icon: '🧩',
      desc: 'Supports DM, Groups and Channels with members/admin/owner logic.',
    },
    {
      title: 'Organized inbox',
      icon: '✨',
      desc: 'Search, save drafts and filter unread conversations.',
    },
  ];

  techStack = [
    { label: 'Frontend', value: 'Angular 22 (Standalone Components)' },
    { label: 'Backend', value: 'Firebase' },
    { label: 'Database', value: 'Firestore (Realtime)' },
    { label: 'Auth', value: 'Firebase Authentication' },
    { label: 'UI', value: 'Responsive message inbox' },
  ];
}
