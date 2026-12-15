import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { RouterModule, Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { SocketService } from '../../core/services/socket.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  template: `
    <div class="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-brand-50/40 to-indigo-50 dark:from-slate-950 dark:via-slate-900 dark:to-indigo-950/40 p-4 py-10">
      <div class="w-full max-w-2xl surface-card p-8 sm:p-10 shadow-card">
        <div class="text-center mb-8">
          <div class="inline-flex items-center gap-2 text-brand-600 dark:text-brand-400 font-extrabold text-xl">
            <span class="material-icons">hub</span>
            <span>Portmanteau</span>
          </div>
          <p class="text-xs font-semibold text-brand-600/80 dark:text-brand-400/80 mt-0.5">"where Brand meet Creators"</p>
          <h1 class="text-2xl font-extrabold text-slate-900 dark:text-white mt-2">Create your professional account</h1>
          <p class="text-sm text-slate-500 dark:text-slate-400 mt-1">Choose how you collaborate on the platform</p>
        </div>

        <form [formGroup]="form" (ngSubmit)="submit()" class="space-y-5">
          <!-- Role Selector -->
          <div class="grid sm:grid-cols-3 gap-3">
            @for (opt of roleOptions; track opt.value) {
              <button
                type="button"
                (click)="form.patchValue({ role: opt.value })"
                class="text-left p-4 rounded-2xl border-2 transition-all"
                [ngClass]="
                  form.value.role === opt.value
                    ? 'border-brand-600 bg-brand-50/60 dark:bg-brand-950/40'
                    : 'border-slate-200 dark:border-slate-800 hover:border-slate-300'
                "
              >
                <span class="material-icons text-2xl text-brand-600 dark:text-brand-400">{{ opt.icon }}</span>
                <p class="font-bold text-sm mt-2">{{ opt.label }}</p>
                <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{{ opt.desc }}</p>
              </button>
            }
          </div>

          <div class="grid sm:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                {{ form.value.role === 'organization' ? 'Contact Person / Brand Name' : 'Full Name' }}
              </label>
              <input type="text" formControlName="fullName" class="input-field" placeholder="e.g. Jordan Vance" />
            </div>

            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">Email Address</label>
              <input type="email" formControlName="email" class="input-field" placeholder="you@domain.com" />
            </div>
          </div>

          @if (form.value.role === 'organization') {
            <div class="grid sm:grid-cols-2 gap-4">
              <div>
                <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">Organization / Brand Name</label>
                <input type="text" formControlName="organizationName" class="input-field" placeholder="e.g. Lumina Audio" />
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">Industry</label>
                <input type="text" formControlName="industry" class="input-field" placeholder="e.g. Consumer Tech, Retail" />
              </div>
            </div>
          } @else {
            <div class="grid sm:grid-cols-2 gap-4">
              <div>
                <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">Professional Headline</label>
                <input
                  type="text"
                  formControlName="headline"
                  class="input-field"
                  placeholder="e.g. Tech Reviewer & Video Storyteller"
                />
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">Location</label>
                <input type="text" formControlName="location" class="input-field" placeholder="e.g. Austin, TX" />
              </div>
            </div>
          }

          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">Password (min 6 characters)</label>
            <input type="password" formControlName="password" class="input-field" placeholder="Create a strong password" />
          </div>

          <button type="submit" [disabled]="loading() || form.invalid" class="btn-primary w-full py-3">
            @if (loading()) {
              <span class="material-icons animate-spin text-base">autorenew</span>
              <span>Creating account...</span>
            } @else {
              <span>Create Account &amp; Enter Dashboard</span>
            }
          </button>
        </form>

        <p class="text-sm text-center text-slate-500 dark:text-slate-400 mt-6">
          Already have an account?
          <a routerLink="/auth/login" class="font-semibold text-brand-600 hover:underline">Sign in</a>
        </p>
      </div>
    </div>
  `
})
export class RegisterComponent {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private toast = inject(ToastService);
  private socket = inject(SocketService);
  private router = inject(Router);

  loading = signal(false);

  roleOptions = [
    {
      value: 'organization',
      label: 'Organization',
      icon: 'business',
      desc: 'Publish campaigns & recruit talent'
    },
    {
      value: 'influencer',
      label: 'Influencer',
      icon: 'campaign',
      desc: 'Showcase reach & join brand deals'
    },
    {
      value: 'freelancer',
      label: 'Freelancer',
      icon: 'design_services',
      desc: 'Offer video, design & marketing'
    }
  ];

  form = this.fb.group({
    role: ['influencer', Validators.required],
    fullName: ['', [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
    organizationName: [''],
    industry: [''],
    headline: [''],
    location: ['']
  });

  submit(): void {
    if (this.form.invalid) return;
    this.loading.set(true);
    this.auth.register(this.form.value).subscribe({
      next: (res) => {
        this.loading.set(false);
        this.socket.connect();
        this.toast.success('Welcome to Portmanteau! Your workspace is ready.');
        if (res.emailVerificationPreviewToken) {
          this.toast.info(`Verification token ready in Settings.`);
        }
        this.router.navigate([this.auth.getDefaultDashboardRoute(res.user.role)]);
      },
      error: (err) => {
        this.loading.set(false);
        this.toast.error(err.error?.message || 'Registration failed.');
      }
    });
  }
}

