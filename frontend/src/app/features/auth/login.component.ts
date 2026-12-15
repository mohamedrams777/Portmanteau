import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { RouterModule, Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { SocketService } from '../../core/services/socket.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  template: `
    <div class="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-brand-50/40 to-indigo-50 dark:from-slate-950 dark:via-slate-900 dark:to-indigo-950/40 p-4">
      <div class="w-full max-w-5xl grid md:grid-cols-2 surface-card overflow-hidden shadow-card">
        <!-- Brand Hero Panel -->
        <div class="hidden md:flex flex-col justify-between p-10 bg-gradient-to-br from-brand-600 via-indigo-600 to-violet-700 text-white">
          <div class="flex-1 flex flex-col items-center justify-center text-center px-2">
            <h1 class="text-4xl font-extrabold tracking-tight leading-tight">
              Portmanteau
            </h1>
            <p class="text-xl font-bold text-indigo-100 mt-3">
              "where Brand meet Creators"
            </p>
            <p class="text-indigo-100/90 mt-4 text-sm leading-relaxed max-w-sm">
              Discover vetted influencers and freelance specialists, launch ambassador programs, review sample reels, and collaborate in real-time private workspaces.
            </p>
          </div>

          <div class="space-y-3 bg-white/10 backdrop-blur-sm rounded-2xl p-4 border border-white/15">
            <p class="text-xs font-bold uppercase tracking-wider text-indigo-100">Quick Demo Accounts (Dev Seed)</p>
            <div class="grid grid-cols-2 gap-2 text-xs">
              <button type="button" (click)="fillDemo('brand@luminaaudio.dev')" class="text-left p-2 rounded-lg bg-white/10 hover:bg-white/20 transition">
                <div class="font-bold">Organization</div>
                <div class="text-indigo-100 truncate">Lumina Audio</div>
              </button>
              <button type="button" (click)="fillDemo('maya@creatorstudio.dev')" class="text-left p-2 rounded-lg bg-white/10 hover:bg-white/20 transition">
                <div class="font-bold">Influencer</div>
                <div class="text-indigo-100 truncate">Maya Lin</div>
              </button>
              <button type="button" (click)="fillDemo('alex@motioncraft.dev')" class="text-left p-2 rounded-lg bg-white/10 hover:bg-white/20 transition">
                <div class="font-bold">Freelancer</div>
                <div class="text-indigo-100 truncate">Alex Rivera</div>
              </button>
              <button type="button" (click)="fillDemo('admin@adbridge.dev')" class="text-left p-2 rounded-lg bg-white/10 hover:bg-white/20 transition">
                <div class="font-bold">Admin</div>
                <div class="text-indigo-100 truncate">Operations</div>
              </button>
            </div>
          </div>
        </div>

        <!-- Form Panel -->
        <div class="p-8 sm:p-10 flex flex-col justify-center">
          <div class="mb-6 text-center">
            <h2 class="text-2xl font-extrabold text-slate-900 dark:text-white">Welcome back</h2>
            <p class="text-sm text-slate-500 dark:text-slate-400 mt-1">Sign in to your workspace</p>
          </div>

          <form [formGroup]="form" (ngSubmit)="submit()" class="space-y-4">
            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">Email Address</label>
              <input type="email" formControlName="email" class="input-field" placeholder="you@company.com" />
              @if (form.get('email')?.touched && form.get('email')?.invalid) {
                <p class="text-xs text-rose-500 mt-1">Please enter a valid email address.</p>
              }
            </div>

            <div>
              <div class="flex items-center justify-between mb-1.5">
                <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300">Password</label>
                <a routerLink="/auth/forgot-password" class="text-xs font-semibold text-brand-600 hover:underline">Forgot password?</a>
              </div>
              <div class="relative">
                <input
                  [type]="showPassword() ? 'text' : 'password'"
                  formControlName="password"
                  class="input-field pr-11 text-slate-900 dark:text-slate-100 tracking-wide"
                  placeholder="Enter your password"
                />
                <button
                  type="button"
                  (click)="showPassword.set(!showPassword())"
                  [attr.aria-label]="showPassword() ? 'Hide password' : 'Show password'"
                  class="absolute inset-y-0 right-0 flex items-center px-3.5 text-slate-400 hover:text-brand-600 dark:hover:text-brand-400 focus:outline-none transition-colors"
                >
                  <span class="material-icons text-lg">
                    {{ showPassword() ? 'visibility_off' : 'visibility' }}
                  </span>
                </button>
              </div>
            </div>

            <button type="submit" [disabled]="loading() || form.invalid" class="btn-primary w-full py-3">
              @if (loading()) {
                <span class="material-icons animate-spin text-base">autorenew</span>
                <span>Signing in...</span>
              } @else {
                <span>Sign In</span>
              }
            </button>
          </form>

          <!-- Mobile demo helper -->
          <div class="md:hidden mt-5 pt-4 border-t border-slate-200 dark:border-slate-800">
            <p class="text-xs font-semibold text-slate-500 mb-2">Quick Demo Fill:</p>
            <div class="flex flex-wrap gap-2">
              <button type="button" (click)="fillDemo('brand@luminaaudio.dev')" class="btn-secondary text-xs py-1.5 px-2.5">Org</button>
              <button type="button" (click)="fillDemo('maya@creatorstudio.dev')" class="btn-secondary text-xs py-1.5 px-2.5">Influencer</button>
              <button type="button" (click)="fillDemo('alex@motioncraft.dev')" class="btn-secondary text-xs py-1.5 px-2.5">Freelancer</button>
              <button type="button" (click)="fillDemo('admin@adbridge.dev')" class="btn-secondary text-xs py-1.5 px-2.5">Admin</button>
            </div>
          </div>

          <p class="text-sm text-center text-slate-500 dark:text-slate-400 mt-6">
            New to Portmanteau?
            <a routerLink="/auth/register" class="font-semibold text-brand-600 hover:underline">Create an account</a>
          </p>
        </div>
      </div>
    </div>
  `
})
export class LoginComponent {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private toast = inject(ToastService);
  private socket = inject(SocketService);
  private router = inject(Router);

  loading = signal(false);
  showPassword = signal(false);

  form = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]]
  });

  fillDemo(email: string): void {
    this.form.patchValue({ email, password: 'Password123!' });
  }

  submit(): void {
    if (this.form.invalid) return;
    this.loading.set(true);
    this.auth.login(this.form.value as { email: string; password: string }).subscribe({
      next: (res) => {
        this.loading.set(false);
        this.socket.connect();
        this.toast.success(`Welcome back, ${res.user.fullName}!`);
        this.router.navigate([this.auth.getDefaultDashboardRoute(res.user.role)]);
      },
      error: (err) => {
        this.loading.set(false);
        this.toast.error(err.error?.message || 'Sign in failed.');
      }
    });
  }
}

