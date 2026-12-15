import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../core/services/auth.service';
import { ThemeService } from '../core/services/theme.service';
import { SocketService } from '../core/services/socket.service';
import { ApiService } from '../core/services/api.service';
import { ToastService } from '../core/services/toast.service';
import { AvatarComponent } from '../shared/components/avatar.component';

interface NavItem {
  label: string;
  icon: string;
  route: string;
  badge?: () => number;
  roles?: string[];
}

@Component({
  selector: 'app-main-shell',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule, AvatarComponent],
  template: `
    <div class="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <!-- Top Navigation -->
      <header class="sticky top-0 z-40 h-16 border-b border-slate-200/80 dark:border-slate-800 bg-white/85 dark:bg-slate-900/85 backdrop-blur-md">
        <div class="max-w-[1440px] mx-auto h-full px-4 flex items-center justify-between gap-4">
          <div class="flex items-center gap-3">
            <button
              type="button"
              (click)="sidebarCollapsed.set(!sidebarCollapsed())"
              class="hidden lg:inline-flex p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"
              title="Toggle sidebar"
            >
              <span class="material-icons text-xl">menu</span>
            </button>
            <a routerLink="/feed" class="flex items-center gap-2.5">
              <div class="w-9 h-9 rounded-xl bg-gradient-to-br from-brand-600 to-indigo-500 text-white font-extrabold flex items-center justify-center shadow-sm">
                P
              </div>
              <div class="leading-tight">
                <span class="font-extrabold text-lg tracking-tight text-slate-900 dark:text-white">Portmanteau</span>
                <span class="hidden sm:inline-block ml-1.5 text-[10px] font-bold tracking-wide px-2 py-0.5 rounded bg-brand-50 dark:bg-brand-950 text-brand-600 dark:text-brand-300">
                  where Brand meet Creators
                </span>
              </div>
            </a>
          </div>

          <!-- Global Search -->
          <form (ngSubmit)="onSearch()" class="hidden md:flex flex-1 max-w-md relative">
            <span class="material-icons text-slate-400 text-lg absolute left-3.5 top-1/2 -translate-y-1/2">search</span>
            <input
              type="text"
              [(ngModel)]="globalQuery"
              name="globalQuery"
              placeholder="Search creators, brands, campaigns..."
              class="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-transparent focus:border-brand-500 focus:bg-white dark:focus:bg-slate-900 text-sm focus:outline-none transition-all"
            />
          </form>

          <!-- Top Actions -->
          <div class="flex items-center gap-1.5 sm:gap-2.5">
            <button
              type="button"
              (click)="theme.toggle()"
              class="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors"
              [title]="theme.isDark() ? 'Switch to light mode' : 'Switch to dark mode'"
            >
              <span class="material-icons text-xl">{{ theme.isDark() ? 'light_mode' : 'dark_mode' }}</span>
            </button>

            <a
              routerLink="/messages"
              class="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 relative"
              title="Messages"
            >
              <span class="material-icons text-xl">chat_bubble_outline</span>
            </a>

            <a
              routerLink="/notifications"
              class="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 relative"
              title="Notifications"
            >
              <span class="material-icons text-xl">notifications_none</span>
              @if (socket.unreadNotifications() > 0) {
                <span class="absolute top-1 right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
                  {{ socket.unreadNotifications() > 9 ? '9+' : socket.unreadNotifications() }}
                </span>
              }
            </a>

            @if (auth.currentUser(); as user) {
              <div class="relative flex items-center gap-2 pl-2 border-l border-slate-200 dark:border-slate-800">
                <a routerLink="/profile" class="flex items-center gap-2.5 group">
                  <app-avatar [src]="user.avatarUrl || ''" [name]="user.fullName" [size]="34" [verified]="user.isVerified" />
                  <div class="hidden sm:block text-left leading-tight">
                    <p class="text-xs font-bold text-slate-900 dark:text-slate-100 group-hover:text-brand-600 truncate max-w-[120px]">
                      {{ user.fullName }}
                    </p>
                    <p class="text-[11px] capitalize text-slate-500 dark:text-slate-400">{{ user.role }}</p>
                  </div>
                </a>
                <button
                  type="button"
                  (click)="auth.logout()"
                  class="p-2 rounded-xl hover:bg-rose-50 dark:hover:bg-rose-950/40 text-slate-500 hover:text-rose-600 transition-colors"
                  title="Sign out"
                >
                  <span class="material-icons text-lg">logout</span>
                </button>
              </div>
            }
          </div>
        </div>
      </header>

      <!-- Main Body -->
      <div class="flex-1 max-w-[1440px] w-full mx-auto flex">
        <!-- Desktop Left Sidebar -->
        <aside
          class="hidden lg:flex flex-col shrink-0 border-r border-slate-200/80 dark:border-slate-800 bg-white/60 dark:bg-slate-900/40 py-5 px-3 transition-all duration-200 sticky top-16 h-[calc(100vh-4rem)]"
          [class.w-64]="!sidebarCollapsed()"
          [class.w-20]="sidebarCollapsed()"
        >
          <nav class="space-y-1 flex-1 overflow-y-auto">
            @for (item of visibleNavItems(); track item.route) {
              <a
                [routerLink]="item.route"
                routerLinkActive="bg-brand-50 dark:bg-brand-950/60 text-brand-700 dark:text-brand-300 font-semibold"
                class="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors"
                [title]="item.label"
              >
                <span class="material-icons text-[21px] shrink-0">{{ item.icon }}</span>
                @if (!sidebarCollapsed()) {
                  <span class="flex-1 truncate">{{ item.label }}</span>
                  @if (item.badge && item.badge() > 0) {
                    <span class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-brand-600 text-white">
                      {{ item.badge() }}
                    </span>
                  }
                }
              </a>
            }
          </nav>

          @if (!sidebarCollapsed()) {
            <div class="mt-4 p-3.5 rounded-2xl bg-gradient-to-br from-brand-50 to-indigo-50 dark:from-brand-950/60 dark:to-slate-900 border border-brand-100 dark:border-brand-900/40">
              <p class="text-xs font-bold text-brand-800 dark:text-brand-300">Portmanteau</p>
              <p class="text-[11px] text-slate-600 dark:text-slate-400 mt-1">
                "where Brand meet Creators" — verified partnerships &amp; real-time collaboration rooms.
              </p>
            </div>
          }
        </aside>

        <!-- Page Content -->
        <main class="flex-1 min-w-0 px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-10">
          <router-outlet />
        </main>
      </div>

      <!-- Mobile Bottom Navigation -->
      <nav class="lg:hidden fixed bottom-0 inset-x-0 z-40 h-16 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 flex items-center justify-around px-2">
        <a routerLink="/feed" routerLinkActive="text-brand-600 dark:text-brand-400" class="flex flex-col items-center gap-0.5 text-slate-500 text-[11px] font-medium">
          <span class="material-icons text-xl">home</span>
          <span>Home</span>
        </a>
        <a routerLink="/explore" routerLinkActive="text-brand-600 dark:text-brand-400" class="flex flex-col items-center gap-0.5 text-slate-500 text-[11px] font-medium">
          <span class="material-icons text-xl">explore</span>
          <span>Explore</span>
        </a>
        <a routerLink="/campaigns" routerLinkActive="text-brand-600 dark:text-brand-400" class="flex flex-col items-center gap-0.5 text-slate-500 text-[11px] font-medium">
          <span class="material-icons text-xl">campaign</span>
          <span>Campaigns</span>
        </a>
        <a routerLink="/messages" routerLinkActive="text-brand-600 dark:text-brand-400" class="flex flex-col items-center gap-0.5 text-slate-500 text-[11px] font-medium">
          <span class="material-icons text-xl">chat</span>
          <span>Messages</span>
        </a>
        <a [routerLink]="dashboardRoute()" routerLinkActive="text-brand-600 dark:text-brand-400" class="flex flex-col items-center gap-0.5 text-slate-500 text-[11px] font-medium">
          <span class="material-icons text-xl">dashboard</span>
          <span>Dashboard</span>
        </a>
      </nav>
    </div>
  `
})
export class MainShellComponent implements OnInit {
  auth = inject(AuthService);
  theme = inject(ThemeService);
  socket = inject(SocketService);
  private api = inject(ApiService);
  private toast = inject(ToastService);
  private router = inject(Router);

  sidebarCollapsed = signal(false);
  globalQuery = '';

  ngOnInit(): void {
    if (this.auth.isAuthenticated()) {
      this.socket.connect();
      this.api.getNotifications().subscribe({
        next: (res) => this.socket.unreadNotifications.set(res.unreadCount || 0),
        error: () => {}
      });
      this.socket.notification$.subscribe((notif) => {
        this.toast.info(`${notif.title}: ${notif.message}`);
      });
    }
  }

  dashboardRoute(): string {
    return this.auth.getDefaultDashboardRoute(this.auth.userRole());
  }

  visibleNavItems(): NavItem[] {
    const role = this.auth.userRole();
    const all: NavItem[] = [
      { label: 'Home Feed', icon: 'dynamic_feed', route: '/feed' },
      { label: 'Explore', icon: 'explore', route: '/explore' },
      { label: 'Campaigns', icon: 'campaign', route: '/campaigns' },
      {
        label: 'Applications',
        icon: 'assignment_turned_in',
        route: '/applications',
        roles: ['organization', 'influencer', 'freelancer']
      },
      { label: 'Messages', icon: 'chat_bubble_outline', route: '/messages' },
      {
        label: 'Notifications',
        icon: 'notifications_none',
        route: '/notifications',
        badge: () => this.socket.unreadNotifications()
      },
      {
        label: 'My Profile',
        icon: 'person_outline',
        route: '/profile',
        roles: ['organization', 'influencer', 'freelancer']
      },
      {
        label: 'Dashboard',
        icon: 'dashboard',
        route: this.dashboardRoute(),
        roles: ['organization', 'influencer', 'freelancer']
      },
      { label: 'Admin Console', icon: 'admin_panel_settings', route: '/admin', roles: ['admin'] },
      { label: 'Settings', icon: 'settings', route: '/settings' }
    ];
    return all.filter((item) => !item.roles || (role && item.roles.includes(role)));
  }

  onSearch(): void {
    const q = this.globalQuery.trim();
    if (!q) return;
    this.router.navigate(['/explore'], { queryParams: { q } });
  }
}

