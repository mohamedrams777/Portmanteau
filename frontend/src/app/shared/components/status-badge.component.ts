import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-status-badge',
  standalone: true,
  imports: [CommonModule],
  template: `
    <span
      class="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold"
      [ngClass]="badgeClass"
    >
      {{ label || status }}
    </span>
  `
})
export class StatusBadgeComponent {
  @Input() status = '';
  @Input() label = '';

  get badgeClass(): string {
    const s = (this.status || '').toLowerCase();
    if (['accepted', 'collaboration active', 'completed', 'open', 'verified', 'verified_api', 'active'].includes(s)) {
      return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300';
    }
    if (['shortlisted', 'under review', 'pending', 'pending_oauth', 'brand_ambassador'].includes(s)) {
      return 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300';
    }
    if (['rejected', 'suspended', 'closed', 'removed'].includes(s)) {
      return 'bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300';
    }
    if (['demo_sample'].includes(s)) {
      return 'bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300';
    }
    return 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300';
  }
}

