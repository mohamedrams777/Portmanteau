import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule, Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  template: `
    <div class="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-4">
      <div class="w-full max-w-md surface-card p-8 shadow-card">
        <h2 class="text-xl font-extrabold">Password Recovery</h2>
        <p class="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Request a reset token and set a new password.
        </p>

        @if (!resetTokenPreview()) {
          <form (ngSubmit)="requestReset()" class="space-y-4 mt-5">
            <div>
              <label class="block text-xs font-semibold mb-1.5">Account Email</label>
              <input type="email" [(ngModel)]="email" name="email" required class="input-field" placeholder="you@domain.com" />
            </div>
            <button type="submit" [disabled]="loading()" class="btn-primary w-full">Send Reset Token</button>
          </form>
        } @else {
          <form (ngSubmit)="confirmReset()" class="space-y-4 mt-5">
            <div class="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-xs">
              <p class="font-bold">Development Reset Token Preview:</p>
              <code class="break-all">{{ resetTokenPreview() }}</code>
            </div>
            <div>
              <label class="block text-xs font-semibold mb-1.5">Reset Token</label>
              <input type="text" [(ngModel)]="tokenInput" name="tokenInput" required class="input-field" />
            </div>
            <div>
              <label class="block text-xs font-semibold mb-1.5">New Password</label>
              <input type="password" [(ngModel)]="newPassword" name="newPassword" required minlength="6" class="input-field" />
            </div>
            <button type="submit" [disabled]="loading()" class="btn-primary w-full">Update Password</button>
          </form>
        }

        <a routerLink="/auth/login" class="block text-center text-sm font-semibold text-brand-600 mt-6 hover:underline">
          Back to sign in
        </a>
      </div>
    </div>
  `
})
export class ForgotPasswordComponent {
  private auth = inject(AuthService);
  private toast = inject(ToastService);
  private router = inject(Router);

  email = '';
  tokenInput = '';
  newPassword = '';
  loading = signal(false);
  resetTokenPreview = signal('');

  requestReset(): void {
    this.loading.set(true);
    this.auth.forgotPassword(this.email).subscribe({
      next: (res) => {
        this.loading.set(false);
        this.toast.success(res.message);
        if (res.resetTokenPreview) {
          this.resetTokenPreview.set(res.resetTokenPreview);
          this.tokenInput = res.resetTokenPreview;
        }
      },
      error: (err) => {
        this.loading.set(false);
        this.toast.error(err.error?.message || 'Could not process request.');
      }
    });
  }

  confirmReset(): void {
    this.loading.set(true);
    this.auth.resetPassword(this.tokenInput, this.newPassword).subscribe({
      next: (res) => {
        this.loading.set(false);
        this.toast.success(res.message);
        this.router.navigate(['/auth/login']);
      },
      error: (err) => {
        this.loading.set(false);
        this.toast.error(err.error?.message || 'Reset failed.');
      }
    });
  }
}

