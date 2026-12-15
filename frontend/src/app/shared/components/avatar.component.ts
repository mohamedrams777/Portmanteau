import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-avatar',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="relative inline-flex shrink-0">
      @if (src) {
        <img
          [src]="src"
          [alt]="name"
          [style.width.px]="size"
          [style.height.px]="size"
          class="rounded-full object-cover ring-2 ring-white dark:ring-slate-900 bg-slate-100 dark:bg-slate-800"
        />
      } @else {
        <div
          [style.width.px]="size"
          [style.height.px]="size"
          class="rounded-full bg-gradient-to-br from-brand-500 to-indigo-600 text-white font-bold flex items-center justify-center ring-2 ring-white dark:ring-slate-900"
          [style.fontSize.px]="size * 0.38"
        >
          {{ initials }}
        </div>
      }
      @if (verified) {
        <span
          title="Verified Account"
          class="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-brand-600 text-white flex items-center justify-center ring-2 ring-white dark:ring-slate-900"
        >
          <span class="material-icons text-[10px]">check</span>
        </span>
      }
    </div>
  `
})
export class AvatarComponent {
  @Input() src = '';
  @Input() name = 'User';
  @Input() size = 40;
  @Input() verified = false;

  get initials(): string {
    return (this.name || 'U')
      .split(' ')
      .map((p) => p[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();
  }
}

