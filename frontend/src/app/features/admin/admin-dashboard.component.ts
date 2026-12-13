import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/services/api.service';
import { ToastService } from '../../core/services/toast.service';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, StatusBadgeComponent],
  template: `
    <div class="space-y-6">
      <div>
        <h1 class="text-2xl font-extrabold">Platform Administration</h1>
        <p class="text-sm text-slate-500 dark:text-slate-400">
          Verify organizations, moderate posts, review reports, and manage platform categories
        </p>
      </div>

      @if (stats(); as s) {
        <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div class="surface-card p-5">
            <p class="text-xs font-semibold text-slate-500">Total Posts</p>
            <p class="text-2xl font-extrabold mt-1">{{ s.totalPosts }}</p>
          </div>
          <div class="surface-card p-5">
            <p class="text-xs font-semibold text-slate-500">Open Campaigns</p>
            <p class="text-2xl font-extrabold text-brand-600 mt-1">{{ s.openCampaigns }} / {{ s.totalCampaigns }}</p>
          </div>
          <div class="surface-card p-5">
            <p class="text-xs font-semibold text-slate-500">Active Collaborations</p>
            <p class="text-2xl font-extrabold text-emerald-600 mt-1">{{ s.activeCollaborations }}</p>
          </div>
          <div class="surface-card p-5">
            <p class="text-xs font-semibold text-slate-500">Open Reports</p>
            <p class="text-2xl font-extrabold text-rose-600 mt-1">{{ s.openReports }}</p>
          </div>
        </div>
      }

      <!-- Tabs -->
      <div class="surface-card p-1.5 inline-flex gap-1 overflow-x-auto">
        @for (t of ['users', 'organizations', 'reports', 'posts', 'categories']; track t) {
          <button
            type="button"
            (click)="tab.set(t)"
            class="px-4 py-2 rounded-xl text-xs font-bold capitalize"
            [ngClass]="tab() === t ? 'bg-brand-600 text-white' : 'text-slate-600 dark:text-slate-300'"
          >
            {{ t }}
          </button>
        }
      </div>

      @if (tab() === 'users') {
        <div class="surface-card overflow-x-auto">
          <table class="w-full text-sm text-left">
            <thead class="border-b border-slate-200 dark:border-slate-800 text-xs uppercase text-slate-500">
              <tr>
                <th class="p-4">Name</th>
                <th class="p-4">Email</th>
                <th class="p-4">Role</th>
                <th class="p-4">Status</th>
                <th class="p-4">Action</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
              @for (u of users(); track u._id) {
                <tr>
                  <td class="p-4 font-semibold">{{ u.fullName }}</td>
                  <td class="p-4 text-slate-500">{{ u.email }}</td>
                  <td class="p-4 capitalize">{{ u.role }}</td>
                  <td class="p-4"><app-status-badge [status]="u.status" /></td>
                  <td class="p-4">
                    @if (u.role !== 'admin') {
                      <button
                        type="button"
                        (click)="toggleUser(u)"
                        class="btn-outline text-xs py-1 px-3"
                      >
                        {{ u.status === 'active' ? 'Suspend' : 'Activate' }}
                      </button>
                    }
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }

      @if (tab() === 'organizations') {
        <div class="surface-card divide-y divide-slate-100 dark:divide-slate-800">
          @for (o of orgs(); track o._id) {
            <div class="p-4 flex items-center justify-between gap-4">
              <div>
                <p class="font-bold text-sm">{{ o.name }} ({{ o.industry }})</p>
                <p class="text-xs text-slate-500">{{ o.contactEmail }}</p>
              </div>
              <div class="flex items-center gap-2">
                <app-status-badge [status]="o.verificationStatus" />
                <button type="button" (click)="verifyOrg(o._id, 'verified')" class="btn-primary text-xs py-1 px-3">Verify</button>
                <button type="button" (click)="verifyOrg(o._id, 'rejected')" class="btn-secondary text-xs py-1 px-3">Reject</button>
              </div>
            </div>
          }
        </div>
      }

      @if (tab() === 'reports') {
        <div class="surface-card divide-y divide-slate-100 dark:divide-slate-800">
          @if (reports().length === 0) {
            <p class="p-6 text-sm text-slate-500">No reports submitted.</p>
          } @else {
            @for (r of reports(); track r._id) {
              <div class="p-4 flex items-center justify-between gap-4">
                <div>
                  <p class="font-bold text-sm">{{ r.targetType | titlecase }} Report: {{ r.reason }}</p>
                  <p class="text-xs text-slate-500">By {{ r.reporter?.fullName }} • {{ r.createdAt | date: 'short' }}</p>
                </div>
                <div class="flex items-center gap-2">
                  <app-status-badge [status]="r.status" />
                  <button type="button" (click)="resolveReport(r._id, 'resolved')" class="btn-primary text-xs py-1 px-3">Resolve</button>
                  <button type="button" (click)="resolveReport(r._id, 'dismissed')" class="btn-secondary text-xs py-1 px-3">Dismiss</button>
                </div>
              </div>
            }
          }
        </div>
      }

      @if (tab() === 'posts') {
        <div class="surface-card divide-y divide-slate-100 dark:divide-slate-800">
          @for (p of posts(); track p._id) {
            <div class="p-4 flex items-center justify-between gap-4">
              <div class="min-w-0">
                <p class="font-bold text-sm truncate">{{ p.title || p.content }}</p>
                <p class="text-xs text-slate-500">By {{ p.author?.fullName }}</p>
              </div>
              <div class="flex items-center gap-2 shrink-0">
                <app-status-badge [status]="p.moderationStatus" />
                <button type="button" (click)="moderatePost(p._id, 'approved')" class="btn-secondary text-xs py-1 px-2.5">Approve</button>
                <button type="button" (click)="moderatePost(p._id, 'removed')" class="text-xs font-semibold text-rose-600 px-2.5 py-1">Remove</button>
              </div>
            </div>
          }
        </div>
      }

      @if (tab() === 'categories') {
        <div class="surface-card p-6 space-y-4">
          <div class="grid sm:grid-cols-3 gap-3">
            <input type="text" [(ngModel)]="newCat.name" placeholder="Category name" class="input-field" />
            <select [(ngModel)]="newCat.type" class="input-field">
              <option value="industry">Industry</option>
              <option value="creator_niche">Creator Niche</option>
              <option value="skill">Skill</option>
            </select>
            <button type="button" (click)="addCategory()" class="btn-primary">Add Category</button>
          </div>
          <div class="flex flex-wrap gap-2">
            @for (cat of categories(); track cat._id) {
              <span class="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-100 dark:bg-slate-800 text-xs font-semibold">
                {{ cat.name }} ({{ cat.type }})
                <button type="button" (click)="deleteCategory(cat._id)" class="text-rose-500">×</button>
              </span>
            }
          </div>
        </div>
      }
    </div>
  `
})
export class AdminDashboardComponent implements OnInit {
  private api = inject(ApiService);
  private toast = inject(ToastService);

  tab = signal('users');
  stats = signal<any>(null);
  users = signal<any[]>([]);
  orgs = signal<any[]>([]);
  reports = signal<any[]>([]);
  posts = signal<any[]>([]);
  categories = signal<any[]>([]);

  newCat = { name: '', type: 'creator_niche' };

  ngOnInit(): void {
    this.loadAll();
  }

  loadAll(): void {
    this.api.getAdminStats().subscribe((r) => this.stats.set(r.data));
    this.api.getAdminUsers().subscribe((r) => this.users.set(r.data || []));
    this.api.getAdminOrganizations().subscribe((r) => this.orgs.set(r.data || []));
    this.api.getAdminReports().subscribe((r) => this.reports.set(r.data || []));
    this.api.getAdminPosts().subscribe((r) => this.posts.set(r.data || []));
    this.api.getCategories().subscribe((r) => this.categories.set(r.data || []));
  }

  toggleUser(u: any): void {
    const next = u.status === 'active' ? 'suspended' : 'active';
    this.api.updateAdminUserStatus(u._id, next).subscribe(() => {
      u.status = next;
      this.toast.success(`User ${next}`);
    });
  }

  verifyOrg(id: string, status: string): void {
    this.api.verifyAdminOrganization(id, status).subscribe(() => {
      this.toast.success(`Organization ${status}`);
      this.api.getAdminOrganizations().subscribe((r) => this.orgs.set(r.data || []));
    });
  }

  resolveReport(id: string, status: string): void {
    this.api.resolveAdminReport(id, status, 'Reviewed by admin').subscribe(() => {
      this.toast.success(`Report ${status}`);
      this.api.getAdminReports().subscribe((r) => this.reports.set(r.data || []));
    });
  }

  moderatePost(id: string, status: string): void {
    this.api.moderateAdminPost(id, status).subscribe(() => {
      this.toast.success(`Post ${status}`);
      this.api.getAdminPosts().subscribe((r) => this.posts.set(r.data || []));
    });
  }

  addCategory(): void {
    if (!this.newCat.name.trim()) return;
    this.api.createCategory(this.newCat).subscribe(() => {
      this.newCat.name = '';
      this.api.getCategories().subscribe((r) => this.categories.set(r.data || []));
      this.toast.success('Category added');
    });
  }

  deleteCategory(id: string): void {
    this.api.deleteCategory(id).subscribe(() => {
      this.categories.update((list) => list.filter((c) => c._id !== id));
    });
  }
}

