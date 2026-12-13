import { Injectable, inject, signal, OnDestroy } from '@angular/core';
import { io, Socket } from 'socket.io-client';
import { Subject } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from './auth.service';
import { AppNotification, ChatMessage } from '../models';

@Injectable({ providedIn: 'root' })
export class SocketService implements OnDestroy {
  private auth = inject(AuthService);
  private socket: Socket | null = null;

  readonly unreadNotifications = signal<number>(0);
  readonly message$ = new Subject<ChatMessage>();
  readonly notification$ = new Subject<AppNotification>();
  readonly typing$ = new Subject<{ conversationId: string; userId: string; fullName: string; isTyping: boolean }>();

  connect(): void {
    const token = this.auth.getToken();
    if (!token || this.socket?.connected) return;

    const baseUrl = environment.socketUrl || window.location.origin;
    this.socket = io(baseUrl, {
      auth: { token },
      transports: ['websocket', 'polling']
    });

    this.socket.on('message:new', (msg: ChatMessage) => {
      this.message$.next(msg);
    });

    this.socket.on('notification:new', (notif: AppNotification) => {
      this.unreadNotifications.update((c) => c + 1);
      this.notification$.next(notif);
    });

    this.socket.on('typing:update', (data: any) => {
      this.typing$.next(data);
    });
  }

  joinConversation(conversationId: string): void {
    this.socket?.emit('conversation:join', conversationId);
  }

  leaveConversation(conversationId: string): void {
    this.socket?.emit('conversation:leave', conversationId);
  }

  emitTyping(conversationId: string, isTyping: boolean): void {
    this.socket?.emit(isTyping ? 'typing:start' : 'typing:stop', { conversationId });
  }

  disconnect(): void {
    this.socket?.disconnect();
    this.socket = null;
  }

  ngOnDestroy(): void {
    this.disconnect();
  }
}

