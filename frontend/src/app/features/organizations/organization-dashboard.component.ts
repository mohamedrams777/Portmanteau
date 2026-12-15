import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { ApiService } from '../../core/services/api.service';
import { ToastService } from '../../core/services/toast.service';
import { AvatarComponent } from '../../shared/components/avatar.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';
import { LoadingSkeletonComponent } from '../../shared/components/loading-skeleton.component';

@Component({
  selector: 'app-organization-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule, AvatarComponent, StatusBadgeComponent, LoadingSkeletonComponent],
  template: `
    <div class="space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 class="text-2xl font-extrabold">Organization Command Center</h1>
          <p class="text-sm text-slate-500 dark:text-slate-400">
            Track campaign performance, review creator applications, and manage brand partnerships
          </p>
        </div>
        <div class="flex gap-2.5">
          <a routerLink="/explore" class="btn-outline text-xs">Discover Creators</a>
          <a routerLink="/campaigns/new" class="btn-primary text-xs">+ New Campaign</a>
        </div>
      </div>

      @if (loading()) {
        <app-loading-skeleton [count]="2" />
      } @else {
        @if (dash(); as d) {
        <!-- KPI Cards -->
        <div class="grid grid-cols-2 lg:grid-cols-5 gap-4">
          <div class="surface-card p-5">
            <p class="text-xs font-semibold text-slate-500">Total Campaigns</p>
            <p class="text-2xl font-extrabold mt-1">{{ d.stats.totalCampaigns }}</p>
          </div>
          <div class="surface-card p-5">
            <p class="text-xs font-semibold text-slate-500">Open Opportunities</p>
            <p class="text-2xl font-extrabold text-brand-600 mt-1">{{ d.stats.openCampaigns }}</p>
          </div>
          <div class="surface-card p-5">
            <p class="text-xs font-semibold text-slate-500">Applications</p>
            <p class="text-2xl font-extrabold mt-1">{{ d.stats.totalApplications }}</p>
          </div>
          <div class="surface-card p-5">
            <p class="text-xs font-semibold text-slate-500">Active Collaborations</p>
            <p class="text-2xl font-extrabold text-emerald-600 mt-1">{{ d.stats.activeCollaborations }}</p>
          </div>
          <div class="surface-card p-5">
            <p class="text-xs font-semibold text-slate-500">Brand Ambassadors</p>
            <p class="text-2xl font-extrabold text-amber-600 mt-1">{{ d.stats.brandAmbassadors }}</p>
          </div>
        </div>

        <div class="grid lg:grid-cols-12 gap-6">
          <!-- Campaigns & Recent Applications -->
          <div class="lg:col-span-7 space-y-6">
            <div class="surface-card p-6 space-y-4">
              <div class="flex items-center justify-between">
                <h2 class="text-base font-extrabold">Your Campaigns</h2>
                <a routerLink="/campaigns/new" class="text-xs font-semibold text-brand-600 hover:underline">+ Launch</a>
              </div>
              @for (c of d.campaigns; track c._id) {
                <div class="p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-3">
                  <div>
                    <div class="flex items-center gap-2">
                      <a [routerLink]="['/campaigns', c._id]" class="font-bold text-sm hover:text-brand-600">{{ c.title }}</a>
                      <app-status-badge [status]="c.status" />
                    </div>
                    <p class="text-xs text-slate-500 mt-0.5">
                      {{ c.collaborationType === 'brand_ambassador' ? 'Brand Ambassador' : 'Collaborator' }} •
                      {{ c.applicationsCount }} applications
                    </p>
                  </div>
                  <a [routerLink]="['/campaigns', c._id]" class="btn-outline text-xs py-1.5 px-3">Manage</a>
                </div>
              }
            </div>

            <div class="surface-card p-6 space-y-4">
              <div class="flex items-center justify-between">
                <h2 class="text-base font-extrabold">Recent Creator Applications</h2>
                <a routerLink="/applications" class="text-xs font-semibold text-brand-600 hover:underline">Review All</a>
              </div>
              @if (!d.recentApplications?.length) {
                <p class="text-sm text-slate-500">No applications received yet.</p>
              } @else {
                @for (app of d.recentApplications; track app._id) {
                  <div class="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 flex items-center justify-between gap-3">
                    <div class="flex items-center gap-3 min-w-0">
                      <app-avatar [src]="app.applicant?.avatarUrl || ''" [name]="app.applicant?.fullName || 'Creator'" [size]="38" [verified]="!!app.applicant?.isVerified" />
                      <div class="min-w-0">
                        <p class="font-bold text-sm truncate">{{ app.applicant?.fullName }}</p>
                        <p class="text-xs text-slate-500 truncate">{{ app.campaign?.title }}</p>
                      </div>
                    </div>
                    <app-status-badge [status]="app.status" />
                  </div>
                }
              }
            </div>
          </div>

          <!-- Recommended Creators -->
          <div class="lg:col-span-5 space-y-6">
            <div class="surface-card p-6 space-y-4">
              <div>
                <h2 class="text-base font-extrabold">Recommended Creators</h2>
                <p class="text-xs text-slate-500">Matched by skills, niche &amp; engagement quality</p>
              </div>
              @if (!d.recommendedCreators?.length) {
                <p class="text-sm text-slate-500">Publish an open campaign to see tailored creator recommendations.</p>
              } @else {
                @for (rec of d.recommendedCreators; track rec.creator._id) {
                  <div class="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
                    <div class="flex items-center justify-between">
                      <div class="flex items-center gap-2.5">
                        <app-avatar [src]="rec.creator.user?.avatarUrl || ''" [name]="rec.creator.displayName" [size]="38" />
                        <div>
                          <p class="font-bold text-sm">{{ rec.creator.displayName }}</p>
                          <p class="text-xs text-slate-500 capitalize">{{ rec.creator.creatorType }}</p>
                        </div>
                      </div>
                      <span class="text-xs font-extrabold text-emerald-600">{{ rec.matchScore }}% Match</span>
                    </div>
                    <div class="flex flex-wrap gap-1">
                      @for (r of rec.matchReasons; track r) {
                        <span class="text-[11px] px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800">{{ r }}</span>
                      }
                    </div>
                    <a [routerLink]="['/creators', rec.creator.user._id]" class="btn-outline w-full text-xs py-1.5">View Portfolio</a>
                  </div>
                }
              }
            </div>
          </div>
        </div>
      }
      }
    </div>
  `
})
export class OrganizationDashboardComponent implements OnInit {
  private api = inject(ApiService);
  private toast = inject(ToastService);

  loading = signal(true);
  dash = signal<any>(null);

  ngOnInit(): void {
    this.api.getDashboard().subscribe({
      next: (res) => {
        this.dash.set(res.data);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.toast.error('Failed to load organization dashboard.');
      }
    });
  }
}

