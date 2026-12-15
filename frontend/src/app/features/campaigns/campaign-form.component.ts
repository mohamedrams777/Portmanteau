import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { ApiService } from '../../core/services/api.service';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-campaign-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  template: `
    <div class="max-w-3xl mx-auto surface-card p-6 sm:p-8 space-y-6">
      <div class="flex items-center justify-between">
        <div>
          <h1 class="text-2xl font-extrabold">Launch Advertising Campaign</h1>
          <p class="text-sm text-slate-500 dark:text-slate-400">
            Publish a Brand Ambassador or Brand Collaborator opportunity
          </p>
        </div>
        <a routerLink="/campaigns" class="btn-outline text-xs">Cancel</a>
      </div>

      <form [formGroup]="form" (ngSubmit)="submit()" class="space-y-5">
        <div>
          <label class="block text-xs font-semibold mb-1.5">Campaign Title</label>
          <input type="text" formControlName="title" class="input-field" placeholder="e.g. Summer Wireless Launch — Brand Ambassador" />
        </div>

        <div class="grid sm:grid-cols-3 gap-4">
          <div>
            <label class="block text-xs font-semibold mb-1.5">Collaboration Category</label>
            <select formControlName="collaborationType" class="input-field">
              <option value="brand_ambassador">Brand Ambassador (Long-Term)</option>
              <option value="brand_collaborator">Brand Collaborator (Project)</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-semibold mb-1.5">Target Talent</label>
            <select formControlName="targetRole" class="input-field">
              <option value="both">Influencers &amp; Freelancers</option>
              <option value="influencer">Influencers Only</option>
              <option value="freelancer">Freelancers Only</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-semibold mb-1.5">Category / Niche</label>
            <input type="text" formControlName="category" class="input-field" placeholder="e.g. Tech & Gadgets" />
          </div>
        </div>

        <div>
          <label class="block text-xs font-semibold mb-1.5">Campaign Description</label>
          <textarea formControlName="description" rows="4" class="input-field" placeholder="Describe your product, goals, and ideal creator partnership..."></textarea>
        </div>

        <div class="grid sm:grid-cols-4 gap-4">
          <div>
            <label class="block text-xs font-semibold mb-1.5">Min Budget (USD)</label>
            <input type="number" formControlName="budgetMin" class="input-field" />
          </div>
          <div>
            <label class="block text-xs font-semibold mb-1.5">Max Budget (USD)</label>
            <input type="number" formControlName="budgetMax" class="input-field" />
          </div>
          <div>
            <label class="block text-xs font-semibold mb-1.5">Compensation Type</label>
            <select formControlName="compensationType" class="input-field">
              <option value="fixed">Fixed Fee</option>
              <option value="monthly">Monthly Retainer</option>
              <option value="product_plus_fee">Product + Fee</option>
              <option value="commission">Commission</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-semibold mb-1.5">Duration</label>
            <input type="text" formControlName="duration" class="input-field" placeholder="e.g. 4 weeks" />
          </div>
        </div>

        <div class="grid sm:grid-cols-3 gap-4">
          <div>
            <label class="block text-xs font-semibold mb-1.5">Min Followers</label>
            <input type="number" formControlName="minFollowers" class="input-field" />
          </div>
          <div>
            <label class="block text-xs font-semibold mb-1.5">Min Engagement %</label>
            <input type="number" step="0.1" formControlName="minEngagementRate" class="input-field" />
          </div>
          <div>
            <label class="block text-xs font-semibold mb-1.5">Location</label>
            <input type="text" formControlName="location" class="input-field" placeholder="Remote" />
          </div>
        </div>

        <div>
          <label class="block text-xs font-semibold mb-1.5">Required Platforms</label>
          <div class="flex flex-wrap gap-3">
            @for (plat of ['instagram', 'youtube', 'reddit']; track plat) {
              <label class="inline-flex items-center gap-2 text-sm cursor-pointer">
                <input type="checkbox" [checked]="selectedPlatforms.has(plat)" (change)="togglePlatform(plat)" class="rounded text-brand-600" />
                <span class="capitalize">{{ plat }}</span>
              </label>
            }
          </div>
        </div>

        <div class="grid sm:grid-cols-2 gap-4">
          <div>
            <label class="block text-xs font-semibold mb-1.5">Required Skills (comma separated)</label>
            <input type="text" formControlName="requiredSkillsText" class="input-field" placeholder="YouTube Reviews, Video Editing" />
          </div>
          <div>
            <label class="block text-xs font-semibold mb-1.5">Deliverables (comma separated)</label>
            <input type="text" formControlName="deliverablesText" class="input-field" placeholder="1x Hero Reel, 3x Product Stills" />
          </div>
        </div>

        <div>
          <label class="block text-xs font-semibold mb-1.5">Product Image URL (optional)</label>
          <input type="url" formControlName="imageUrl" class="input-field" placeholder="https://..." />
        </div>

        <div class="flex justify-end gap-3 pt-2">
          <a routerLink="/campaigns" class="btn-secondary">Cancel</a>
          <button type="submit" [disabled]="saving() || form.invalid" class="btn-primary px-6">
            {{ saving() ? 'Publishing...' : 'Publish Campaign' }}
          </button>
        </div>
      </form>
    </div>
  `
})
export class CampaignFormComponent {
  private fb = inject(FormBuilder);
  private api = inject(ApiService);
  private toast = inject(ToastService);
  private router = inject(Router);

  saving = signal(false);
  selectedPlatforms = new Set<string>(['instagram', 'youtube']);

  form = this.fb.group({
    title: ['', Validators.required],
    collaborationType: ['brand_collaborator', Validators.required],
    targetRole: ['both', Validators.required],
    category: ['Consumer Tech', Validators.required],
    description: ['', Validators.required],
    budgetMin: [1000],
    budgetMax: [2500],
    compensationType: ['fixed'],
    duration: ['4 weeks'],
    minFollowers: [5000],
    minEngagementRate: [2.5],
    location: ['Remote'],
    requiredSkillsText: [''],
    deliverablesText: [''],
    imageUrl: ['']
  });

  togglePlatform(p: string): void {
    if (this.selectedPlatforms.has(p)) this.selectedPlatforms.delete(p);
    else this.selectedPlatforms.add(p);
  }

  submit(): void {
    if (this.form.invalid) return;
    this.saving.set(true);
    const v = this.form.value;

    const payload = {
      title: v.title,
      collaborationType: v.collaborationType,
      targetRole: v.targetRole,
      category: v.category,
      description: v.description,
      requiredPlatforms: Array.from(this.selectedPlatforms),
      requiredSkills: (v.requiredSkillsText || '').split(',').map((s) => s.trim()).filter(Boolean),
      deliverables: (v.deliverablesText || '').split(',').map((s) => s.trim()).filter(Boolean),
      minFollowers: Number(v.minFollowers) || 0,
      minEngagementRate: Number(v.minEngagementRate) || 0,
      budget: {
        min: Number(v.budgetMin) || 0,
        max: Number(v.budgetMax) || 0,
        currency: 'USD',
        compensationType: v.compensationType
      },
      duration: v.duration,
      location: v.location,
      media: v.imageUrl ? [{ mediaType: 'image', url: v.imageUrl }] : []
    };

    this.api.createCampaign(payload).subscribe({
      next: (res) => {
        this.saving.set(false);
        this.toast.success('Campaign published & announced to feed!');
        this.router.navigate(['/campaigns', res.data._id]);
      },
      error: (err) => {
        this.saving.set(false);
        this.toast.error(err.error?.message || 'Failed to publish campaign.');
      }
    });
  }
}

