import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterModule, Router } from '@angular/router';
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

        @if (statusMessage()) {
          <div
            class="mt-4 p-3 rounded-xl border text-xs"
            [ngClass]="
              isError()
                ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-200'
                : 'bg-amber-50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200'
            "
          >
            {{ statusMessage() }}
          </div>
        }

        @if (!stepTwo()) {
          <form (ngSubmit)="requestReset()" class="space-y-4 mt-5">
            <div>
              <label class="block text-xs font-semibold mb-1.5">Account Email</label>
              <input type="email" [(ngModel)]="email" name="email" required class="input-field" placeholder="you@domain.com" />
            </div>
            <button type="submit" [disabled]="loading()" class="btn-primary w-full">Send Reset Token</button>
          </form>
          <button
            type="button"
            (click)="stepTwo.set(true); statusMessage.set('')"
            class="block ml-auto text-xs font-semibold text-brand-600 mt-3 hover:underline"
          >
            Already have a reset token?
          </button>
        } @else {
          <form (ngSubmit)="confirmReset()" class="space-y-4 mt-5">
            @if (resetTokenPreview()) {
              <div class="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-xs">
                <p class="font-bold">Development Reset Token Preview:</p>
                <code class="break-all">{{ resetTokenPreview() }}</code>
              </div>
            }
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
          <button
            type="button"
            (click)="stepTwo.set(false); statusMessage.set(''); isError.set(false)"
            class="block ml-auto text-xs font-semibold text-brand-600 mt-3 hover:underline"
          >
            Use a different email
          </button>
        }

        <a routerLink="/auth/login" class="block text-center text-sm font-semibold text-brand-600 mt-6 hover:underline">
          Back to sign in
        </a>
      </div>
    </div>
  `
})
export class ForgotPasswordComponent implements OnInit {
  private auth = inject(AuthService);
  private toast = inject(ToastService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  email = '';
  tokenInput = '';
  newPassword = '';
  loading = signal(false);
  stepTwo = signal(false);
  resetTokenPreview = signal('');
  statusMessage = signal('');
  isError = signal(false);

  ngOnInit(): void {
    const tokenFromLink = this.route.snapshot.queryParamMap.get('token')?.trim();
    if (tokenFromLink) {
      this.tokenInput = tokenFromLink;
      this.stepTwo.set(true);
      this.statusMessage.set('Reset token loaded from link. Enter your new password below.');
      this.isError.set(false);
    }
  }

  requestReset(): void {
    const trimmedEmail = this.email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      this.isError.set(true);
      this.statusMessage.set('Please enter a valid account email address.');
      return;
    }
    this.loading.set(true);
    this.statusMessage.set('');
    this.auth.forgotPassword(trimmedEmail).subscribe({
      next: (res) => {
        this.loading.set(false);
        if (res.resetTokenPreview) {
          this.resetTokenPreview.set(res.resetTokenPreview);
          this.tokenInput = res.resetTokenPreview;
          this.stepTwo.set(true);
          this.isError.set(false);
          this.statusMessage.set(res.message || 'Reset token generated.');
          this.toast.success(res.message);
        } else if (res.emailSent) {
          this.tokenInput = '';
          this.stepTwo.set(true);
          this.isError.set(false);
          const msg = res.message || 'Password reset instructions have been sent to your email.';
          this.statusMessage.set(msg);
          this.toast.success(msg);
        } else {
          this.isError.set(true);
          const msg =
            'No reset token was returned for that email. Verify the email is registered, or use a token manually.';
          this.statusMessage.set(msg);
          this.toast.error(res.message || msg);
        }
      },
      error: (err) => {
        this.loading.set(false);
        this.isError.set(true);
        const msg = err.error?.message || 'Could not process request.';
        this.statusMessage.set(msg);
        this.toast.error(msg);
      }
    });
  }

  confirmReset(): void {
    const trimmedToken = this.tokenInput.trim();
    if (!trimmedToken || this.newPassword.length < 6) {
      this.isError.set(true);
      this.statusMessage.set('Enter the reset token and a new password (min 6 characters).');
      return;
    }
    this.loading.set(true);
    this.statusMessage.set('');
    this.auth.resetPassword(trimmedToken, this.newPassword).subscribe({
      next: (res) => {
        this.loading.set(false);
        this.toast.success(res.message);
        this.router.navigate(['/auth/login']);
      },
      error: (err) => {
        this.loading.set(false);
        this.isError.set(true);
        const msg = err.error?.message || 'Reset failed.';
        this.statusMessage.set(msg);
        this.toast.error(msg);
      }
    });
  }
}

