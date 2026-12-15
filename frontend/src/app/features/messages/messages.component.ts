import { Component, inject, signal, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { Subscription } from 'rxjs';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { SocketService } from '../../core/services/socket.service';
import { ToastService } from '../../core/services/toast.service';
import { Conversation, ChatMessage } from '../../core/models';
import { AvatarComponent } from '../../shared/components/avatar.component';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';

@Component({
  selector: 'app-messages',
  standalone: true,
  imports: [CommonModule, FormsModule, AvatarComponent, EmptyStateComponent],
  template: `
    <div class="surface-card overflow-hidden grid md:grid-cols-12 h-[calc(100vh-10rem)] min-h-[520px]">
      <!-- Conversation List -->
      <div class="md:col-span-4 border-r border-slate-200 dark:border-slate-800 flex flex-col">
        <div class="p-4 border-b border-slate-200 dark:border-slate-800">
          <h1 class="font-extrabold text-base">Private Messages</h1>
          <p class="text-xs text-slate-500">End-to-end authorized collaboration rooms</p>
        </div>
        <div class="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/70">
          @if (conversations().length === 0) {
            <div class="p-6 text-center text-xs text-slate-500">
              No conversations yet. Message a creator or brand from Explore or accept an application.
            </div>
          } @else {
            @for (conv of conversations(); track conv._id) {
              <button
                type="button"
                (click)="selectConversation(conv)"
                class="w-full text-left p-4 flex items-center gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                [ngClass]="selectedConv()?._id === conv._id ? 'bg-brand-50/70 dark:bg-brand-950/40' : ''"
              >
                <app-avatar
                  [src]="getOtherParticipant(conv)?.avatarUrl || ''"
                  [name]="getOtherParticipant(conv)?.fullName || conv.title || 'Chat'"
                  [size]="42"
                />
                <div class="min-w-0 flex-1">
                  <div class="flex items-center justify-between gap-2">
                    <p class="font-bold text-sm truncate">{{ getOtherParticipant(conv)?.fullName || conv.title }}</p>
                    @if ((conv.unreadCount || 0) > 0) {
                      <span class="px-1.5 py-0.5 rounded-full bg-brand-600 text-white text-[10px] font-bold">
                        {{ conv.unreadCount }}
                      </span>
                    }
                  </div>
                  @if (conv.roomType === 'collaboration') {
                    <p class="text-[11px] text-brand-600 dark:text-brand-400 font-semibold truncate">{{ conv.title }}</p>
                  }
                  <p class="text-xs text-slate-500 truncate mt-0.5">{{ conv.lastMessage?.content || 'Start conversation' }}</p>
                </div>
              </button>
            }
          }
        </div>
      </div>

      <!-- Active Chat Room -->
      <div class="md:col-span-8 flex flex-col bg-slate-50/40 dark:bg-slate-950/40">
        @if (!selectedConv()) {
          <div class="flex-1 flex items-center justify-center p-6">
            <app-empty-state
              icon="forum"
              title="Select a conversation"
              description="Choose a collaboration room or direct thread to exchange messages, briefs, and media attachments."
            />
          </div>
        } @else {
          <!-- Chat Header -->
          <div class="p-4 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div class="flex items-center gap-3">
              <app-avatar
                [src]="getOtherParticipant(selectedConv()!)?.avatarUrl || ''"
                [name]="getOtherParticipant(selectedConv()!)?.fullName || 'Partner'"
                [size]="38"
              />
              <div>
                <p class="font-bold text-sm">{{ getOtherParticipant(selectedConv()!)?.fullName }}</p>
                <p class="text-[11px] text-slate-500">
                  {{ selectedConv()?.title || getOtherParticipant(selectedConv()!)?.role }}
                  @if (typingUser()) {
                    • <span class="text-brand-600 font-semibold">{{ typingUser() }} is typing...</span>
                  }
                </p>
              </div>
            </div>
          </div>

          <!-- Messages -->
          <div class="flex-1 overflow-y-auto p-5 space-y-3">
            @for (msg of messages(); track msg._id) {
              <div
                class="flex flex-col max-w-[78%]"
                [class.ml-auto]="isMine(msg)"
                [class.items-end]="isMine(msg)"
              >
                <div
                  class="rounded-2xl px-4 py-2.5 text-sm shadow-sm"
                  [ngClass]="
                    isMine(msg)
                      ? 'bg-brand-600 text-white rounded-br-sm'
                      : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-bl-sm'
                  "
                >
                  @if (msg.content) {
                    <p class="whitespace-pre-line">{{ msg.content }}</p>
                  }
                  @for (att of msg.attachments; track att.url) {
                    <div class="mt-2">
                      @if (att.type === 'image') {
                        <img [src]="att.url" class="max-h-52 rounded-xl" />
                      } @else if (att.type === 'video') {
                        <video [src]="att.url" controls class="max-h-52 rounded-xl"></video>
                      } @else {
                        <a [href]="att.url" target="_blank" class="underline text-xs">
                          📎 {{ att.name || 'Attachment' }}
                        </a>
                      }
                    </div>
                  }
                </div>
                <span class="text-[10px] text-slate-400 mt-1 px-1">
                  {{ msg.createdAt | date: 'shortTime' }}
                </span>
              </div>
            }
          </div>

          <!-- Composer -->
          <form (ngSubmit)="send()" class="p-3.5 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2.5">
            <label class="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer text-slate-500" title="Attach file">
              <span class="material-icons text-xl">attach_file</span>
              <input type="file" class="hidden" (change)="onFileSelected($event)" />
            </label>
            <input
              type="text"
              [(ngModel)]="draft"
              name="draft"
              (input)="onTyping()"
              placeholder="Write a message..."
              class="input-field flex-1"
            />
            <button type="submit" [disabled]="sending() || (!draft.trim() && !attachmentFile)" class="btn-primary px-4">
              <span class="material-icons text-lg">send</span>
            </button>
          </form>
        }
      </div>
    </div>
  `
})
export class MessagesComponent implements OnInit, OnDestroy {
  private api = inject(ApiService);
  private auth = inject(AuthService);
  private socket = inject(SocketService);
  private route = inject(ActivatedRoute);
  private toast = inject(ToastService);

  conversations = signal<Conversation[]>([]);
  selectedConv = signal<Conversation | null>(null);
  messages = signal<ChatMessage[]>([]);
  typingUser = signal('');
  sending = signal(false);

  draft = '';
  attachmentFile: File | null = null;
  private subs: Subscription[] = [];
  private typingTimeout: any;

  ngOnInit(): void {
    this.socket.connect();
    this.loadConversations();

    this.subs.push(
      this.socket.message$.subscribe((msg) => {
        if (this.selectedConv()?._id === msg.conversation) {
          this.messages.update((list) =>
            list.some((m) => m._id === msg._id) ? list : [...list, msg]
          );
        }
        this.loadConversations(false);
      }),
      this.socket.typing$.subscribe((evt) => {
        if (this.selectedConv()?._id === evt.conversationId && evt.userId !== this.auth.currentUser()?._id) {
          this.typingUser.set(evt.isTyping ? evt.fullName : '');
        }
      })
    );
  }

  ngOnDestroy(): void {
    this.subs.forEach((s) => s.unsubscribe());
    if (this.selectedConv()) {
      this.socket.leaveConversation(this.selectedConv()!._id);
    }
  }

  loadConversations(autoSelect = true): void {
    this.api.getConversations().subscribe({
      next: (res) => {
        const list: Conversation[] = res.data || [];
        this.conversations.set(list);
        const queryConvId = this.route.snapshot.queryParamMap.get('c');
        if (autoSelect && list.length > 0) {
          const target = (queryConvId && list.find((c) => c._id === queryConvId)) || list[0];
          this.selectConversation(target);
        }
      }
    });
  }

  selectConversation(conv: Conversation): void {
    if (this.selectedConv()) {
      this.socket.leaveConversation(this.selectedConv()!._id);
    }
    this.selectedConv.set(conv);
    conv.unreadCount = 0;
    this.socket.joinConversation(conv._id);
    this.api.getMessages(conv._id).subscribe({
      next: (res) => this.messages.set(res.data || []),
      error: () => this.toast.error('Failed to load messages.')
    });
  }

  getOtherParticipant(conv: Conversation): any {
    const me = this.auth.currentUser()?._id;
    return conv.participants?.find((p) => p._id !== me) || conv.participants?.[0];
  }

  isMine(msg: ChatMessage): boolean {
    return msg.sender?._id === this.auth.currentUser()?._id;
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.attachmentFile = input.files?.[0] || null;
    if (this.attachmentFile) {
      this.toast.info(`Attached: ${this.attachmentFile.name}`);
    }
  }

  onTyping(): void {
    const conv = this.selectedConv();
    if (!conv) return;
    this.socket.emitTyping(conv._id, true);
    clearTimeout(this.typingTimeout);
    this.typingTimeout = setTimeout(() => this.socket.emitTyping(conv._id, false), 1400);
  }

  send(): void {
    const conv = this.selectedConv();
    if (!conv || (!this.draft.trim() && !this.attachmentFile)) return;
    this.sending.set(true);

    const fd = new FormData();
    fd.append('content', this.draft.trim());
    if (this.attachmentFile) {
      fd.append('attachments', this.attachmentFile);
    }

    this.api.sendMessage(conv._id, fd).subscribe({
      next: (res) => {
        this.sending.set(false);
        this.draft = '';
        this.attachmentFile = null;
        this.messages.update((list) =>
          list.some((m) => m._id === res.data._id) ? list : [...list, res.data]
        );
      },
      error: (err) => {
        this.sending.set(false);
        this.toast.error(err.error?.message || 'Failed to send message.');
      }
    });
  }
}

