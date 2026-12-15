import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { ApiService } from '../../core/services/api.service';
import { ToastService } from '../../core/services/toast.service';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';
import { LoadingSkeletonComponent } from '../../shared/components/loading-skeleton.component';

@Component({
  selector: 'app-influencer-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule, StatusBadgeComponent, LoadingSkeletonComponent],
  template: `
    <div class="space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 class="text-2xl font-extrabold">Influencer Creator Studio</h1>
          <p class="text-sm text-slate-500 dark:text-slate-400">
            Track your profile readiness, connected channels, invitations, and matching brand deals
          </p>
        </div>
        <div class="flex gap-2.5">
          <a routerLink="/profile" class="btn-outline text-xs">Edit Portfolio &amp; Channels</a>
          <a routerLink="/campaigns" class="btn-primary text-xs">Browse Campaigns</a>
        </div>
      </div>

      @if (loading()) {
        <app-loading-skeleton [count]="2" />
      } @else {
        @if (dash(); as d) {
        <div class="grid grid-cols-2 lg:grid-cols-5 gap-4">
          <div class="surface-card p-5">
            <p class="text-xs font-semibold text-slate-500">Profile Completion</p>
            <p class="text-2xl font-extrabold text-brand-600 mt-1">{{ d.stats.profileCompletion }}%</p>
          </div>
          <div class="surface-card p-5">
            <p class="text-xs font-semibold text-slate-500">Applications</p>
            <p class="text-2xl font-extrabold mt-1">{{ d.stats.totalApplications }}</p>
          </div>
          <div class="surface-card p-5">
            <p class="text-xs font-semibold text-slate-500">Pending Invitations</p>
            <p class="text-2xl font-extrabold text-amber-600 mt-1">{{ d.stats.invitationsCount }}</p>
          </div>
          <div class="surface-card p-5">
            <p class="text-xs font-semibold text-slate-500">Active Partnerships</p>
            <p class="text-2xl font-extrabold text-emerald-600 mt-1">{{ d.stats.activeCollaborations }}</p>
          </div>
          <div class="surface-card p-5">
            <p class="text-xs font-semibold text-slate-500">Portfolio Items</p>
            <p class="text-2xl font-extrabold mt-1">{{ d.stats.portfolioCount }}</p>
          </div>
        </div>

        <div class="grid lg:grid-cols-12 gap-6">
          <div class="lg:col-span-7 space-y-6">
            <div class="surface-card p-6 space-y-4">
              <div class="flex items-center justify-between">
                <h2 class="text-base font-extrabold">Recommended Campaigns for You</h2>
                <a routerLink="/campaigns" class="text-xs font-semibold text-brand-600 hover:underline">See all</a>
              </div>
              @for (rec of d.recommendedCampaigns; track rec.campaign._id) {
                <div class="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
                  <div class="flex items-center justify-between">
                    <span class="font-bold text-sm">{{ rec.campaign.title }}</span>
                    <span class="text-xs font-extrabold text-emerald-600">{{ rec.matchScore }}% Match</span>
                  </div>
                  <p class="text-xs text-slate-500">{{ rec.campaign.organization?.name }} • {{ rec.campaign.category }}</p>
                  <div class="flex flex-wrap gap-1.5">
                    @for (r of rec.matchReasons; track r) {
                      <span class="text-[11px] px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800">{{ r }}</span>
                    }
                  </div>
                  <a [routerLink]="['/campaigns', rec.campaign._id]" class="btn-primary text-xs py-1.5 px-3 inline-flex mt-1">
                    View &amp; Apply
                  </a>
                </div>
              }
            </div>
          </div>

          <div class="lg:col-span-5 space-y-6">
            <div class="surface-card p-6 space-y-3">
              <h2 class="text-base font-extrabold">Social Media Channels</h2>
              @if (!d.socialAccounts?.length) {
                <p class="text-xs text-slate-500">Connect YouTube, Instagram, or Reddit in My Profile.</p>
              } @else {
                @for (sa of d.socialAccounts; track sa._id) {
                  <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 flex items-center justify-between text-xs">
                    <div>
                      <p class="font-bold capitalize">{{ sa.platform }} (&#64;{{ sa.handle }})</p>
                      <p class="text-slate-500">
                        {{ sa.metrics?.followersOrSubscribers ? (sa.metrics.followersOrSubscribers | number) + ' audience' : 'Link connected' }}
                      </p>
                    </div>
                    <app-status-badge [status]="sa.verificationStatus" />
                  </div>
                }
              }
            </div>

            <div class="surface-card p-6 space-y-3">
              <div class="flex items-center justify-between">
                <h2 class="text-base font-extrabold">Recent Applications</h2>
                <a routerLink="/applications" class="text-xs font-semibold text-brand-600 hover:underline">Manage</a>
              </div>
              @for (app of d.recentApplications; track app._id) {
                <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 flex items-center justify-between text-xs">
                  <div>
                    <p class="font-bold">{{ app.campaign?.title }}</p>
                    <p class="text-slate-500">{{ app.organization?.name }}</p>
                  </div>
                  <app-status-badge [status]="app.status" />
                </div>
              }
            </div>
          </div>
        </div>
      }
      }
    </div>
  `
})
export class InfluencerDashboardComponent implements OnInit {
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
        this.toast.error('Failed to load influencer dashboard.');
      }
    });
  }
}

