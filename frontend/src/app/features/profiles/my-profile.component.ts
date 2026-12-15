import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';

@Component({
  selector: 'app-my-profile',
  standalone: true,
  imports: [CommonModule, FormsModule, StatusBadgeComponent],
  template: `
    <div class="max-w-5xl mx-auto space-y-6">
      <div class="flex items-center justify-between">
        <div>
          <h1 class="text-2xl font-extrabold">My Professional Profile</h1>
          <p class="text-sm text-slate-500 dark:text-slate-400">
            Manage your public identity, portfolio, social channels, and resume
          </p>
        </div>
      </div>

      @if (auth.userRole() === 'organization') {
        <!-- Organization Profile Editor -->
        <div class="surface-card p-6 space-y-4">
          <h2 class="text-lg font-extrabold">Organization Details</h2>
          <div class="grid sm:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-semibold mb-1">Organization Name</label>
              <input type="text" [(ngModel)]="orgForm.name" class="input-field" />
            </div>
            <div>
              <label class="block text-xs font-semibold mb-1">Tagline</label>
              <input type="text" [(ngModel)]="orgForm.tagline" class="input-field" />
            </div>
            <div>
              <label class="block text-xs font-semibold mb-1">Industry</label>
              <input type="text" [(ngModel)]="orgForm.industry" class="input-field" />
            </div>
            <div>
              <label class="block text-xs font-semibold mb-1">Business Category</label>
              <input type="text" [(ngModel)]="orgForm.businessCategory" class="input-field" />
            </div>
            <div>
              <label class="block text-xs font-semibold mb-1">Website</label>
              <input type="url" [(ngModel)]="orgForm.website" class="input-field" />
            </div>
            <div>
              <label class="block text-xs font-semibold mb-1">Location</label>
              <input type="text" [(ngModel)]="orgForm.location" class="input-field" />
            </div>
            <div>
              <label class="block text-xs font-semibold mb-1">Logo URL</label>
              <input type="url" [(ngModel)]="orgForm.logoUrl" class="input-field" />
            </div>
            <div>
              <label class="block text-xs font-semibold mb-1">Contact Email</label>
              <input type="email" [(ngModel)]="orgForm.contactEmail" class="input-field" />
            </div>
          </div>
          <div>
            <label class="block text-xs font-semibold mb-1">Company Description</label>
            <textarea [(ngModel)]="orgForm.description" rows="4" class="input-field"></textarea>
          </div>
          <div class="flex justify-end">
            <button type="button" (click)="saveOrg()" [disabled]="saving()" class="btn-primary">
              {{ saving() ? 'Saving...' : 'Save Organization Profile' }}
            </button>
          </div>
        </div>

        <!-- Products & Services Manager -->
        <div class="surface-card p-6 space-y-4">
          <h2 class="text-lg font-extrabold">Products &amp; Services</h2>
          <div class="grid sm:grid-cols-4 gap-3">
            <input type="text" [(ngModel)]="newProduct.name" placeholder="Product name" class="input-field" />
            <input type="text" [(ngModel)]="newProduct.category" placeholder="Category" class="input-field" />
            <input type="url" [(ngModel)]="newProduct.imageUrl" placeholder="Image URL" class="input-field" />
            <button type="button" (click)="addProduct()" class="btn-primary">Add Product</button>
          </div>
          <input type="text" [(ngModel)]="newProduct.description" placeholder="Short product description" class="input-field" />

          <div class="grid sm:grid-cols-2 gap-3 pt-2">
            @for (prod of orgProducts(); track prod._id) {
              <div class="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                <div>
                  <p class="font-bold text-sm">{{ prod.name }}</p>
                  <p class="text-xs text-slate-500">{{ prod.category }} • {{ prod.description }}</p>
                </div>
                <button type="button" (click)="removeProduct(prod._id)" class="text-rose-500 hover:underline text-xs font-semibold">
                  Remove
                </button>
              </div>
            }
          </div>
        </div>
      } @else {
        <!-- Creator / Freelancer Profile Editor -->
        <div class="surface-card p-6 space-y-4">
          <div class="flex items-center justify-between">
            <h2 class="text-lg font-extrabold">Personal &amp; Professional Info</h2>
            <span class="text-xs font-bold text-brand-600">Profile Completion: {{ creatorForm.profileCompletion || 0 }}%</span>
          </div>

          <div class="grid sm:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-semibold mb-1">Display Name</label>
              <input type="text" [(ngModel)]="creatorForm.displayName" class="input-field" />
            </div>
            <div>
              <label class="block text-xs font-semibold mb-1">Professional Headline</label>
              <input type="text" [(ngModel)]="creatorForm.headline" class="input-field" />
            </div>
            <div>
              <label class="block text-xs font-semibold mb-1">Location</label>
              <input type="text" [(ngModel)]="creatorForm.location" class="input-field" />
            </div>
            <div>
              <label class="block text-xs font-semibold mb-1">Years of Experience</label>
              <input type="number" [(ngModel)]="creatorForm.experienceYears" class="input-field" />
            </div>
            <div>
              <label class="block text-xs font-semibold mb-1">Skills (comma separated)</label>
              <input type="text" [(ngModel)]="skillsText" class="input-field" placeholder="Video Editing, Reels, Copywriting" />
            </div>
            <div>
              <label class="block text-xs font-semibold mb-1">Categories (comma separated)</label>
              <input type="text" [(ngModel)]="categoriesText" class="input-field" placeholder="Tech & Gadgets, Lifestyle" />
            </div>
            <div>
              <label class="block text-xs font-semibold mb-1">Expected Min Budget (USD)</label>
              <input type="number" [(ngModel)]="creatorForm.expectedBudgetMin" class="input-field" />
            </div>
            <div>
              <label class="block text-xs font-semibold mb-1">Resume / Media Kit URL</label>
              <input type="url" [(ngModel)]="resumeUrl" class="input-field" placeholder="https://..." />
            </div>
          </div>

          <div>
            <label class="block text-xs font-semibold mb-1">Biography</label>
            <textarea [(ngModel)]="creatorForm.bio" rows="3" class="input-field"></textarea>
          </div>
          <div>
            <label class="block text-xs font-semibold mb-1">Resume Summary</label>
            <textarea [(ngModel)]="resumeSummary" rows="2" class="input-field"></textarea>
          </div>

          <div class="flex justify-end">
            <button type="button" (click)="saveCreator()" [disabled]="saving()" class="btn-primary">
              {{ saving() ? 'Saving...' : 'Save Profile & Resume' }}
            </button>
          </div>
        </div>

        <!-- Social Media Channels -->
        <div class="surface-card p-6 space-y-4">
          <div>
            <h2 class="text-lg font-extrabold">Social Media Integrations</h2>
            <p class="text-xs text-slate-500">
              Connect Instagram, YouTube, or Reddit. Verified metrics are fetched only via official APIs; unconfigured channels save your verified profile link without fabricating stats.
            </p>
          </div>

          <div class="grid sm:grid-cols-3 gap-3">
            <select [(ngModel)]="socialConnect.platform" class="input-field">
              <option value="youtube">YouTube</option>
              <option value="instagram">Instagram</option>
              <option value="reddit">Reddit</option>
            </select>
            <input type="text" [(ngModel)]="socialConnect.handle" placeholder="Channel handle (without @)" class="input-field" />
            <button type="button" (click)="connectSocial()" class="btn-primary">Connect &amp; Sync</button>
          </div>

          <div class="grid md:grid-cols-3 gap-3">
            @for (sa of socialAccounts(); track sa._id) {
              <div class="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
                <div class="flex items-center justify-between">
                  <span class="font-bold text-sm capitalize">{{ sa.platform }}</span>
                  <app-status-badge [status]="sa.verificationStatus" />
                </div>
                <p class="text-xs text-slate-500">&#64;{{ sa.handle }}</p>
                <div class="flex justify-between items-center pt-1">
                  <a [href]="sa.profileUrl" target="_blank" class="text-xs text-brand-600 hover:underline">Open Link</a>
                  <button type="button" (click)="removeSocial(sa.platform)" class="text-xs text-rose-500 hover:underline">Disconnect</button>
                </div>
              </div>
            }
          </div>
        </div>

        <!-- Portfolio & Sample Videos -->
        <div class="grid md:grid-cols-2 gap-6">
          <div class="surface-card p-6 space-y-4">
            <h2 class="text-lg font-extrabold">Add Portfolio Showcase</h2>
            <input type="text" [(ngModel)]="newPortfolio.title" placeholder="Campaign / Project Title" class="input-field" />
            <input type="text" [(ngModel)]="newPortfolio.brandName" placeholder="Brand Name" class="input-field" />
            <input type="url" [(ngModel)]="newPortfolio.mediaUrl" placeholder="Image URL" class="input-field" />
            <input type="text" [(ngModel)]="newPortfolio.campaignResult" placeholder="Outcome / Result (optional)" class="input-field" />
            <textarea [(ngModel)]="newPortfolio.description" rows="2" placeholder="Description" class="input-field"></textarea>
            <button type="button" (click)="addPortfolio()" class="btn-primary w-full">Add to Portfolio</button>

            <div class="space-y-2 pt-2">
              @for (item of portfolioItems(); track item._id) {
                <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 flex items-center justify-between text-xs">
                  <div>
                    <p class="font-bold">{{ item.title }}</p>
                    <p class="text-slate-500">{{ item.brandName }}</p>
                  </div>
                  <button type="button" (click)="deletePortfolio(item._id)" class="text-rose-500 font-semibold">Delete</button>
                </div>
              }
            </div>
          </div>

          <div class="surface-card p-6 space-y-4">
            <h2 class="text-lg font-extrabold">Add Sample Advertisement Video</h2>
            <input type="text" [(ngModel)]="newVideo.title" placeholder="Video Title" class="input-field" />
            <input type="text" [(ngModel)]="newVideo.brandName" placeholder="Brand / Product" class="input-field" />
            <input type="url" [(ngModel)]="newVideo.url" placeholder="MP4 / Video URL" class="input-field" />
            <input type="text" [(ngModel)]="newVideo.duration" placeholder="Duration (e.g. 0:45)" class="input-field" />
            <textarea [(ngModel)]="newVideo.description" rows="2" placeholder="Video notes" class="input-field"></textarea>
            <button type="button" (click)="addSampleVideo()" class="btn-primary w-full">Add Sample Video</button>

            <div class="space-y-2 pt-2">
              @for (v of sampleVideos(); track v._id) {
                <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 flex items-center justify-between text-xs">
                  <div>
                    <p class="font-bold">{{ v.title }}</p>
                    <p class="text-slate-500">{{ v.brandName }} • {{ v.duration }}</p>
                  </div>
                  <button type="button" (click)="deleteSampleVideo(v._id)" class="text-rose-500 font-semibold">Delete</button>
                </div>
              }
            </div>
          </div>
        </div>
      }
    </div>
  `
})
export class MyProfileComponent implements OnInit {
  private api = inject(ApiService);
  auth = inject(AuthService);
  private toast = inject(ToastService);

  saving = signal(false);
  orgForm: any = {};
  orgProducts = signal<any[]>([]);
  newProduct = { name: '', category: '', imageUrl: '', description: '' };

  creatorForm: any = {};
  skillsText = '';
  categoriesText = '';
  resumeSummary = '';
  resumeUrl = '';
  socialAccounts = signal<any[]>([]);
  portfolioItems = signal<any[]>([]);
  sampleVideos = signal<any[]>([]);

  socialConnect = { platform: 'youtube', handle: '' };
  newPortfolio = { title: '', brandName: '', mediaUrl: '', campaignResult: '', description: '' };
  newVideo = { title: '', brandName: '', url: '', duration: '', description: '' };

  ngOnInit(): void {
    const user = this.auth.currentUser();
    if (!user) return;
    if (user.role === 'organization') {
      this.api.getOrganization(user._id).subscribe({
        next: (res) => {
          this.orgForm = { ...res.data.organization };
          this.orgProducts.set(res.data.organization.productsAndServices || []);
        }
      });
    } else {
      this.api.getCreator(user._id).subscribe({
        next: (res) => {
          const p = res.data.profile;
          this.creatorForm = { ...p };
          this.skillsText = (p.skills || []).join(', ');
          this.categoriesText = (p.categories || []).join(', ');
          this.resumeSummary = p.resume?.summary || '';
          this.resumeUrl = p.resume?.resumeUrl || '';
          this.socialAccounts.set(res.data.socialAccounts || []);
          this.portfolioItems.set(p.portfolioItems || []);
          this.sampleVideos.set(p.sampleAdVideos || []);
        }
      });
    }
  }

  saveOrg(): void {
    this.saving.set(true);
    this.api.updateMyOrganization(this.orgForm).subscribe({
      next: () => {
        this.saving.set(false);
        this.toast.success('Organization profile saved!');
      },
      error: (err) => {
        this.saving.set(false);
        this.toast.error(err.error?.message || 'Save failed.');
      }
    });
  }

  addProduct(): void {
    if (!this.newProduct.name.trim()) return;
    this.api.addOrgProduct(this.newProduct).subscribe({
      next: (res) => {
        this.orgProducts.set(res.data);
        this.newProduct = { name: '', category: '', imageUrl: '', description: '' };
        this.toast.success('Product added!');
      }
    });
  }

  removeProduct(id: string): void {
    this.api.removeOrgProduct(id).subscribe({
      next: (res) => this.orgProducts.set(res.data)
    });
  }

  saveCreator(): void {
    this.saving.set(true);
    const payload = {
      ...this.creatorForm,
      skills: this.skillsText.split(',').map((s) => s.trim()).filter(Boolean),
      categories: this.categoriesText.split(',').map((s) => s.trim()).filter(Boolean),
      resume: {
        ...(this.creatorForm.resume || {}),
        summary: this.resumeSummary,
        resumeUrl: this.resumeUrl
      }
    };
    this.api.updateMyCreatorProfile(payload).subscribe({
      next: (res) => {
        this.saving.set(false);
        this.creatorForm = { ...res.data };
        this.toast.success('Profile & resume saved!');
      },
      error: (err) => {
        this.saving.set(false);
        this.toast.error(err.error?.message || 'Save failed.');
      }
    });
  }

  connectSocial(): void {
    if (!this.socialConnect.handle.trim()) return;
    this.api.connectSocialAccount(this.socialConnect).subscribe({
      next: (res) => {
        this.toast.info(res.message);
        this.socialConnect.handle = '';
        this.api.getMySocialAccounts().subscribe((r) => this.socialAccounts.set(r.data || []));
      },
      error: (err) => this.toast.error(err.error?.message || 'Connection failed.')
    });
  }

  removeSocial(platform: string): void {
    this.api.removeSocialAccount(platform).subscribe({
      next: () => {
        this.socialAccounts.update((list) => list.filter((s) => s.platform !== platform));
        this.toast.success('Channel disconnected.');
      }
    });
  }

  addPortfolio(): void {
    if (!this.newPortfolio.title.trim()) return;
    this.api.addPortfolioItem(this.newPortfolio).subscribe({
      next: (res) => {
        this.portfolioItems.set(res.data);
        this.newPortfolio = { title: '', brandName: '', mediaUrl: '', campaignResult: '', description: '' };
        this.toast.success('Portfolio item added!');
      }
    });
  }

  deletePortfolio(id: string): void {
    this.api.deletePortfolioItem(id).subscribe({
      next: (res) => this.portfolioItems.set(res.data)
    });
  }

  addSampleVideo(): void {
    if (!this.newVideo.title.trim() || !this.newVideo.url.trim()) return;
    this.api.addSampleVideo(this.newVideo).subscribe({
      next: (res) => {
        this.sampleVideos.set(res.data);
        this.newVideo = { title: '', brandName: '', url: '', duration: '', description: '' };
        this.toast.success('Sample video added!');
      }
    });
  }

  deleteSampleVideo(id: string): void {
    this.api.deleteSampleVideo(id).subscribe({
      next: (res) => this.sampleVideos.set(res.data)
    });
  }
}

