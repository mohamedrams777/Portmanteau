import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-loading-skeleton',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="space-y-4">
      @for (i of items; track i) {
        <div class="surface-card p-5 animate-pulse space-y-3">
          <div class="flex items-center gap-3">
            <div class="w-11 h-11 rounded-full bg-slate-200 dark:bg-slate-800"></div>
            <div class="flex-1 space-y-2">
              <div class="h-3.5 bg-slate-200 dark:bg-slate-800 rounded w-1/3"></div>
              <div class="h-2.5 bg-slate-200 dark:bg-slate-800 rounded w-1/4"></div>
            </div>
          </div>
          <div class="h-3 bg-slate-200 dark:bg-slate-800 rounded w-5/6"></div>
          <div class="h-3 bg-slate-200 dark:bg-slate-800 rounded w-2/3"></div>
          <div class="h-36 bg-slate-100 dark:bg-slate-800/70 rounded-xl"></div>
        </div>
      }
    </div>
  `
})
export class LoadingSkeletonComponent {
  @Input() count = 3;
  get items(): number[] {
    return Array.from({ length: this.count }, (_, idx) => idx);
  }
}

