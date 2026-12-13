import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { ApiService } from '../../core/services/api.service';
import { ToastService } from '../../core/services/toast.service';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';
import { LoadingSkeletonComponent } from '../../shared/components/loading-skeleton.component';

@Component({
  selector: 'app-freelancer-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule, StatusBadgeComponent, LoadingSkeletonComponent],
  template: `
    <div class="space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 class="text-2xl font-extrabold">Freelancer Workspace</h1>
          <p class="text-sm text-slate-500 dark:text-slate-400">
            Manage creative projects, skills portfolio, client invitations, and active collaborations
          </p>
        </div>
        <div class="flex gap-2.5">
          <a routerLink="/profile" class="btn-outline text-xs">Update Portfolio</a>
          <a routerLink="/campaigns" class="btn-primary text-xs">Find Projects</a>
        </div>
      </div>

      @if (loading()) {
        <app-loading-skeleton [count]="2" />
      } @else {
        @if (dash(); as d) {
        <div class="grid grid-cols-2 lg:grid-cols-5 gap-4">
          <div class="surface-card p-5">
            <p class="text-xs font-semibold text-slate-500">Profile Readiness</p>
            <p class="text-2xl font-extrabold text-brand-600 mt-1">{{ d.stats.profileCompletion }}%</p>
          </div>
          <div class="surface-card p-5">
            <p class="text-xs font-semibold text-slate-500">Submitted Proposals</p>
            <p class="text-2xl font-extrabold mt-1">{{ d.stats.totalApplications }}</p>
          </div>
          <div class="surface-card p-5">
            <p class="text-xs font-semibold text-slate-500">Project Invitations</p>
            <p class="text-2xl font-extrabold text-amber-600 mt-1">{{ d.stats.invitationsCount }}</p>
          </div>
          <div class="surface-card p-5">
            <p class="text-xs font-semibold text-slate-500">Active Projects</p>
            <p class="text-2xl font-extrabold text-emerald-600 mt-1">{{ d.stats.activeCollaborations }}</p>
          </div>
          <div class="surface-card p-5">
            <p class="text-xs font-semibold text-slate-500">Completed Projects</p>
            <p class="text-2xl font-extrabold mt-1">{{ d.stats.completedCollaborations }}</p>
          </div>
        </div>

        <div class="grid lg:grid-cols-12 gap-6">
          <div class="lg:col-span-7 surface-card p-6 space-y-4">
            <h2 class="text-base font-extrabold">Recommended Freelance Projects</h2>
            @for (rec of d.recommendedCampaigns; track rec.campaign._id) {
              <div class="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
                <div class="flex items-center justify-between">
                  <span class="font-bold text-sm">{{ rec.campaign.title }}</span>
                  <span class="text-xs font-extrabold text-emerald-600">{{ rec.matchScore }}% Match</span>
                </div>
                <p class="text-xs text-slate-500">
                  {{ rec.campaign.organization?.name }} • \${{ rec.campaign.budget?.min }}–\${{ rec.campaign.budget?.max }}
                </p>
                <a [routerLink]="['/campaigns', rec.campaign._id]" class="btn-primary text-xs py-1.5 px-3 inline-flex">
                  View Brief &amp; Apply
                </a>
              </div>
            }
          </div>

          <div class="lg:col-span-5 surface-card p-6 space-y-3">
            <div class="flex items-center justify-between">
              <h2 class="text-base font-extrabold">Recent Proposals &amp; Invites</h2>
              <a routerLink="/applications" class="text-xs font-semibold text-brand-600 hover:underline">View All</a>
            </div>
            @for (app of d.recentApplications; track app._id) {
              <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 flex items-center justify-between text-xs">
                <div>
                  <p class="font-bold">{{ app.campaign?.title }}</p>
                  <p class="text-slate-500">{{ app.type | titlecase }} • {{ app.organization?.name }}</p>
                </div>
                <app-status-badge [status]="app.status" />
              </div>
            }
          </div>
        </div>
      }
      }
    </div>
  `
})
export class FreelancerDashboardComponent implements OnInit {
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
        this.toast.error('Failed to load freelancer dashboard.');
      }
    });
  }
}

