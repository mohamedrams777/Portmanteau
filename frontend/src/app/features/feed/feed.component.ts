import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { Post } from '../../core/models';
import { AvatarComponent } from '../../shared/components/avatar.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';
import { LoadingSkeletonComponent } from '../../shared/components/loading-skeleton.component';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';

@Component({
  selector: 'app-feed',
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
    <div class="grid lg:grid-cols-12 gap-6">
      <!-- Central Feed Column -->
      <div class="lg:col-span-8 space-y-5">
        <!-- Category Tabs -->
        <div class="surface-card p-2 flex items-center gap-1.5 overflow-x-auto">
          @for (tab of categories; track tab.value) {
            <button
              type="button"
              (click)="selectCategory(tab.value)"
              class="px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap transition-all"
              [ngClass]="
                activeCategory() === tab.value
                  ? 'bg-brand-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              "
            >
              {{ tab.label }}
            </button>
          }
        </div>

        <!-- Post Composer -->
        @if (auth.currentUser(); as me) {
          <div class="surface-card p-5">
            <div class="flex items-start gap-3.5">
              <app-avatar [src]="me.avatarUrl || ''" [name]="me.fullName" [size]="42" [verified]="me.isVerified" />
              <div class="flex-1 space-y-3">
                <input
                  type="text"
                  [(ngModel)]="newTitle"
                  placeholder="Headline or campaign title (optional)"
                  class="input-field py-2 text-sm font-semibold"
                />
                <textarea
                  [(ngModel)]="newContent"
                  rows="3"
                  placeholder="Share a product launch, campaign opportunity, promotional video, or creative milestone..."
                  class="input-field resize-none"
                ></textarea>

                <div class="grid sm:grid-cols-3 gap-2.5">
                  <select [(ngModel)]="newPostType" class="input-field py-2 text-xs">
                    <option value="text">General Update</option>
                    <option value="product_promotion">Product Promotion</option>
                    <option value="campaign_announcement">Campaign Announcement</option>
                    <option value="portfolio_showcase">Portfolio Showcase</option>
                    <option value="image">Image Post</option>
                    <option value="video">Video / Reel</option>
                  </select>
                  <input
                    type="text"
                    [(ngModel)]="newTags"
                    placeholder="Tags (comma separated)"
                    class="input-field py-2 text-xs"
                  />
                  <input
                    type="url"
                    [(ngModel)]="newMediaUrl"
                    placeholder="Media URL (optional)"
                    class="input-field py-2 text-xs"
                  />
                </div>

                <div class="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <label class="btn-outline text-xs py-1.5 px-3 cursor-pointer">
                    <span class="material-icons text-base">add_photo_alternate</span>
                    <span>{{ selectedFiles.length ? selectedFiles.length + ' file(s) selected' : 'Upload Image / Video' }}</span>
                    <input type="file" multiple accept="image/*,video/*" class="hidden" (change)="onFilesSelected($event)" />
                  </label>

                  <button
                    type="button"
                    (click)="publishPost()"
                    [disabled]="posting() || !newContent.trim()"
                    class="btn-primary text-xs py-2 px-5"
                  >
                    <span class="material-icons text-base">send</span>
                    <span>{{ posting() ? 'Publishing...' : 'Publish Post' }}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        }

        <!-- Feed Search Bar -->
        <div class="flex gap-2">
          <div class="relative flex-1">
            <span class="material-icons text-slate-400 text-lg absolute left-3.5 top-1/2 -translate-y-1/2">search</span>
            <input
              type="text"
              [(ngModel)]="searchQuery"
              (keyup.enter)="loadPosts()"
              placeholder="Search feed posts, #tags, or updates..."
              class="input-field pl-10"
            />
          </div>
          <button type="button" (click)="loadPosts()" class="btn-secondary">Filter</button>
        </div>

        <!-- Feed Stream -->
        @if (loading()) {
          <app-loading-skeleton [count]="3" />
        } @else if (posts().length === 0) {
          <app-empty-state
            icon="dynamic_feed"
            title="No posts in this feed yet"
            description="Follow creators and brands or switch feed categories to explore active opportunities and showcases."
            actionLabel="Explore Network"
            (action)="selectCategory('all')"
          />
        } @else {
          <div class="space-y-5">
            @for (post of posts(); track post._id) {
              <article class="surface-card overflow-hidden">
                <!-- Post Header -->
                <div class="p-5 pb-3 flex items-start justify-between gap-3">
                  <div class="flex items-center gap-3 min-w-0">
                    <a [routerLink]="getProfileLink(post.author)" class="shrink-0">
                      <app-avatar
                        [src]="post.author?.avatarUrl || ''"
                        [name]="post.author?.fullName || 'User'"
                        [size]="44"
                        [verified]="!!post.author?.isVerified"
                      />
                    </a>
                    <div class="min-w-0">
                      <div class="flex items-center gap-2 flex-wrap">
                        <a
                          [routerLink]="getProfileLink(post.author)"
                          class="font-bold text-sm text-slate-900 dark:text-white hover:text-brand-600 truncate"
                        >
                          {{ post.author?.fullName }}
                        </a>
                        <app-status-badge [status]="post.authorRole" />
                        @if (post.isDemoData) {
                          <span class="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500">
                            Demo Sample
                          </span>
                        }
                      </div>
                      <p class="text-xs text-slate-500 dark:text-slate-400">
                        {{ post.postType.replace('_', ' ') | titlecase }} • {{ post.createdAt | date: 'mediumDate' }}
                      </p>
                    </div>
                  </div>

                  <div class="flex items-center gap-2 shrink-0">
                    @if (auth.currentUser()?._id !== post.author?._id) {
                      <button
                        type="button"
                        (click)="toggleFollow(post)"
                        class="text-xs font-semibold px-3 py-1.5 rounded-xl transition-all"
                        [ngClass]="
                          post.isFollowingAuthor
                            ? 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                            : 'bg-brand-50 dark:bg-brand-950/60 text-brand-700 dark:text-brand-300 hover:bg-brand-100'
                        "
                      >
                        {{ post.isFollowingAuthor ? 'Following' : '+ Follow' }}
                      </button>
                    }
                    <button
                      type="button"
                      (click)="reportPost(post)"
                      class="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                      title="Report post"
                    >
                      <span class="material-icons text-base">flag</span>
                    </button>
                  </div>
                </div>

                <!-- Post Text -->
                <div class="px-5 pb-3 space-y-2">
                  @if (post.title) {
                    <h3 class="text-base font-bold text-slate-900 dark:text-white">{{ post.title }}</h3>
                  }
                  <p class="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-line leading-relaxed">
                    {{ post.content }}
                  </p>
                  @if (post.tags?.length) {
                    <div class="flex flex-wrap gap-1.5 pt-1">
                      @for (tag of post.tags; track tag) {
                        <span class="text-xs font-medium text-brand-600 dark:text-brand-400">#{{ tag }}</span>
                      }
                    </div>
                  }
                </div>

                <!-- Linked Campaign Banner -->
                @if (post.linkedCampaign) {
                  <div class="mx-5 mb-3 p-3.5 rounded-xl bg-brand-50/70 dark:bg-brand-950/40 border border-brand-100 dark:border-brand-900/50 flex items-center justify-between gap-3">
                    <div>
                      <p class="text-xs font-bold text-brand-700 dark:text-brand-300 uppercase tracking-wide">
                        Linked Campaign Opportunity
                      </p>
                      <p class="text-sm font-bold text-slate-900 dark:text-white">{{ post.linkedCampaign.title }}</p>
                    </div>
                    <a [routerLink]="['/campaigns', post.linkedCampaign._id]" class="btn-primary text-xs py-1.5 px-3 shrink-0">
                      View Details
                    </a>
                  </div>
                }

                <!-- Media Preview -->
                @if (post.media?.length) {
                  <div class="bg-slate-100 dark:bg-slate-950 border-y border-slate-200/70 dark:border-slate-800">
                    @for (m of post.media; track m.url) {
                      @if (m.mediaType === 'video') {
                        <video [src]="m.url" controls class="w-full max-h-[440px] object-contain bg-black"></video>
                      } @else {
                        <img [src]="m.url" [alt]="post.title || 'Post media'" class="w-full max-h-[460px] object-cover" />
                      }
                    }
                  </div>
                }

                <!-- Engagement Bar -->
                <div class="px-5 py-3 flex items-center justify-between border-t border-slate-100 dark:border-slate-800/80 text-xs font-semibold text-slate-600 dark:text-slate-400">
                  <div class="flex items-center gap-4">
                    <button
                      type="button"
                      (click)="toggleLike(post)"
                      class="inline-flex items-center gap-1.5 hover:text-rose-600 transition-colors"
                      [class.text-rose-600]="post.isLiked"
                    >
                      <span class="material-icons text-lg">{{ post.isLiked ? 'favorite' : 'favorite_border' }}</span>
                      <span>{{ post.likesCount }}</span>
                    </button>

                    <button
                      type="button"
                      (click)="toggleComments(post._id)"
                      class="inline-flex items-center gap-1.5 hover:text-brand-600 transition-colors"
                    >
                      <span class="material-icons text-lg">chat_bubble_outline</span>
                      <span>{{ post.commentsCount }}</span>
                    </button>

                    <button
                      type="button"
                      (click)="sharePost(post)"
                      class="inline-flex items-center gap-1.5 hover:text-brand-600 transition-colors"
                    >
                      <span class="material-icons text-lg">share</span>
                      <span>{{ post.sharesCount }}</span>
                    </button>
                  </div>

                  <a [routerLink]="getProfileLink(post.author)" class="text-brand-600 dark:text-brand-400 hover:underline">
                    View Profile →
                  </a>
                </div>

                <!-- Comments Section -->
                @if (expandedComments()[post._id]) {
                  <div class="px-5 py-4 bg-slate-50/70 dark:bg-slate-950/60 border-t border-slate-200/60 dark:border-slate-800 space-y-3">
                    @for (c of post.comments; track c._id) {
                      <div class="flex items-start gap-2.5 text-xs">
                        <app-avatar [src]="c.author?.avatarUrl || ''" [name]="c.author?.fullName || 'U'" [size]="28" />
                        <div class="flex-1 bg-white dark:bg-slate-900 rounded-xl px-3 py-2 border border-slate-200/70 dark:border-slate-800">
                          <span class="font-bold text-slate-900 dark:text-white">{{ c.author?.fullName }}</span>
                          <p class="text-slate-700 dark:text-slate-300 mt-0.5">{{ c.content }}</p>
                        </div>
                      </div>
                    }
                    <div class="flex gap-2 pt-1">
                      <input
                        type="text"
                        [(ngModel)]="commentDrafts[post._id]"
                        (keyup.enter)="submitComment(post)"
                        placeholder="Write a thoughtful comment..."
                        class="input-field py-2 text-xs"
                      />
                      <button type="button" (click)="submitComment(post)" class="btn-primary text-xs py-2 px-3.5">
                        Post
                      </button>
                    </div>
                  </div>
                }
              </article>
            }
          </div>
        }
      </div>

      <!-- Right Discovery Panel -->
      <aside class="lg:col-span-4 space-y-5">
        <div class="surface-card p-5 space-y-4">
          <div class="flex items-center justify-between">
            <h3 class="font-bold text-sm text-slate-900 dark:text-white">Open Brand Campaigns</h3>
            <a routerLink="/campaigns" class="text-xs font-semibold text-brand-600 hover:underline">View all</a>
          </div>
          @for (camp of featuredCampaigns(); track camp._id) {
            <a
              [routerLink]="['/campaigns', camp._id]"
              class="block p-3.5 rounded-xl border border-slate-200/70 dark:border-slate-800 hover:border-brand-300 dark:hover:border-brand-700 transition-colors"
            >
              <div class="flex items-center justify-between gap-2">
                <span class="text-[11px] font-bold text-brand-600 dark:text-brand-400 uppercase">
                  {{ camp.collaborationType === 'brand_ambassador' ? 'Brand Ambassador' : 'Collaborator' }}
                </span>
                <span class="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                  \${{ camp.budget?.min }}–\${{ camp.budget?.max }}
                </span>
              </div>
              <p class="font-bold text-sm mt-1 line-clamp-1">{{ camp.title }}</p>
              <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {{ camp.organization?.name }} • {{ camp.category }}
              </p>
            </a>
          }
        </div>

        <div class="surface-card p-5 space-y-3">
          <div class="flex items-center justify-between">
            <h3 class="font-bold text-sm text-slate-900 dark:text-white">Featured Creators</h3>
            <a routerLink="/explore" class="text-xs font-semibold text-brand-600 hover:underline">Explore</a>
          </div>
          @for (c of featuredCreators(); track c._id) {
            <a
              [routerLink]="['/creators', c.user?._id]"
              class="flex items-center gap-3 p-2.5 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
            >
              <app-avatar [src]="c.user?.avatarUrl || ''" [name]="c.displayName" [size]="40" [verified]="!!c.user?.isVerified" />
              <div class="min-w-0 flex-1">
                <p class="font-bold text-sm truncate">{{ c.displayName }}</p>
                <p class="text-xs text-slate-500 dark:text-slate-400 truncate">{{ c.headline }}</p>
              </div>
              <app-status-badge [status]="c.creatorType" />
            </a>
          }
        </div>
      </aside>
    </div>
  `
})
export class FeedComponent implements OnInit {
  private api = inject(ApiService);
  auth = inject(AuthService);
  private toast = inject(ToastService);

  categories = [
    { label: 'All Updates', value: 'all' },
    { label: 'Organizations', value: 'organizations' },
    { label: 'Influencers', value: 'influencers' },
    { label: 'Freelancers', value: 'freelancers' },
    { label: 'Campaigns & Opportunities', value: 'campaigns' },
    { label: 'Following', value: 'following' }
  ];

  activeCategory = signal('all');
  loading = signal(true);
  posting = signal(false);
  posts = signal<Post[]>([]);
  featuredCampaigns = signal<any[]>([]);
  featuredCreators = signal<any[]>([]);
  expandedComments = signal<Record<string, boolean>>({});
  commentDrafts: Record<string, string> = {};

  searchQuery = '';
  newTitle = '';
  newContent = '';
  newPostType = 'text';
  newTags = '';
  newMediaUrl = '';
  selectedFiles: File[] = [];

  ngOnInit(): void {
    this.loadPosts();
    this.api.listCampaigns({ limit: 4 }).subscribe({
      next: (res) => this.featuredCampaigns.set(res.data || []),
      error: () => {}
    });
    this.api.listCreators({ limit: 4 }).subscribe({
      next: (res) => this.featuredCreators.set(res.data || []),
      error: () => {}
    });
  }

  selectCategory(cat: string): void {
    this.activeCategory.set(cat);
    this.loadPosts();
  }

  loadPosts(): void {
    this.loading.set(true);
    const query: any = { limit: 20 };
    if (this.activeCategory() !== 'all') query.category = this.activeCategory();
    if (this.searchQuery.trim()) query.q = this.searchQuery.trim();

    this.api.getFeed(query).subscribe({
      next: (res) => {
        this.posts.set(res.data || []);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.toast.error('Failed to load social feed.');
      }
    });
  }

  onFilesSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.selectedFiles = input.files ? Array.from(input.files) : [];
  }

  publishPost(): void {
    if (!this.newContent.trim()) return;
    this.posting.set(true);

    const fd = new FormData();
    fd.append('title', this.newTitle.trim());
    fd.append('content', this.newContent.trim());
    fd.append('postType', this.newPostType);
    if (this.newTags.trim()) fd.append('tags', this.newTags.trim());
    if (this.newMediaUrl.trim()) fd.append('mediaUrl', this.newMediaUrl.trim());
    for (const file of this.selectedFiles) {
      fd.append('mediaFiles', file);
    }

    this.api.createPost(fd).subscribe({
      next: (res) => {
        this.posting.set(false);
        this.posts.update((list) => [res.data, ...list]);
        this.newTitle = '';
        this.newContent = '';
        this.newTags = '';
        this.newMediaUrl = '';
        this.selectedFiles = [];
        this.toast.success('Post published to feed!');
      },
      error: (err) => {
        this.posting.set(false);
        this.toast.error(err.error?.message || 'Could not publish post.');
      }
    });
  }

  toggleLike(post: Post): void {
    this.api.toggleLike(post._id).subscribe({
      next: (res) => {
        post.isLiked = res.data.liked;
        post.likesCount = res.data.likesCount;
      },
      error: () => this.toast.error('Please sign in to like posts.')
    });
  }

  toggleComments(postId: string): void {
    this.expandedComments.update((m) => ({ ...m, [postId]: !m[postId] }));
  }

  submitComment(post: Post): void {
    const text = (this.commentDrafts[post._id] || '').trim();
    if (!text) return;

    this.api.addComment(post._id, text).subscribe({
      next: (res) => {
        post.comments = res.data.comments;
        post.commentsCount = res.data.commentsCount;
        this.commentDrafts[post._id] = '';
      },
      error: (err) => this.toast.error(err.error?.message || 'Failed to add comment.')
    });
  }

  sharePost(post: Post): void {
    this.api.sharePost(post._id).subscribe({
      next: (res) => {
        post.sharesCount = res.data.sharesCount;
        navigator.clipboard?.writeText(window.location.href).catch(() => {});
        this.toast.success('Post link copied & shared!');
      },
      error: () => {}
    });
  }

  toggleFollow(post: Post): void {
    if (!post.author?._id) return;
    this.api.toggleFollow(post.author._id).subscribe({
      next: (res) => {
        const following = res.data.following;
        this.posts.update((list) =>
          list.map((p) =>
            p.author?._id === post.author._id ? { ...p, isFollowingAuthor: following } : p
          )
        );
        this.toast.success(following ? `Following ${post.author.fullName}` : `Unfollowed ${post.author.fullName}`);
      },
      error: (err) => this.toast.error(err.error?.message || 'Could not update follow status.')
    });
  }

  reportPost(post: Post): void {
    this.api
      .createReport({
        targetType: 'post',
        targetId: post._id,
        reason: 'Inappropriate or spam content'
      })
      .subscribe({
        next: () => this.toast.info('Post reported to Portmanteau moderation team.'),
        error: () => this.toast.error('Could not submit report.')
      });
  }

  getProfileLink(author: any): any[] {
    if (!author) return ['/explore'];
    return author.role === 'organization'
      ? ['/organizations', author._id]
      : ['/creators', author._id];
  }
}

