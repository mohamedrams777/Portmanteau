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
  selector: 'app-organization-profile',
  standalone: true,
  imports: [CommonModule, RouterModule, AvatarComponent, StatusBadgeComponent, LoadingSkeletonComponent],
  template: `
    @if (loading()) {
      <app-loading-skeleton [count]="2" />
    } @else {
      @if (org(); as o) {
      <div class="space-y-6">
        <!-- Cover + Identity Card -->
        <div class="surface-card overflow-hidden">
          <div class="h-44 sm:h-56 bg-gradient-to-r from-brand-600 to-indigo-700 relative">
            @if (o.coverImageUrl) {
              <img [src]="o.coverImageUrl" [alt]="o.name" class="w-full h-full object-cover" />
            }
          </div>
          <div class="px-6 pb-6">
            <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4 -mt-12 relative z-10">
              <div class="flex items-end gap-4">
                <app-avatar [src]="o.logoUrl || o.user?.avatarUrl || ''" [name]="o.name" [size]="88" [verified]="o.isVerified" />
                <div class="pb-1">
                  <div class="flex items-center gap-2 flex-wrap">
                    <h1 class="text-2xl font-extrabold text-slate-900 dark:text-white">{{ o.name }}</h1>
                    <app-status-badge [status]="o.verificationStatus" />
                  </div>
                  <p class="text-sm font-medium text-brand-600 dark:text-brand-400">{{ o.industry }} • {{ o.businessCategory }}</p>
                  <p class="text-xs text-slate-500 mt-0.5">{{ o.location || 'Global' }} • {{ o.user?.followersCount || 0 }} followers</p>
                </div>
              </div>

              <div class="flex gap-2.5">
                @if (auth.currentUser()?._id !== o.user?._id) {
                  <button type="button" (click)="toggleFollow()" class="btn-secondary text-xs">
                    {{ isFollowing() ? 'Following' : '+ Follow Brand' }}
                  </button>
                  <button type="button" (click)="messageBrand()" class="btn-primary text-xs">
                    Message Organization
                  </button>
                } @else {
                  <a routerLink="/profile" class="btn-primary text-xs">Edit Brand Profile</a>
                }
              </div>
            </div>

            <p class="text-sm text-slate-700 dark:text-slate-300 mt-5 leading-relaxed">{{ o.description || o.tagline }}</p>

            <div class="flex flex-wrap gap-4 mt-4 text-xs text-slate-500">
              @if (o.website) {
                <a [href]="o.website" target="_blank" class="inline-flex items-center gap-1 text-brand-600 hover:underline">
                  <span class="material-icons text-sm">language</span>
                  <span>{{ o.website }}</span>
                </a>
              }
              @if (o.contactEmail) {
                <span class="inline-flex items-center gap-1">
                  <span class="material-icons text-sm">email</span>
                  <span>{{ o.contactEmail }}</span>
                </span>
              }
            </div>
          </div>
        </div>

        <!-- Tabs / Sections -->
        <div class="grid lg:grid-cols-12 gap-6">
          <div class="lg:col-span-8 space-y-6">
            <!-- Active Campaigns -->
            <div class="surface-card p-6 space-y-4">
              <h2 class="text-lg font-extrabold">Active Advertising Campaigns ({{ activeCampaigns().length }})</h2>
              @if (activeCampaigns().length === 0) {
                <p class="text-sm text-slate-500">No open campaigns at this moment.</p>
              } @else {
                <div class="grid sm:grid-cols-2 gap-4">
                  @for (c of activeCampaigns(); track c._id) {
                    <a [routerLink]="['/campaigns', c._id]" class="p-4 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-brand-400 transition-colors">
                      <app-status-badge [status]="c.collaborationType" [label]="c.collaborationType === 'brand_ambassador' ? 'Ambassador' : 'Collaborator'" />
                      <h3 class="font-bold text-sm mt-2">{{ c.title }}</h3>
                      <p class="text-xs text-emerald-600 font-bold mt-1">
                        {{ c.budget?.currency }} {{ c.budget?.min | number }} – {{ c.budget?.max | number }}
                      </p>
                    </a>
                  }
                </div>
              }
            </div>

            <!-- Products & Services -->
            @if (o.productsAndServices?.length) {
              <div class="surface-card p-6 space-y-4">
                <h2 class="text-lg font-extrabold">Products &amp; Services</h2>
                <div class="grid sm:grid-cols-2 gap-4">
                  @for (prod of o.productsAndServices; track prod._id) {
                    <div class="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                      @if (prod.imageUrl) {
                        <img [src]="prod.imageUrl" [alt]="prod.name" class="h-36 w-full object-cover" />
                      }
                      <div class="p-3.5">
                        <span class="text-[11px] font-semibold text-brand-600">{{ prod.category }}</span>
                        <h3 class="font-bold text-sm mt-0.5">{{ prod.name }}</h3>
                        <p class="text-xs text-slate-500 mt-1">{{ prod.description }}</p>
                      </div>
                    </div>
                  }
                </div>
              </div>
            }

            <!-- Organization Posts -->
            @if (posts().length) {
              <div class="surface-card p-6 space-y-4">
                <h2 class="text-lg font-extrabold">Recent Updates</h2>
                @for (post of posts(); track post._id) {
                  <div class="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/70 dark:border-slate-800">
                    @if (post.title) {
                      <h3 class="font-bold text-sm">{{ post.title }}</h3>
                    }
                    <p class="text-sm text-slate-700 dark:text-slate-300 mt-1">{{ post.content }}</p>
                    <p class="text-[11px] text-slate-400 mt-2">{{ post.createdAt | date: 'mediumDate' }} • {{ post.likesCount }} likes</p>
                  </div>
                }
              </div>
            }
          </div>

          <!-- Brand Ambassadors & Collaborators -->
          <div class="lg:col-span-4 space-y-5">
            <div class="surface-card p-5 space-y-3">
              <h3 class="font-bold text-sm">Brand Ambassadors ({{ ambassadors().length }})</h3>
              @if (ambassadors().length === 0) {
                <p class="text-xs text-slate-500">No active brand ambassadors yet.</p>
              } @else {
                @for (amb of ambassadors(); track amb._id) {
                  <a [routerLink]="['/creators', amb.creatorUser?._id]" class="flex items-center gap-3 p-2 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800">
                    <app-avatar [src]="amb.creatorUser?.avatarUrl || ''" [name]="amb.creatorUser?.fullName || 'Creator'" [size]="36" [verified]="!!amb.creatorUser?.isVerified" />
                    <div class="min-w-0">
                      <p class="text-sm font-bold truncate">{{ amb.creatorUser?.fullName }}</p>
                      <p class="text-xs text-slate-500 truncate">{{ amb.title }}</p>
                    </div>
                  </a>
                }
              }
            </div>

            <div class="surface-card p-5 space-y-3">
              <h3 class="font-bold text-sm">Previous Campaigns ({{ previousCampaigns().length }})</h3>
              @if (previousCampaigns().length === 0) {
                <p class="text-xs text-slate-500">No completed campaigns yet.</p>
              } @else {
                @for (pc of previousCampaigns(); track pc._id) {
                  <div class="text-xs p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950">
                    <p class="font-bold">{{ pc.title }}</p>
                    <p class="text-slate-500">{{ pc.category }}</p>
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
export class OrganizationProfileComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private api = inject(ApiService);
  private toast = inject(ToastService);
  private router = inject(Router);
  auth = inject(AuthService);

  loading = signal(true);
  org = signal<any>(null);
  activeCampaigns = signal<any[]>([]);
  previousCampaigns = signal<any[]>([]);
  ambassadors = signal<any[]>([]);
  posts = signal<any[]>([]);
  isFollowing = signal(false);

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) return;
    this.api.getOrganization(id).subscribe({
      next: (res) => {
        this.org.set(res.data.organization);
        this.activeCampaigns.set(res.data.activeCampaigns || []);
        this.previousCampaigns.set(res.data.previousCampaigns || []);
        this.ambassadors.set(res.data.brandAmbassadors || []);
        this.posts.set(res.data.posts || []);
        this.isFollowing.set(res.data.isFollowing);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.toast.error('Organization not found.');
      }
    });
  }

  toggleFollow(): void {
    const userId = this.org()?.user?._id;
    if (!userId) return;
    this.api.toggleFollow(userId).subscribe({
      next: (res) => {
        this.isFollowing.set(res.data.following);
        this.org.update((o) => ({ ...o, user: { ...o.user, followersCount: res.data.followersCount } }));
      },
      error: () => this.toast.error('Unable to follow.')
    });
  }

  messageBrand(): void {
    const userId = this.org()?.user?._id;
    if (!userId) return;
    this.api.createOrGetConversation({ participantId: userId }).subscribe({
      next: (res) => this.router.navigate(['/messages'], { queryParams: { c: res.data._id } }),
      error: () => this.toast.error('Unable to open chat.')
    });
  }
}

