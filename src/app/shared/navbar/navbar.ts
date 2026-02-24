import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../core/services/auth';
import { Role, CurrentUser } from '../models/user.model';

interface NavLink {
  label: string;
  route: string;
  icon: string;
}

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive],
  template: `
    <nav class="navbar" *ngIf="authService.isLoggedIn()">
      <div class="nav-brand">
        <span>🇹🇳</span>
        <span>Invest<strong>Platform</strong></span>
      </div>
      <div class="nav-links">
        <ng-container *ngFor="let link of navLinks">
          <a [routerLink]="link.route"
             routerLinkActive="active"
             class="nav-link">
            <span>{{ link.icon }}</span>
            {{ link.label }}
          </a>
        </ng-container>
      </div>
      <div class="nav-right">
        <div class="user-badge" [style.background]="roleColor">
          <span class="avatar">{{ userInitials }}</span>
          <div class="user-info">
            <span class="user-email">{{ currentUser?.email }}</span>
            <span class="user-role">{{ roleLabel }}</span>
          </div>
        </div>
        <button class="btn-logout" (click)="logout()">
          🚪 Déconnexion
        </button>
      </div>
    </nav>
  `,
  styleUrls: ['./navbar.css']
})
export class NavbarComponent implements OnInit {
  currentUser: CurrentUser | null = null;

  private readonly ROLE_MENUS: Record<Role, NavLink[]> = {
    [Role.ADMIN]: [
      { label: 'Dashboard', route: '/admin/dashboard', icon: '🛡️' }
    ],
    [Role.TOURIST]: [
      { label: 'Dashboard', route: '/touriste/dashboard', icon: '🏠' }
    ],
    [Role.INVESTOR]: [
      { label: 'Dashboard', route: '/investisseur/dashboard', icon: '🏠' }
    ],
    [Role.PARTNER]: [
      { label: 'Dashboard', route: '/partenaire-economique/dashboard', icon: '🏠' }
    ],
    [Role.LOCAL_PARTNER]: [
      { label: 'Dashboard', route: '/partenaire-local/dashboard', icon: '🏠' }
    ],
    [Role.INTERNATIONAL_COMPANY]: [
      { label: 'Dashboard', route: '/societe-international/dashboard', icon: '🏠' }
    ]
  };

  private readonly ROLE_LABELS: Record<Role, string> = {
    [Role.ADMIN]: 'Administrateur',
    [Role.TOURIST]: 'Touriste',
    [Role.INVESTOR]: 'Investisseur',
    [Role.PARTNER]: 'Partenaire Économique',
    [Role.LOCAL_PARTNER]: 'Partenaire Local',
    [Role.INTERNATIONAL_COMPANY]: 'Société Internationale'
  };

  private readonly ROLE_COLORS: Record<Role, string> = {
    [Role.ADMIN]: '#c62828',
    [Role.TOURIST]: '#b5451b',
    [Role.INVESTOR]: '#1e3a5f',
    [Role.PARTNER]: '#2d6a4f',
    [Role.LOCAL_PARTNER]: '#7b2d8b',
    [Role.INTERNATIONAL_COMPANY]: '#1a6b8a'
  };

  constructor(public authService: AuthService) {}

  ngOnInit() {
    this.authService.currentUser$.subscribe(user => {
      this.currentUser = user;
    });
  }

  get navLinks(): NavLink[] {
    if (!this.currentUser?.role) return [];
    return this.ROLE_MENUS[this.currentUser.role] || [];
  }

  get roleLabel(): string {
    if (!this.currentUser?.role) return '';
    return this.ROLE_LABELS[this.currentUser.role] || '';
  }

  get roleColor(): string {
    if (!this.currentUser?.role) return '#1e3a5f';
    return this.ROLE_COLORS[this.currentUser.role] || '#1e3a5f';
  }

  get userInitials(): string {
    const u = this.currentUser;
    if (!u) return '?';
    const name = u.nom || u.firstName || u.email || '?';
    return name.charAt(0).toUpperCase();
  }

  logout() {
    this.authService.logout();
  }
}