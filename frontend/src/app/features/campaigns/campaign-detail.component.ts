import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { AvatarComponent } from '../../shared/components/avatar.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';
import { LoadingSkeletonComponent } from '../../shared/components/loading-skeleton.component';

@Component({
  selector: 'app-campaign-detail',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterModule,
    AvatarComponent,
    StatusBadgeComponent,
    LoadingSkeletonComponent
  ],
  template: `
    @if (loading()) {
      <app-loading-skeleton [count]="2" />
    } @else {
      @if (campaign(); as camp) {
      <div class="grid lg:grid-cols-12 gap-6">
        <div class="lg:col-span-8 space-y-6">
          <div class="surface-card overflow-hidden">
            @if (camp.media?.length) {
              <img [src]="camp.media[0].url" [alt]="camp.title" class="w-full max-h-80 object-cover" />
            }
            <div class="p-6 space-y-4">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div class="flex items-center gap-2">
                  <app-status-badge
                    [status]="camp.collaborationType"
                    [label]="camp.collaborationType === 'brand_ambassador' ? 'Brand Ambassador' : 'Brand Collaborator'"
                  />
                  <app-status-badge [status]="camp.status" />
                </div>
                <span class="text-sm font-extrabold text-emerald-600 dark:text-emerald-400">
                  {{ camp.budget?.currency }} {{ camp.budget?.min | number }} – {{ camp.budget?.max | number }}
                  ({{ camp.budget?.compensationType }})
                </span>
              </div>

              <h1 class="text-2xl font-extrabold text-slate-900 dark:text-white">{{ camp.title }}</h1>

              <a [routerLink]="['/organizations', camp.organization?._id]" class="inline-flex items-center gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/60 dark:border-slate-800">
                <app-avatar [src]="camp.organization?.logoUrl || ''" [name]="camp.organization?.name || 'Brand'" [size]="40" [verified]="!!camp.organization?.isVerified" />
                <div>
                  <p class="font-bold text-sm">{{ camp.organization?.name }}</p>
                  <p class="text-xs text-slate-500">{{ camp.organization?.industry }} • {{ camp.location }}</p>
                </div>
              </a>

              <div>
                <h2 class="text-sm font-bold uppercase tracking-wider text-slate-500 mb-2">Campaign Overview</h2>
                <p class="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                  {{ camp.description }}
                </p>
              </div>

              @if (camp.requirements) {
                <div>
                  <h2 class="text-sm font-bold uppercase tracking-wider text-slate-500 mb-2">Requirements</h2>
                  <p class="text-sm text-slate-700 dark:text-slate-300">{{ camp.requirements }}</p>
                </div>
              }

              @if (camp.deliverables?.length) {
                <div>
                  <h2 class="text-sm font-bold uppercase tracking-wider text-slate-500 mb-2">Expected Deliverables</h2>
                  <ul class="space-y-1.5">
                    @for (deliv of camp.deliverables; track deliv) {
                      <li class="flex items-center gap-2 text-sm">
                        <span class="material-icons text-base text-brand-600">check_circle_outline</span>
                        <span>{{ deliv }}</span>
                      </li>
                    }
                  </ul>
                </div>
              }

              <div class="grid sm:grid-cols-3 gap-3 pt-2 text-xs">
                <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/70 dark:border-slate-800">
                  <p class="text-slate-500">Min Followers</p>
                  <p class="font-bold text-sm mt-0.5">{{ camp.minFollowers | number }}</p>
                </div>
                <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/70 dark:border-slate-800">
                  <p class="text-slate-500">Min Engagement</p>
                  <p class="font-bold text-sm mt-0.5">{{ camp.minEngagementRate }}%</p>
                </div>
                <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/70 dark:border-slate-800">
                  <p class="text-slate-500">Duration</p>
                  <p class="font-bold text-sm mt-0.5">{{ camp.duration }}</p>
                </div>
              </div>
            </div>
          </div>

          <!-- Organization Recommendations Panel -->
          @if (recommendedCreators().length) {
            <div class="surface-card p-6 space-y-4">
              <div>
                <h2 class="text-base font-extrabold">Smart Creator Recommendations</h2>
                <p class="text-xs text-slate-500">
                  Ranked by multi-factor relevance (niche, skills, engagement quality, track record, budget)
                </p>
              </div>
              <div class="grid sm:grid-cols-2 gap-4">
                @for (rec of recommendedCreators(); track rec.creator._id) {
                  <div class="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
                    <div class="flex items-center justify-between gap-2">
                      <div class="flex items-center gap-2.5 min-w-0">
                        <app-avatar [src]="rec.creator.user?.avatarUrl || ''" [name]="rec.creator.displayName" [size]="40" [verified]="!!rec.creator.user?.isVerified" />
                        <div class="min-w-0">
                          <p class="font-bold text-sm truncate">{{ rec.creator.displayName }}</p>
                          <p class="text-xs text-slate-500 capitalize">{{ rec.creator.creatorType }}</p>
                        </div>
                      </div>
                      <span class="px-2.5 py-1 rounded-lg bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 text-xs font-extrabold">
                        {{ rec.matchScore }}% Match
                      </span>
                    </div>
                    <div class="flex flex-wrap gap-1">
                      @for (reason of rec.matchReasons; track reason) {
                        <span class="text-[11px] px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800">{{ reason }}</span>
                      }
                    </div>
                    <div class="flex gap-2">
                      <a [routerLink]="['/creators', rec.creator.user._id]" class="btn-outline text-xs py-1.5 px-3 flex-1">Profile</a>
                      <button type="button" (click)="invite(rec.creator.user._id)" class="btn-primary text-xs py-1.5 px-3 flex-1">Invite</button>
                    </div>
                  </div>
                }
              </div>
            </div>
          }
        </div>

        <!-- Right Action / Application Form -->
        <div class="lg:col-span-4 space-y-5">
          @if (auth.userRole() === 'influencer' || auth.userRole() === 'freelancer') {
            <div class="surface-card p-6 space-y-4 sticky top-20">
              @if (myApplication(); as app) {
                <div class="space-y-3">
                  <div class="flex items-center justify-between">
                    <h3 class="font-bold text-base">Your Application</h3>
                    <app-status-badge [status]="app.status" />
                  </div>
                  <p class="text-xs text-slate-500">Submitted {{ app.createdAt | date: 'medium' }}</p>
                  <p class="text-sm text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-950 p-3 rounded-xl">
                    {{ app.coverMessage }}
                  </p>
                  <a routerLink="/applications" class="btn-primary w-full text-xs">Track in Applications</a>
                </div>
              } @else {
                <h3 class="font-extrabold text-lg">Apply for this Opportunity</h3>
                <form [formGroup]="applyForm" (ngSubmit)="submitApplication()" class="space-y-3.5">
                  <div>
                    <label class="block text-xs font-semibold mb-1">Personalized Proposal</label>
                    <textarea
                      formControlName="coverMessage"
                      rows="4"
                      class="input-field"
                      placeholder="Explain why your audience, skills, or portfolio fit this campaign..."
                    ></textarea>
                  </div>
                  <div>
                    <label class="block text-xs font-semibold mb-1">Expected Compensation ({{ camp.budget?.currency || 'USD' }})</label>
                    <input type="number" formControlName="expectedAmount" class="input-field" placeholder="e.g. 1500" />
                  </div>
                  <div>
                    <label class="block text-xs font-semibold mb-1">Sample Ad Video URL (optional)</label>
                    <input type="url" formControlName="sampleVideoUrl" class="input-field" placeholder="https://..." />
                  </div>
                  <div>
                    <label class="block text-xs font-semibold mb-1">Resume / Media Kit URL (optional)</label>
                    <input type="url" formControlName="resumeUrl" class="input-field" placeholder="https://..." />
                  </div>
                  <button type="submit" [disabled]="submitting() || applyForm.invalid" class="btn-primary w-full py-2.5">
                    {{ submitting() ? 'Submitting...' : 'Submit Application' }}
                  </button>
                </form>
              }
            </div>
          } @else {
            <div class="surface-card p-6 space-y-3">
              <h3 class="font-bold text-base">Campaign Summary</h3>
              <p class="text-xs text-slate-500">
                Required Skills: {{ camp.requiredSkills?.join(', ') || 'Open' }}
              </p>
              <p class="text-xs text-slate-500">
                Applications Received: <strong class="text-slate-900 dark:text-white">{{ camp.applicationsCount }}</strong>
              </p>
              @if (auth.currentUser()?._id === camp.createdBy) {
                <a routerLink="/applications" class="btn-primary w-full text-xs">Review Applicants</a>
              }
            </div>
          }
        </div>
      </div>
    }
    }
  `
})
export class CampaignDetailComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private api = inject(ApiService);
  private fb = inject(FormBuilder);
  private toast = inject(ToastService);
  auth = inject(AuthService);

  loading = signal(true);
  submitting = signal(false);
  campaign = signal<any>(null);
  myApplication = signal<any>(null);
  recommendedCreators = signal<any[]>([]);

  applyForm = this.fb.group({
    coverMessage: ['', [Validators.required, Validators.minLength(10)]],
    expectedAmount: [1500],
    sampleVideoUrl: [''],
    resumeUrl: ['']
  });

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) return;
    this.api.getCampaign(id).subscribe({
      next: (res) => {
        this.campaign.set(res.data.campaign);
        this.myApplication.set(res.data.myApplication);
        this.recommendedCreators.set(res.data.recommendedCreators || []);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.toast.error('Campaign not found.');
      }
    });
  }

  submitApplication(): void {
    if (this.applyForm.invalid || !this.campaign()) return;
    this.submitting.set(true);
    const val = this.applyForm.value;
    this.api
      .applyToCampaign({
        campaignId: this.campaign()._id,
        coverMessage: val.coverMessage,
        expectedCompensation: { amount: Number(val.expectedAmount) || 0, currency: 'USD' },
        sampleVideoUrl: val.sampleVideoUrl || '',
        resumeUrl: val.resumeUrl || ''
      })
      .subscribe({
        next: (res) => {
          this.submitting.set(false);
          this.myApplication.set(res.data);
          this.toast.success('Application submitted!');
        },
        error: (err) => {
          this.submitting.set(false);
          this.toast.error(err.error?.message || 'Could not submit application.');
        }
      });
  }

  invite(creatorUserId: string): void {
    if (!this.campaign()) return;
    this.api
      .inviteCreator({
        campaignId: this.campaign()._id,
        creatorUserId,
        coverMessage: `We would love to invite you to collaborate on "${this.campaign().title}".`
      })
      .subscribe({
        next: () => this.toast.success('Collaboration invitation sent!'),
        error: (err) => this.toast.error(err.error?.message || 'Could not send invitation.')
      });
  }
}

