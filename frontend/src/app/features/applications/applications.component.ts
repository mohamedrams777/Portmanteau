import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule, Router } from '@angular/router';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { AvatarComponent } from '../../shared/components/avatar.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';
import { LoadingSkeletonComponent } from '../../shared/components/loading-skeleton.component';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';

@Component({
  selector: 'app-applications',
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
          <h1 class="text-2xl font-extrabold">Applications &amp; Collaborations</h1>
          <p class="text-sm text-slate-500 dark:text-slate-400">
            {{
              auth.userRole() === 'organization'
                ? 'Review, shortlist, accept applicants, and manage active brand collaborations'
                : 'Track submitted applications, respond to invitations, and deliver campaign milestones'
            }}
          </p>
        </div>

        <div class="surface-card p-1 inline-flex gap-1 self-start">
          <button
            type="button"
            (click)="activeView.set('applications')"
            class="px-4 py-2 rounded-xl text-xs font-bold transition-all"
            [ngClass]="activeView() === 'applications' ? 'bg-brand-600 text-white' : 'text-slate-600 dark:text-slate-300'"
          >
            Applications ({{ applications().length }})
          </button>
          <button
            type="button"
            (click)="activeView.set('collaborations')"
            class="px-4 py-2 rounded-xl text-xs font-bold transition-all"
            [ngClass]="activeView() === 'collaborations' ? 'bg-brand-600 text-white' : 'text-slate-600 dark:text-slate-300'"
          >
            Active Collaborations ({{ collaborations().length }})
          </button>
        </div>
      </div>

      @if (loading()) {
        <app-loading-skeleton [count]="3" />
      } @else if (activeView() === 'applications') {
        @if (applications().length === 0) {
          <app-empty-state
            icon="assignment"
            title="No applications yet"
            description="Explore open campaigns or invite creators to get started."
            actionLabel="Browse Campaigns"
            (action)="goCampaigns()"
          />
        } @else {
          <div class="space-y-4">
            @for (app of applications(); track app._id) {
              <div class="surface-card p-5 space-y-4">
                <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div class="flex items-start gap-3.5">
                    <app-avatar
                      [src]="auth.userRole() === 'organization' ? app.applicant?.avatarUrl || '' : app.organization?.logoUrl || ''"
                      [name]="auth.userRole() === 'organization' ? app.applicant?.fullName || 'Creator' : app.organization?.name || 'Brand'"
                      [size]="46"
                    />
                    <div>
                      <div class="flex items-center gap-2 flex-wrap">
                        <h3 class="font-bold text-base">
                          {{ auth.userRole() === 'organization' ? app.applicant?.fullName : app.campaign?.title }}
                        </h3>
                        <app-status-badge [status]="app.status" />
                        <span class="text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 capitalize">
                          {{ app.type }}
                        </span>
                      </div>
                      <p class="text-xs text-slate-500 mt-0.5">
                        {{ auth.userRole() === 'organization' ? app.campaign?.title : app.organization?.name }}
                        • Expected: {{ app.expectedCompensation?.currency || 'USD' }} {{ app.expectedCompensation?.amount | number }}
                      </p>
                    </div>
                  </div>

                  <!-- Actions -->
                  <div class="flex flex-wrap gap-2">
                    @if (auth.userRole() === 'organization') {
                      <a [routerLink]="['/creators', app.applicant?._id]" class="btn-outline text-xs py-1.5 px-3">View Profile</a>
                      <button type="button" (click)="setStatus(app._id, 'Under Review')" class="btn-secondary text-xs py-1.5 px-3">Under Review</button>
                      <button type="button" (click)="setStatus(app._id, 'Shortlisted')" class="btn-secondary text-xs py-1.5 px-3">Shortlist</button>
                      <button type="button" (click)="setStatus(app._id, 'Accepted')" class="btn-primary text-xs py-1.5 px-3">Accept &amp; Collaborate</button>
                      <button type="button" (click)="setStatus(app._id, 'Rejected')" class="text-xs font-semibold px-3 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-600">Reject</button>
                    } @else {
                      @if (app.type === 'invitation' && app.status === 'Pending') {
                        <button type="button" (click)="setStatus(app._id, 'Accepted')" class="btn-primary text-xs py-1.5 px-3">Accept Invitation</button>
                        <button type="button" (click)="setStatus(app._id, 'Rejected')" class="btn-secondary text-xs py-1.5 px-3">Decline</button>
                      } @else if (app.status === 'Pending' || app.status === 'Under Review') {
                        <button type="button" (click)="setStatus(app._id, 'Withdrawn')" class="btn-outline text-xs py-1.5 px-3">Withdraw</button>
                      }
                    }
                  </div>
                </div>

                <p class="text-sm text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-950 p-3.5 rounded-xl">
                  {{ app.coverMessage }}
                </p>

                @if (app.sampleVideoUrl || app.resumeUrl) {
                  <div class="flex flex-wrap gap-4 text-xs">
                    @if (app.sampleVideoUrl) {
                      <a [href]="app.sampleVideoUrl" target="_blank" class="text-brand-600 font-semibold hover:underline">
                        ▶ Watch Sample Ad Video ↗
                      </a>
                    }
                    @if (app.resumeUrl) {
                      <a [href]="app.resumeUrl" target="_blank" class="text-brand-600 font-semibold hover:underline">
                        📄 Open Attached Resume ↗
                      </a>
                    }
                  </div>
                }
              </div>
            }
          </div>
        }
      } @else {
        <!-- Active & Completed Collaborations -->
        @if (collaborations().length === 0) {
          <app-empty-state icon="handshake" title="No collaborations yet" description="Once an application or invitation is accepted, your collaboration workspace appears here." />
        } @else {
          <div class="space-y-4">
            @for (col of collaborations(); track col._id) {
              <div class="surface-card p-6 space-y-4">
                <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div class="flex items-center gap-2">
                      <h3 class="font-bold text-lg">{{ col.title }}</h3>
                      <app-status-badge [status]="col.status" />
                    </div>
                    <p class="text-xs text-slate-500 mt-0.5">
                      {{ col.organization?.name }} ↔ {{ col.creatorUser?.fullName }} •
                      Agreed: {{ col.agreedCompensation?.currency }} {{ col.agreedCompensation?.amount | number }}
                    </p>
                  </div>
                  <div class="flex gap-2">
                    @if (col.conversation) {
                      <a [routerLink]="['/messages']" [queryParams]="{ c: col.conversation }" class="btn-primary text-xs py-2 px-3.5">
                        Open Collaboration Chat
                      </a>
                    }
                    @if (auth.userRole() === 'organization' && col.status === 'active') {
                      <button type="button" (click)="completeCollab(col._id)" class="btn-secondary text-xs py-2 px-3.5">
                        Mark Completed
                      </button>
                    }
                  </div>
                </div>

                @if (col.deliverables?.length) {
                  <div class="space-y-2 pt-2">
                    <h4 class="text-xs font-bold uppercase tracking-wider text-slate-500">Deliverables Checklist</h4>
                    @for (deliv of col.deliverables; track deliv._id) {
                      <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 flex flex-wrap items-center justify-between gap-3 text-xs">
                        <div>
                          <span class="font-bold">{{ deliv.title }}</span>
                          @if (deliv.proofUrl) {
                            <a [href]="deliv.proofUrl" target="_blank" class="ml-2 text-brand-600 hover:underline">Proof ↗</a>
                          }
                        </div>
                        <div class="flex items-center gap-2">
                          <app-status-badge [status]="deliv.status" />
                          @if (auth.userRole() !== 'organization' && deliv.status === 'pending') {
                            <button type="button" (click)="updateDeliverable(col._id, deliv._id, 'submitted')" class="btn-primary text-[11px] py-1 px-2.5">
                              Submit Work
                            </button>
                          }
                          @if (auth.userRole() === 'organization' && deliv.status === 'submitted') {
                            <button type="button" (click)="updateDeliverable(col._id, deliv._id, 'approved')" class="btn-primary text-[11px] py-1 px-2.5">
                              Approve
                            </button>
                          }
                        </div>
                      </div>
                    }
                  </div>
                }
              </div>
            }
          </div>
        }
      }
    </div>
  `
})
export class ApplicationsComponent implements OnInit {
  private api = inject(ApiService);
  auth = inject(AuthService);
  private toast = inject(ToastService);
  private router = inject(Router);

  activeView = signal<'applications' | 'collaborations'>('applications');
  loading = signal(true);
  applications = signal<any[]>([]);
  collaborations = signal<any[]>([]);

  ngOnInit(): void {
    this.loadAll();
  }

  loadAll(): void {
    this.loading.set(true);
    const appReq =
      this.auth.userRole() === 'organization'
        ? this.api.getOrganizationApplications()
        : this.api.getMyApplications();

    appReq.subscribe({
      next: (res) => {
        this.applications.set(res.data || []);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.toast.error('Failed to load applications.');
      }
    });

    this.api.getMyCollaborations().subscribe({
      next: (res) => this.collaborations.set(res.data || []),
      error: () => {}
    });
  }

  setStatus(id: string, status: string): void {
    this.api.updateApplicationStatus(id, { status }).subscribe({
      next: (res) => {
        this.toast.success(res.message);
        this.loadAll();
      },
      error: (err) => this.toast.error(err.error?.message || 'Could not update status.')
    });
  }

  updateDeliverable(collabId: string, deliverableId: string, status: string): void {
    this.api.updateDeliverable(collabId, { deliverableId, status }).subscribe({
      next: () => {
        this.toast.success(`Deliverable marked ${status}.`);
        this.loadAll();
      },
      error: (err) => this.toast.error(err.error?.message || 'Update failed.')
    });
  }

  completeCollab(collabId: string): void {
    this.api.completeCollaboration(collabId).subscribe({
      next: () => {
        this.toast.success('Collaboration marked completed!');
        this.loadAll();
      }
    });
  }

  goCampaigns(): void {
    this.router.navigate(['/campaigns']);
  }
}

