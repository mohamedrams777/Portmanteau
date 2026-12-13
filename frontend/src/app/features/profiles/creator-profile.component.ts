import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterModule, Router } from '@angular/router';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { AvatarComponent } from '../../shared/components/avatar.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';
import { LoadingSkeletonComponent } from '../../shared/components/loading-skeleton.component';

@Component({
  selector: 'app-creator-profile',
  standalone: true,
  imports: [CommonModule, RouterModule, AvatarComponent, StatusBadgeComponent, LoadingSkeletonComponent],
  template: `
    @if (loading()) {
      <app-loading-skeleton [count]="2" />
    } @else {
      @if (profile(); as p) {
      <div class="space-y-6">
        <!-- Header Card -->
        <div class="surface-card overflow-hidden">
          <div class="h-44 sm:h-52 bg-gradient-to-r from-indigo-600 via-brand-600 to-purple-600 relative">
            @if (p.user?.coverImageUrl) {
              <img [src]="p.user.coverImageUrl" [alt]="p.displayName" class="w-full h-full object-cover" />
            }
          </div>
          <div class="px-6 pb-6">
            <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4 -mt-12 relative z-10">
              <div class="flex items-end gap-4">
                <app-avatar [src]="p.user?.avatarUrl || ''" [name]="p.displayName" [size]="88" [verified]="!!p.user?.isVerified" />
                <div class="pb-1">
                  <div class="flex items-center gap-2 flex-wrap">
                    <h1 class="text-2xl font-extrabold">{{ p.displayName }}</h1>
                    <app-status-badge [status]="p.creatorType" />
                  </div>
                  <p class="text-sm font-medium text-brand-600 dark:text-brand-400">{{ p.headline }}</p>
                  <p class="text-xs text-slate-500 mt-0.5">
                    {{ p.location || 'Remote' }} • {{ p.experienceYears }} yrs experience • ★ {{ p.ratingAverage || 'New' }}
                    • {{ p.user?.followersCount || 0 }} followers
                  </p>
                </div>
              </div>
              <div class="flex gap-2.5">
                @if (auth.currentUser()?._id !== p.user?._id) {
                  <button type="button" (click)="toggleFollow()" class="btn-secondary text-xs">
                    {{ isFollowing() ? 'Following' : '+ Follow' }}
                  </button>
                  <button type="button" (click)="messageCreator()" class="btn-primary text-xs">
                    Message Creator
                  </button>
                } @else {
                  <a routerLink="/profile" class="btn-primary text-xs">Edit My Profile</a>
                }
              </div>
            </div>

            <p class="text-sm text-slate-700 dark:text-slate-300 mt-5 leading-relaxed">{{ p.bio }}</p>

            @if (p.skills?.length) {
              <div class="flex flex-wrap gap-2 mt-4">
                @for (skill of p.skills; track skill) {
                  <span class="px-3 py-1 rounded-full text-xs font-semibold bg-brand-50 dark:bg-brand-950/60 text-brand-700 dark:text-brand-300">
                    {{ skill }}
                  </span>
                }
              </div>
            }
          </div>
        </div>

        <!-- Connected Social Media Analytics -->
        <div class="surface-card p-6 space-y-4">
          <div class="flex items-center justify-between flex-wrap gap-2">
            <div>
              <h2 class="text-lg font-extrabold">Connected Social Media Channels</h2>
              <p class="text-xs text-slate-500">
                Metrics come exclusively from official APIs or clearly marked development demo samples.
              </p>
            </div>
          </div>

          @if (socialAccounts().length === 0) {
            <p class="text-sm text-slate-500">No social media channels connected yet.</p>
          } @else {
            <div class="grid md:grid-cols-3 gap-4">
              @for (sa of socialAccounts(); track sa._id) {
                <div class="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
                  <div class="flex items-center justify-between">
                    <span class="font-bold text-sm capitalize">{{ sa.platform }}</span>
                    <app-status-badge
                      [status]="sa.verificationStatus"
                      [label]="sa.isDemoData ? 'Demo Sample Data' : sa.verificationStatus"
                    />
                  </div>
                  <a [href]="sa.profileUrl" target="_blank" class="text-xs text-brand-600 hover:underline block truncate">
                    &#64;{{ sa.handle }} ↗
                  </a>

                  @if (sa.metrics?.followersOrSubscribers !== null && sa.metrics?.followersOrSubscribers !== undefined) {
                    <div class="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                      <div>
                        <p class="text-slate-500">Audience</p>
                        <p class="font-extrabold text-sm">{{ sa.metrics.followersOrSubscribers | number }}</p>
                      </div>
                      <div>
                        <p class="text-slate-500">Engagement</p>
                        <p class="font-extrabold text-sm">{{ sa.metrics.engagementRate ?? '—' }}%</p>
                      </div>
                      <div>
                        <p class="text-slate-500">Total Views</p>
                        <p class="font-bold">{{ (sa.metrics.totalViews || 0) | number }}</p>
                      </div>
                      <div>
                        <p class="text-slate-500">Avg Likes</p>
                        <p class="font-bold">{{ (sa.metrics.averageLikes || 0) | number }}</p>
                      </div>
                    </div>
                  } @else {
                    <p class="text-xs text-slate-500 italic">Official API sync pending — profile link verified by user.</p>
                  }
                </div>
              }
            </div>
          }
        </div>

        <!-- Sample Ad Videos & Advertising Portfolio -->
        <div class="grid lg:grid-cols-12 gap-6">
          <div class="lg:col-span-7 space-y-6">
            @if (p.sampleAdVideos?.length) {
              <div class="surface-card p-6 space-y-4">
                <h2 class="text-lg font-extrabold">Sample Advertisement Videos</h2>
                @for (vid of p.sampleAdVideos; track vid._id) {
                  <div class="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800">
                    <video [src]="vid.url" [poster]="vid.thumbnailUrl || ''" controls class="w-full max-h-72 bg-black"></video>
                    <div class="p-4">
                      <h3 class="font-bold text-sm">{{ vid.title }}</h3>
                      <p class="text-xs text-slate-500 mt-0.5">{{ vid.brandName }} • {{ vid.duration }}</p>
                      <p class="text-xs text-slate-600 dark:text-slate-300 mt-1">{{ vid.description }}</p>
                    </div>
                  </div>
                }
              </div>
            }

            <div class="surface-card p-6 space-y-4">
              <h2 class="text-lg font-extrabold">Advertising Portfolio &amp; Past Campaigns</h2>
              @if (!p.portfolioItems?.length) {
                <p class="text-sm text-slate-500">No portfolio showcases added yet.</p>
              } @else {
                <div class="grid sm:grid-cols-2 gap-4">
                  @for (item of p.portfolioItems; track item._id) {
                    <div class="rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                      @if (item.mediaUrl) {
                        <img [src]="item.mediaUrl" [alt]="item.title" class="h-40 w-full object-cover" />
                      }
                      <div class="p-4 space-y-1">
                        <span class="text-[11px] font-bold text-brand-600">{{ item.brandName }}</span>
                        <h3 class="font-bold text-sm">{{ item.title }}</h3>
                        <p class="text-xs text-slate-500">{{ item.description }}</p>
                        @if (item.campaignResult) {
                          <p class="text-xs font-semibold text-emerald-600 dark:text-emerald-400 pt-1">{{ item.campaignResult }}</p>
                        }
                      </div>
                    </div>
                  }
                </div>
              }
            </div>
          </div>

          <!-- Professional Resume & Reviews -->
          <div class="lg:col-span-5 space-y-6">
            <div class="surface-card p-6 space-y-4">
              <h2 class="text-lg font-extrabold">Professional Resume</h2>
              @if (p.resume?.summary) {
                <p class="text-sm text-slate-600 dark:text-slate-300">{{ p.resume.summary }}</p>
              }

              @if (p.resume?.experience?.length) {
                <div class="space-y-2.5 pt-2">
                  <h3 class="text-xs font-bold uppercase tracking-wider text-slate-500">Experience</h3>
                  @for (exp of p.resume.experience; track exp.role) {
                    <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 text-xs">
                      <p class="font-bold">{{ exp.role }} • {{ exp.company }}</p>
                      <p class="text-slate-400">{{ exp.duration }}</p>
                      <p class="text-slate-600 dark:text-slate-300 mt-1">{{ exp.description }}</p>
                    </div>
                  }
                </div>
              }

              @if (p.resume?.previousCollaborations?.length) {
                <div class="space-y-2.5 pt-2">
                  <h3 class="text-xs font-bold uppercase tracking-wider text-slate-500">Brand Collaborations</h3>
                  @for (collab of p.resume.previousCollaborations; track collab.brandName) {
                    <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 text-xs">
                      <p class="font-bold">{{ collab.brandName }} — {{ collab.campaignTitle }}</p>
                      <p class="text-slate-500">{{ collab.role }} ({{ collab.year }})</p>
                      <p class="text-emerald-600 dark:text-emerald-400 mt-1">{{ collab.outcome }}</p>
                    </div>
                  }
                </div>
              }

              @if (p.resume?.education?.length) {
                <div class="space-y-1.5 pt-2 text-xs">
                  <h3 class="font-bold uppercase tracking-wider text-slate-500">Education</h3>
                  @for (edu of p.resume.education; track edu.degree) {
                    <p><strong>{{ edu.degree }}</strong> — {{ edu.institution }} ({{ edu.year }})</p>
                  }
                </div>
              }
            </div>

            <div class="surface-card p-6 space-y-3">
              <h2 class="text-base font-extrabold">Partner Reviews ({{ reviews().length }})</h2>
              @if (reviews().length === 0) {
                <p class="text-xs text-slate-500">No collaboration reviews yet.</p>
              } @else {
                @for (rev of reviews(); track rev._id) {
                  <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 text-xs space-y-1">
                    <div class="flex items-center justify-between">
                      <span class="font-bold">{{ rev.reviewer?.fullName }}</span>
                      <span class="text-amber-500 font-bold">★ {{ rev.rating }}/5</span>
                    </div>
                    <p class="text-slate-600 dark:text-slate-300">{{ rev.comment }}</p>
                  </div>
                }
              }
            </div>
          </div>
        </div>
      </div>
    }
    }
  `
})
export class CreatorProfileComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private api = inject(ApiService);
  private toast = inject(ToastService);
  private router = inject(Router);
  auth = inject(AuthService);

  loading = signal(true);
  profile = signal<any>(null);
  socialAccounts = signal<any[]>([]);
  reviews = signal<any[]>([]);
  isFollowing = signal(false);

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) return;
    this.api.getCreator(id).subscribe({
      next: (res) => {
        this.profile.set(res.data.profile);
        this.socialAccounts.set(res.data.socialAccounts || []);
        this.reviews.set(res.data.reviews || []);
        this.isFollowing.set(res.data.isFollowing);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.toast.error('Creator profile not found.');
      }
    });
  }

  toggleFollow(): void {
    const uid = this.profile()?.user?._id;
    if (!uid) return;
    this.api.toggleFollow(uid).subscribe({
      next: (res) => {
        this.isFollowing.set(res.data.following);
        this.profile.update((p) => ({ ...p, user: { ...p.user, followersCount: res.data.followersCount } }));
      },
      error: () => this.toast.error('Could not update follow status.')
    });
  }

  messageCreator(): void {
    const uid = this.profile()?.user?._id;
    if (!uid) return;
    this.api.createOrGetConversation({ participantId: uid }).subscribe({
      next: (res) => this.router.navigate(['/messages'], { queryParams: { c: res.data._id } }),
      error: () => this.toast.error('Unable to open chat.')
    });
  }
}

