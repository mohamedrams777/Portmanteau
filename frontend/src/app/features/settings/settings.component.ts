import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/services/auth.service';
import { ThemeService } from '../../core/services/theme.service';
import { ToastService } from '../../core/services/toast.service';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [CommonModule, FormsModule, StatusBadgeComponent],
  template: `
    <div class="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 class="text-2xl font-extrabold">Account &amp; Privacy Settings</h1>
        <p class="text-sm text-slate-500 dark:text-slate-400">Manage verification, appearance, and privacy controls</p>
      </div>

      <!-- Verification -->
      <div class="surface-card p-6 space-y-3">
        <div class="flex items-center justify-between">
          <div>
            <h2 class="font-bold text-base">Email Verification</h2>
            <p class="text-xs text-slate-500">{{ auth.currentUser()?.email }}</p>
          </div>
          <app-status-badge
            [status]="auth.currentUser()?.emailVerified ? 'verified' : 'pending'"
            [label]="auth.currentUser()?.emailVerified ? 'Verified' : 'Unverified'"
          />
        </div>

        @if (!auth.currentUser()?.emailVerified) {
          <div class="flex flex-wrap gap-2 pt-2">
            <button type="button" (click)="generateVerifyToken()" class="btn-secondary text-xs">Generate Verification Token</button>
          </div>
          @if (verifyToken()) {
            <div class="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-xs space-y-2">
              <p class="font-bold">Verification Token: <code>{{ verifyToken() }}</code></p>
              <button type="button" (click)="confirmEmail()" class="btn-primary text-xs py-1.5 px-3">Confirm Email Now</button>
            </div>
          }
        }
      </div>

      <!-- Account Preferences -->
      <div class="surface-card p-6 space-y-4">
        <h2 class="font-bold text-base">General &amp; Privacy</h2>
        <div>
          <label class="block text-xs font-semibold mb-1">Display Name</label>
          <input type="text" [(ngModel)]="fullName" class="input-field" />
        </div>
        <div>
          <label class="block text-xs font-semibold mb-1">Profile Visibility</label>
          <select [(ngModel)]="profileVisibility" class="input-field">
            <option value="public">Public (Recommended for Discovery)</option>
            <option value="connections">Connections Only</option>
            <option value="private">Private</option>
          </select>
        </div>
        <label class="flex items-center gap-2.5 text-sm cursor-pointer">
          <input type="checkbox" [(ngModel)]="allowDirectMessages" class="rounded text-brand-600" />
          <span>Allow organizations &amp; creators to initiate direct messages</span>
        </label>
        <div class="flex items-center justify-between pt-2">
          <button type="button" (click)="theme.toggle()" class="btn-outline text-xs">
            Theme: {{ theme.isDark() ? 'Dark Mode' : 'Light Mode' }}
          </button>
          <button type="button" (click)="save()" class="btn-primary">Save Settings</button>
        </div>
      </div>
    </div>
  `
})
export class SettingsComponent implements OnInit {
  auth = inject(AuthService);
  theme = inject(ThemeService);
  private toast = inject(ToastService);

  fullName = '';
  profileVisibility = 'public';
  allowDirectMessages = true;
  verifyToken = signal('');

  ngOnInit(): void {
    const u = this.auth.currentUser();
    if (u) {
      this.fullName = u.fullName;
      this.profileVisibility = u.privacySettings?.profileVisibility || 'public';
      this.allowDirectMessages = u.privacySettings?.allowDirectMessages !== false;
    }
  }

  generateVerifyToken(): void {
    this.auth.resendVerification().subscribe({
      next: (res) => {
        this.verifyToken.set(res.emailVerificationPreviewToken || '');
        this.toast.info('Verification token generated.');
      }
    });
  }

  confirmEmail(): void {
    this.auth.verifyEmail(this.verifyToken()).subscribe({
      next: () => {
        this.toast.success('Email verified!');
        this.auth.refreshMe().subscribe();
      }
    });
  }

  save(): void {
    this.auth
      .updateSettings({
        fullName: this.fullName,
        privacySettings: {
          profileVisibility: this.profileVisibility,
          allowDirectMessages: this.allowDirectMessages
        },
        themePreference: this.theme.isDark() ? 'dark' : 'light'
      })
      .subscribe({
        next: () => this.toast.success('Settings saved!'),
        error: () => this.toast.error('Failed to save settings.')
      });
  }
}

