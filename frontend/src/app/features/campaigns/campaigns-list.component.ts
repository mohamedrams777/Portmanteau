import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { Campaign } from '../../core/models';
import { AvatarComponent } from '../../shared/components/avatar.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';
import { LoadingSkeletonComponent } from '../../shared/components/loading-skeleton.component';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';

@Component({
  selector: 'app-campaigns-list',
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
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 class="text-2xl font-extrabold text-slate-900 dark:text-white">Campaigns &amp; Brand Opportunities</h1>
          <p class="text-sm text-slate-500 dark:text-slate-400">
            Browse Brand Ambassador programs and short-term Brand Collaborator projects
          </p>
        </div>
        @if (auth.userRole() === 'organization') {
          <a routerLink="/campaigns/new" class="btn-primary self-start">
            <span class="material-icons text-lg">add_circle</span>
            <span>Launch Campaign</span>
          </a>
        }
      </div>

      <!-- Filter Bar -->
      <div class="surface-card p-4 grid sm:grid-cols-2 lg:grid-cols-6 gap-3">
        <input
          type="text"
          [(ngModel)]="filters.q"
          (keyup.enter)="load()"
          placeholder="Search campaigns, skills..."
          class="input-field lg:col-span-2"
        />
        <select [(ngModel)]="filters.collaborationType" class="input-field">
          <option value="">All Partnership Types</option>
          <option value="brand_ambassador">Brand Ambassador</option>
          <option value="brand_collaborator">Brand Collaborator</option>
        </select>
        <select [(ngModel)]="filters.targetRole" class="input-field">
          <option value="">All Roles</option>
          <option value="influencer">Influencers</option>
          <option value="freelancer">Freelancers</option>
        </select>
        <select [(ngModel)]="filters.platform" class="input-field">
          <option value="">Any Platform</option>
          <option value="youtube">YouTube</option>
          <option value="instagram">Instagram</option>
          <option value="reddit">Reddit</option>
        </select>
        <div class="flex gap-2">
          <button type="button" (click)="load()" class="btn-primary flex-1">Apply</button>
          <button type="button" (click)="reset()" class="btn-secondary px-3">Reset</button>
        </div>
      </div>

      <!-- List -->
      @if (loading()) {
        <app-loading-skeleton [count]="3" />
      } @else if (campaigns().length === 0) {
        <app-empty-state
          icon="campaign"
          title="No open campaigns match your filters"
          description="Try clearing a filter or check back soon for new brand opportunities."
          actionLabel="Reset Filters"
          (action)="reset()"
        />
      } @else {
        <div class="grid md:grid-cols-2 gap-5">
          @for (camp of campaigns(); track camp._id) {
            <div class="surface-card overflow-hidden flex flex-col justify-between hover:shadow-card transition-shadow">
              @if (camp.media?.length) {
                <img [src]="camp.media[0].url" [alt]="camp.title" class="h-44 w-full object-cover bg-slate-100 dark:bg-slate-800" />
              }
              <div class="p-5 flex-1 flex flex-col justify-between gap-4">
                <div>
                  <div class="flex items-center justify-between gap-2 flex-wrap">
                    <app-status-badge
                      [status]="camp.collaborationType"
                      [label]="camp.collaborationType === 'brand_ambassador' ? 'Brand Ambassador' : 'Brand Collaborator'"
                    />
                    <span class="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                      {{ camp.budget.currency }} {{ camp.budget.min | number }} – {{ camp.budget.max | number }}
                      ({{ camp.budget.compensationType }})
                    </span>
                  </div>

                  <h3 class="text-lg font-bold text-slate-900 dark:text-white mt-2.5">{{ camp.title }}</h3>
                  <p class="text-sm text-slate-600 dark:text-slate-300 mt-1.5 line-clamp-3">{{ camp.description }}</p>

                  <div class="flex flex-wrap gap-1.5 mt-3">
                    <span class="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-brand-50 dark:bg-brand-950/60 text-brand-700 dark:text-brand-300">
                      {{ camp.category }}
                    </span>
                    <span class="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 capitalize">
                      For: {{ camp.targetRole }}
                    </span>
                    @for (plat of camp.requiredPlatforms; track plat) {
                      <span class="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 capitalize">
                        {{ plat }}
                      </span>
                    }
                  </div>
                </div>

                <div class="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
                  <div class="flex items-center gap-2.5">
                    <app-avatar
                      [src]="camp.organization?.logoUrl || ''"
                      [name]="camp.organization?.name || 'Brand'"
                      [size]="34"
                      [verified]="!!camp.organization?.isVerified"
                    />
                    <div class="text-xs">
                      <p class="font-bold">{{ camp.organization?.name }}</p>
                      <p class="text-slate-500">{{ camp.duration }} • {{ camp.applicationsCount }} applicants</p>
                    </div>
                  </div>
                  <a [routerLink]="['/campaigns', camp._id]" class="btn-primary text-xs py-2 px-4">
                    View &amp; Apply
                  </a>
                </div>
              </div>
            </div>
          }
        </div>
      }
    </div>
  `
})
export class CampaignsListComponent implements OnInit {
  private api = inject(ApiService);
  auth = inject(AuthService);
  private toast = inject(ToastService);

  loading = signal(true);
  campaigns = signal<Campaign[]>([]);
  filters: Record<string, any> = {
    q: '',
    collaborationType: '',
    targetRole: '',
    platform: ''
  };

  ngOnInit(): void {
    this.load();
  }

  reset(): void {
    this.filters = { q: '', collaborationType: '', targetRole: '', platform: '' };
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.api.listCampaigns(this.filters).subscribe({
      next: (res) => {
        this.campaigns.set(res.data || []);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.toast.error('Failed to load campaigns.');
      }
    });
  }
}

