import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { roleGuard } from './core/guards/role.guard';
import { MainShellComponent } from './layouts/main-shell.component';

export const routes: Routes = [
  {
    path: 'auth',
    children: [
      {
        path: 'login',
        loadComponent: () =>
          import('./features/auth/login.component').then((m) => m.LoginComponent)
      },
      {
        path: 'register',
        loadComponent: () =>
          import('./features/auth/register.component').then((m) => m.RegisterComponent)
      },
      {
        path: 'forgot-password',
        loadComponent: () =>
          import('./features/auth/forgot-password.component').then(
            (m) => m.ForgotPasswordComponent
          )
      },
      { path: '', redirectTo: 'login', pathMatch: 'full' }
    ]
  },
  {
    path: '',
    component: MainShellComponent,
    canActivate: [authGuard],
    children: [
      {
        path: 'feed',
        loadComponent: () =>
          import('./features/feed/feed.component').then((m) => m.FeedComponent)
      },
      {
        path: 'explore',
        loadComponent: () =>
          import('./features/explore/explore.component').then((m) => m.ExploreComponent)
      },
      {
        path: 'campaigns',
        loadComponent: () =>
          import('./features/campaigns/campaigns-list.component').then(
            (m) => m.CampaignsListComponent
          )
      },
      {
        path: 'campaigns/new',
        canActivate: [roleGuard('organization')],
        loadComponent: () =>
          import('./features/campaigns/campaign-form.component').then(
            (m) => m.CampaignFormComponent
          )
      },
      {
        path: 'campaigns/:id',
        loadComponent: () =>
          import('./features/campaigns/campaign-detail.component').then(
            (m) => m.CampaignDetailComponent
          )
      },
      {
        path: 'organizations/:id',
        loadComponent: () =>
          import('./features/organizations/organization-profile.component').then(
            (m) => m.OrganizationProfileComponent
          )
      },
      {
        path: 'creators/:id',
        loadComponent: () =>
          import('./features/profiles/creator-profile.component').then(
            (m) => m.CreatorProfileComponent
          )
      },
      {
        path: 'profile',
        loadComponent: () =>
          import('./features/profiles/my-profile.component').then(
            (m) => m.MyProfileComponent
          )
      },
      {
        path: 'dashboard/organization',
        canActivate: [roleGuard('organization')],
        loadComponent: () =>
          import('./features/organizations/organization-dashboard.component').then(
            (m) => m.OrganizationDashboardComponent
          )
      },
      {
        path: 'dashboard/influencer',
        canActivate: [roleGuard('influencer')],
        loadComponent: () =>
          import('./features/influencers/influencer-dashboard.component').then(
            (m) => m.InfluencerDashboardComponent
          )
      },
      {
        path: 'dashboard/freelancer',
        canActivate: [roleGuard('freelancer')],
        loadComponent: () =>
          import('./features/freelancers/freelancer-dashboard.component').then(
            (m) => m.FreelancerDashboardComponent
          )
      },
      {
        path: 'applications',
        loadComponent: () =>
          import('./features/applications/applications.component').then(
            (m) => m.ApplicationsComponent
          )
      },
      {
        path: 'messages',
        loadComponent: () =>
          import('./features/messages/messages.component').then(
            (m) => m.MessagesComponent
          )
      },
      {
        path: 'notifications',
        loadComponent: () =>
          import('./features/notifications/notifications.component').then(
            (m) => m.NotificationsComponent
          )
      },
      {
        path: 'settings',
        loadComponent: () =>
          import('./features/settings/settings.component').then(
            (m) => m.SettingsComponent
          )
      },
      {
        path: 'admin',
        canActivate: [roleGuard('admin')],
        loadComponent: () =>
          import('./features/admin/admin-dashboard.component').then(
            (m) => m.AdminDashboardComponent
          )
      },
      { path: '', redirectTo: 'feed', pathMatch: 'full' }
    ]
  },
  { path: '**', redirectTo: 'feed' }
];

