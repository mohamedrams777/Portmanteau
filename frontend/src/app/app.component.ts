import { Component, inject, OnInit } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ToastContainerComponent } from './shared/components/toast-container.component';
import { ThemeService } from './core/services/theme.service';
import { AuthService } from './core/services/auth.service';
import { SocketService } from './core/services/socket.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, ToastContainerComponent],
  template: `
    <app-toast-container />
    <router-outlet />
  `
})
export class AppComponent implements OnInit {
  private theme = inject(ThemeService);
  private auth = inject(AuthService);
  private socket = inject(SocketService);

  ngOnInit(): void {
    void this.theme;
    if (this.auth.isAuthenticated()) {
      this.socket.connect();
      this.auth.refreshMe().subscribe({ error: () => {} });
    }
  }
}

