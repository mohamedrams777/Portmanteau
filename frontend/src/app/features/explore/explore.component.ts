import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule, ActivatedRoute, Router } from '@angular/router';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { AvatarComponent } from '../../shared/components/avatar.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';
import { LoadingSkeletonComponent } from '../../shared/components/loading-skeleton.component';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';

@Component({
  selector: 'app-explore',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterModule,
    AvatarComponent,
    StatusBadgeComponent,
    LoadingSkeletonComponent,
    EmptyStateComponent
  ],
  template: `
    <div class="space-y-6">
      <!-- Header & Tabs -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 class="text-2xl font-extrabold text-slate-900 dark:text-white">Explore Network</h1>
          <p class="text-sm text-slate-500 dark:text-slate-400">
            Discover verified brands, influencers, and freelance creative specialists
          </p>
        </div>
        <div class="surface-card p-1.5 inline-flex gap-1 self-start">
          @for (tab of tabs; track tab.value) {
            <button
              type="button"
              (click)="switchTab(tab.value)"
              class="px-4 py-2 rounded-xl text-xs font-bold transition-all"
              [ngClass]="
                activeTab() === tab.value
                  ? 'bg-brand-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              "
            >
              {{ tab.label }}
            </button>
          }
        </div>
      </div>

      <!-- Search & Filters -->
      <div class="surface-card p-4 grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <input
          type="text"
          [(ngModel)]="filters.q"
          (keyup.enter)="search()"
          placeholder="Search name, skills, bio..."
          class="input-field lg:col-span-2"
        />
        @if (activeTab() === 'organizations') {
          <input type="text" [(ngModel)]="filters.industry" placeholder="Industry (e.g. Consumer Tech)" class="input-field" />
          <input type="text" [(ngModel)]="filters.category" placeholder="Business category" class="input-field" />
        } @else {
          <select [(ngModel)]="filters.platform" class="input-field">
            <option value="">All Platforms</option>
            <option value="youtube">YouTube</option>
            <option value="instagram">Instagram</option>
            <option value="reddit">Reddit</option>
          </select>
          <input type="text" [(ngModel)]="filters.category" placeholder="Category / Niche" class="input-field" />
        }
        <div class="flex gap-2">
          <button type="button" (click)="search()" class="btn-primary flex-1">Search</button>
          <button type="button" (click)="resetFilters()" class="btn-secondary px-3">Reset</button>
        </div>
      </div>

      @if (activeTab() !== 'organizations') {
        <div class="surface-card p-3.5 flex flex-wrap items-center gap-3 text-xs">
          <span class="font-bold text-slate-500 uppercase tracking-wider">Advanced Filters:</span>
          <input type="text" [(ngModel)]="filters.skill" placeholder="Skill (e.g. Video Editing)" class="input-field w-44 py-1.5 text-xs" />
          <input type="number" [(ngModel)]="filters.minFollowers" placeholder="Min followers" class="input-field w-36 py-1.5 text-xs" />
          <input type="number" [(ngModel)]="filters.minEngagement" placeholder="Min engagement %" class="input-field w-40 py-1.5 text-xs" />
          <input type="number" [(ngModel)]="filters.minExperience" placeholder="Min yrs exp" class="input-field w-32 py-1.5 text-xs" />
          <input type="text" [(ngModel)]="filters.location" placeholder="Location" class="input-field w-36 py-1.5 text-xs" />
        </div>
      }

      <!-- Results -->
      @if (loading()) {
        <app-loading-skeleton [count]="3" />
      } @else if (activeTab() === 'organizations') {
        @if (organizations().length === 0) {
          <app-empty-state icon="business" title="No organizations matched" description="Try adjusting your industry or keyword filters." />
        } @else {
          <div class="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
            @for (org of organizations(); track org._id) {
              <div class="surface-card p-5 flex flex-col justify-between gap-4 hover:shadow-card transition-shadow">
                <div>
                  <div class="flex items-start gap-3.5">
                    <app-avatar [src]="org.logoUrl || org.user?.avatarUrl || ''" [name]="org.name" [size]="52" [verified]="org.isVerified" />
                    <div class="min-w-0 flex-1">
                      <h3 class="font-bold text-base truncate">{{ org.name }}</h3>
                      <p class="text-xs text-brand-600 dark:text-brand-400 font-semibold">{{ org.industry }}</p>
                      <p class="text-xs text-slate-500 mt-0.5">{{ org.location || 'Global' }}</p>
                    </div>
                  </div>
                  <p class="text-sm text-slate-600 dark:text-slate-300 mt-3 line-clamp-3">{{ org.description || org.tagline }}</p>
                </div>

                <div class="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
                  <a [routerLink]="['/organizations', org._id]" class="btn-primary text-xs py-2 px-3.5">View Brand Profile</a>
                  <button type="button" (click)="messageUser(org.user?._id)" class="btn-outline text-xs py-2 px-3">Message</button>
                </div>
              </div>
            }
          </div>
        }
      } @else {
        @if (creators().length === 0) {
          <app-empty-state icon="person_search" title="No creators matched" description="Broaden your skill, platform, or audience filters." />
        } @else {
          <div class="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
            @for (creator of creators(); track creator._id) {
              <div class="surface-card p-5 flex flex-col justify-between gap-4 hover:shadow-card transition-shadow">
                <div>
                  <div class="flex items-start gap-3.5">
                    <app-avatar
                      [src]="creator.user?.avatarUrl || ''"
                      [name]="creator.displayName"
                      [size]="52"
                      [verified]="!!creator.user?.isVerified"
                    />
                    <div class="min-w-0 flex-1">
                      <div class="flex items-center gap-2">
                        <h3 class="font-bold text-base truncate">{{ creator.displayName }}</h3>
                        <app-status-badge [status]="creator.creatorType" />
                      </div>
                      <p class="text-xs text-slate-600 dark:text-slate-300 line-clamp-1 mt-0.5">{{ creator.headline }}</p>
                      <p class="text-xs text-slate-400 mt-0.5">{{ creator.location || 'Remote' }} • {{ creator.experienceYears }} yrs exp</p>
                    </div>
                  </div>

                  <p class="text-sm text-slate-600 dark:text-slate-300 mt-3 line-clamp-2">{{ creator.bio }}</p>

                  <!-- Skills -->
                  @if (creator.skills?.length) {
                    <div class="flex flex-wrap gap-1.5 mt-3">
                      @for (skill of creator.skills.slice(0, 4); track skill) {
                        <span class="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                          {{ skill }}
                        </span>
                      }
                    </div>
                  }

                  <!-- Social Metrics Summary -->
                  @if (creator.socialAccounts?.length) {
                    <div class="mt-3 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/60 dark:border-slate-800 space-y-1">
                      @for (sa of creator.socialAccounts; track sa._id) {
                        <div class="flex items-center justify-between text-xs">
                          <span class="font-semibold capitalize">{{ sa.platform }} (&#64;{{ sa.handle }})</span>
                          <span class="text-slate-600 dark:text-slate-300">
                            @if (sa.metrics?.followersOrSubscribers !== null && sa.metrics?.followersOrSubscribers !== undefined) {
                              {{ sa.metrics.followersOrSubscribers | number }} • {{ sa.metrics.engagementRate ?? '—' }}% ER
                              @if (sa.isDemoData) {
                                <span class="text-[10px] text-purple-500 font-semibold">(Demo)</span>
                              }
                            } @else {
                              Link Connected
                            }
                          </span>
                        </div>
                      }
                    </div>
                  }
                </div>

                <div class="flex items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <a [routerLink]="['/creators', creator.user?._id]" class="btn-primary text-xs py-2 px-3.5">
                    View Portfolio
                  </a>
                  <button type="button" (click)="messageUser(creator.user?._id)" class="btn-outline text-xs py-2 px-3">
                    Message
                  </button>
                </div>
              </div>
            }
          </div>
        }
      }
    </div>
  `
})
export class ExploreComponent implements OnInit {
  private api = inject(ApiService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private toast = inject(ToastService);
  auth = inject(AuthService);

  tabs = [
    { label: 'All Creators', value: 'all_creators' },
    { label: 'Influencers', value: 'influencer' },
    { label: 'Freelancers', value: 'freelancer' },
    { label: 'Organizations', value: 'organizations' }
  ];

  activeTab = signal('all_creators');
  loading = signal(true);
  creators = signal<any[]>([]);
  organizations = signal<any[]>([]);

  filters: Record<string, any> = {
    q: '',
    category: '',
    industry: '',
    platform: '',
    skill: '',
    minFollowers: '',
    minEngagement: '',
    minExperience: '',
    location: ''
  };

  ngOnInit(): void {
    this.route.queryParams.subscribe((params) => {
      if (params['q']) this.filters.q = params['q'];
      this.search();
    });
  }

  switchTab(tab: string): void {
    this.activeTab.set(tab);
    this.search();
  }

  resetFilters(): void {
    Object.keys(this.filters).forEach((k) => (this.filters[k] = ''));
    this.search();
  }

  search(): void {
    this.loading.set(true);
    if (this.activeTab() === 'organizations') {
      this.api.listOrganizations(this.filters).subscribe({
        next: (res) => {
          this.organizations.set(res.data || []);
          this.loading.set(false);
        },
        error: () => {
          this.loading.set(false);
          this.toast.error('Failed to search organizations.');
        }
      });
    } else {
      const query = { ...this.filters };
      if (this.activeTab() !== 'all_creators') {
        query.creatorType = this.activeTab();
      }
      this.api.listCreators(query).subscribe({
        next: (res) => {
          this.creators.set(res.data || []);
          this.loading.set(false);
        },
        error: () => {
          this.loading.set(false);
          this.toast.error('Failed to search creators.');
        }
      });
    }
  }

  messageUser(userId: string): void {
    if (!userId) return;
    this.api.createOrGetConversation({ participantId: userId }).subscribe({
      next: (res) => this.router.navigate(['/messages'], { queryParams: { c: res.data._id } }),
      error: (err) => this.toast.error(err.error?.message || 'Unable to open chat.')
    });
  }
}

