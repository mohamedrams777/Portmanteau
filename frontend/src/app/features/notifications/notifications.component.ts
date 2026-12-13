import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { ApiService } from '../../core/services/api.service';
import { SocketService } from '../../core/services/socket.service';
import { AppNotification } from '../../core/models';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';

@Component({
  selector: 'app-notifications',
  standalone: true,
  imports: [CommonModule, RouterModule, EmptyStateComponent],
  template: `
    <div class="max-w-3xl mx-auto space-y-5">
      <div class="flex items-center justify-between">
        <div>
          <h1 class="text-2xl font-extrabold">Notifications</h1>
          <p class="text-sm text-slate-500 dark:text-slate-400">Real-time activity across applications, messages, and feed</p>
        </div>
        <button type="button" (click)="markAll()" class="btn-secondary text-xs">Mark All Read</button>
      </div>

      @if (notifications().length === 0) {
        <app-empty-state icon="notifications_none" title="You're all caught up" description="New collaboration invitations, messages, and likes will appear here." />
      } @else {
        <div class="surface-card divide-y divide-slate-100 dark:divide-slate-800">
          @for (n of notifications(); track n._id) {
            <div
              class="p-4 flex items-start justify-between gap-4 transition-colors"
              [ngClass]="!n.isRead ? 'bg-brand-50/40 dark:bg-brand-950/25' : ''"
            >
              <div class="space-y-1">
                <div class="flex items-center gap-2">
                  @if (!n.isRead) {
                    <span class="w-2 h-2 rounded-full bg-brand-600"></span>
                  }
                  <p class="font-bold text-sm">{{ n.title }}</p>
                </div>
                <p class="text-sm text-slate-600 dark:text-slate-300">{{ n.message }}</p>
                <p class="text-[11px] text-slate-400">{{ n.createdAt | date: 'medium' }}</p>
              </div>
              <div class="flex items-center gap-2 shrink-0">
                @if (n.link) {
                  <a [routerLink]="n.link" (click)="markOne(n)" class="btn-outline text-xs py-1 px-2.5">Open</a>
                }
                @if (!n.isRead) {
                  <button type="button" (click)="markOne(n)" class="text-xs font-semibold text-brand-600 hover:underline">
                    Read
                  </button>
                }
              </div>
            </div>
          }
        </div>
      }
    </div>
  `
})
export class NotificationsComponent implements OnInit {
  private api = inject(ApiService);
  private socket = inject(SocketService);

  notifications = signal<AppNotification[]>([]);

  ngOnInit(): void {
    this.api.getNotifications().subscribe({
      next: (res) => {
        this.notifications.set(res.data || []);
        this.socket.unreadNotifications.set(res.unreadCount || 0);
      }
    });
  }

  markOne(n: AppNotification): void {
    if (n.isRead) return;
    n.isRead = true;
    this.socket.unreadNotifications.update((c) => Math.max(0, c - 1));
    this.api.markNotificationRead(n._id).subscribe();
  }

  markAll(): void {
    this.api.markAllNotificationsRead().subscribe({
      next: () => {
        this.notifications.update((list) => list.map((n) => ({ ...n, isRead: true })));
        this.socket.unreadNotifications.set(0);
      }
    });
  }
}

