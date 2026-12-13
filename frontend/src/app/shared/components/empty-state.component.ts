import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-empty-state',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="surface-card p-10 text-center flex flex-col items-center justify-center">
      <div class="w-14 h-14 rounded-2xl bg-brand-50 dark:bg-brand-950/50 text-brand-600 dark:text-brand-400 flex items-center justify-center mb-4">
        <span class="material-icons text-3xl">{{ icon }}</span>
      </div>
      <h3 class="text-base font-bold text-slate-900 dark:text-slate-100">{{ title }}</h3>
      <p class="text-sm text-slate-500 dark:text-slate-400 max-w-md mt-1.5">{{ description }}</p>
      @if (actionLabel) {
        <button type="button" class="btn-primary mt-5" (click)="action.emit()">
          {{ actionLabel }}
        </button>
      }
    </div>
  `
})
export class EmptyStateComponent {
  @Input() icon = 'inbox';
  @Input() title = 'Nothing here yet';
  @Input() description = 'No matching items were found.';
  @Input() actionLabel = '';
  @Output() action = new EventEmitter<void>();
}

