import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Router } from '@angular/router';
import { BehaviorSubject, Observable, tap, catchError, throwError } from 'rxjs';
import { KeycloakService } from './keycloak';
import {
  Role,
  RegisterRequest,
  AuthResponse,
  CurrentUser
} from '../../shared/models/user.model';

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  private readonly API_URL = 'http://localhost:8089/api';

  // Endpoints d'inscription (INCHANGÉS)
  private readonly REGISTER_ENDPOINTS: Record<Role, string> = {
    [Role.ADMIN]: `${this.API_URL}/admin/register`,
    [Role.TOURIST]: `${this.API_URL}/touristes/register`,
    [Role.INVESTOR]: `${this.API_URL}/investisseurs/register`,
    [Role.PARTNER]: `${this.API_URL}/partenaires-economiques/register`,
    [Role.LOCAL_PARTNER]: `${this.API_URL}/partenaires-locaux/register`,
    [Role.INTERNATIONAL_COMPANY]: `${this.API_URL}/societes-internationales/register`,
  };

  // Endpoints de login par rôle
  private readonly LOGIN_ENDPOINTS: Record<Role, string> = {
    [Role.ADMIN]: `${this.API_URL}/admin/login`,
    [Role.TOURIST]: `${this.API_URL}/touristes/login`,
    [Role.INVESTOR]: `${this.API_URL}/auth/login`,
    [Role.PARTNER]: `${this.API_URL}/partenaires-economiques/login`,
    [Role.LOCAL_PARTNER]: `${this.API_URL}/partenaires-locaux/login`,
    [Role.INTERNATIONAL_COMPANY]: `${this.API_URL}/international-companies/login`,
  };

  // Routes par rôle (fallback)
  private readonly ROLE_ROUTES: Record<Role, string> = {
    [Role.ADMIN]: '/admin/dashboard',
    [Role.TOURIST]: '/touriste/dashboard',
    [Role.INVESTOR]: '/investisseur/dashboard',
    [Role.PARTNER]: '/partenaire-economique/dashboard',
    [Role.LOCAL_PARTNER]: '/partenaire-local/dashboard',
    [Role.INTERNATIONAL_COMPANY]: '/societe-international/dashboard',
  };

  private currentUserSubject = new BehaviorSubject<CurrentUser | null>(
    this.loadUserFromStorage()
  );
  public currentUser$ = this.currentUserSubject.asObservable();

  constructor(
    private http: HttpClient,
    private keycloakService: KeycloakService,
    private router: Router
  ) {}

  // ── LOGIN CORRIGÉ ─────────────────────────────────
  login(email: string, password: string): Observable<AuthResponse> {
    return new Observable<AuthResponse>(observer => {
      this.tryLoginForAllRoles(email, password, observer);
    });
  }

  private tryLoginForAllRoles(
    email: string, 
    password: string, 
    observer: any,
    roleIndex: number = 0
  ): void {
    // Ordre des rôles (du plus spécifique au plus générique)
    const roles = [
      Role.ADMIN,
      Role.INTERNATIONAL_COMPANY,
      Role.PARTNER,
      Role.LOCAL_PARTNER,
      Role.TOURIST,
      Role.INVESTOR
    ];
    
    if (roleIndex >= roles.length) {
      observer.error(new Error('Email ou mot de passe incorrect'));
      observer.complete();
      return;
    }

    const currentRole = roles[roleIndex];
    const loginUrl = this.LOGIN_ENDPOINTS[currentRole];
    const credentials = { email, password };

    console.log(`🔍 Tentative ${roleIndex + 1}/${roles.length} avec ${currentRole}:`, loginUrl);

    this.http.post<AuthResponse>(loginUrl, credentials).subscribe({
      next: (response) => {
        console.log(`✅ Connexion réussie avec le rôle ${currentRole}`);
        this.handleLoginSuccess(response, currentRole);
        observer.next(response);
        observer.complete();
      },
      error: (err) => {
        // ✅ Gérer 401 (mauvais identifiants) ET 403 (mauvais rôle)
        if (err.status === 401 || err.status === 403) {
          console.log(`❌ Échec avec ${currentRole} (${err.status}), essai du rôle suivant...`);
          this.tryLoginForAllRoles(email, password, observer, roleIndex + 1);
        } else {
          // Erreur réseau ou serveur
          console.error(`⚠️ Erreur avec ${currentRole}:`, err);
          observer.error(err);
          observer.complete();
        }
      }
    });
  }

  // ── LOGIN SPÉCIFIQUE PAR RÔLE (optionnel) ──
  loginWithRole(email: string, password: string, role: Role): Observable<AuthResponse> {
    const loginUrl = this.LOGIN_ENDPOINTS[role];
    const credentials = { email, password };

    console.log(`Connexion directe avec le rôle ${role}:`, loginUrl);

    return this.http.post<AuthResponse>(loginUrl, credentials).pipe(
      tap((response) => {
        this.handleLoginSuccess(response, role);
      }),
      catchError(err => {
        console.error(`Erreur de connexion pour ${role}:`, err);
        return throwError(() => new Error(
          err.error?.error || 'Email ou mot de passe incorrect'
        ));
      })
    );
  }

  private handleLoginSuccess(response: AuthResponse, role: Role): void {
    const token = response.access_token;
    
    // Décoder le token pour plus d'infos
    const tokenPayload = this.decodeToken(token);
    const email = tokenPayload?.email || tokenPayload?.sub || '';
    
    console.log('📦 Token payload:', tokenPayload);
    console.log('🎯 Rôle détecté:', role);

    const user: CurrentUser = {
      email: email,
      role: role,
      token: token,
      firstName: tokenPayload?.given_name || '',
      lastName: tokenPayload?.family_name || ''
    };

    // Stocker dans localStorage
    localStorage.setItem('auth_token', token);
    localStorage.setItem('refresh_token', response.refresh_token || '');
    localStorage.setItem('current_user', JSON.stringify(user));
    localStorage.setItem('user_role', role);

    this.currentUserSubject.next(user);
    
    // Rediriger vers le dashboard du rôle
    const route = this.ROLE_ROUTES[role];
    console.log(`🚀 Redirection vers: ${route} pour le rôle ${role}`);
    this.router.navigate([route]);
  }

  private decodeToken(token: string): any {
    try {
      const payload = token.split('.')[1];
      return JSON.parse(atob(payload));
    } catch (e) {
      console.error('Erreur de décodage du token', e);
      return {};
    }
  }

  // ── REGISTER (INCHANGÉ) ───────────────────────────
  register(data: RegisterRequest): Observable<any> {
    const endpoint = this.REGISTER_ENDPOINTS[data.role];

    const payload = {
      ...data,
      password: data.motDePasse
    };

    const headers = new HttpHeaders({ 'Content-Type': 'application/json' });

    return this.http.post(endpoint, payload, { headers }).pipe(
      tap(response => console.log('Inscription réussie:', response)),
      catchError(err => {
        const msg = err.error?.message || err.error || 'Erreur lors de l\'inscription';
        return throwError(() => new Error(msg));
      })
    );
  }

  // ── LOGOUT ────────────────────────────────────────
  logout(): void {
    const refreshToken = localStorage.getItem('refresh_token') || '';
    const role = localStorage.getItem('user_role') as Role;
    
    if (role && refreshToken && this.LOGIN_ENDPOINTS[role]) {
      const logoutUrl = this.LOGIN_ENDPOINTS[role].replace('/login', '/logout');
      
      this.http.post(logoutUrl, { refreshToken }).subscribe({
        next: () => this.clearSession(),
        error: (err) => {
          console.error('Erreur logout:', err);
          this.clearSession();
        }
      });
    } else {
      this.clearSession();
    }
  }

  private clearSession(): void {
    localStorage.removeItem('auth_token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('current_user');
    localStorage.removeItem('user_role');
    this.currentUserSubject.next(null);
    this.router.navigate(['/login']);
  }

  // ── HELPERS ───────────────────────────────────────
  isLoggedIn(): boolean {
    const token = localStorage.getItem('auth_token');
    return !!token && !this.isTokenExpired();
  }

  isTokenExpired(): boolean {
    const token = localStorage.getItem('auth_token');
    if (!token) return true;
    
    try {
      const payload = this.decodeToken(token);
      const exp = payload.exp * 1000;
      return Date.now() > exp;
    } catch {
      return true;
    }
  }

  getCurrentUser(): CurrentUser | null {
    return this.currentUserSubject.getValue();
  }

  getToken(): string | null {
    return localStorage.getItem('auth_token');
  }

  getUserRole(): Role | null {
    const storedRole = localStorage.getItem('user_role') as Role;
    if (storedRole && Object.values(Role).includes(storedRole)) {
      return storedRole;
    }
    return this.getCurrentUser()?.role || null;
  }

  hasRole(role: Role): boolean {
    return this.getUserRole() === role;
  }

  hasAnyRole(roles: Role[]): boolean {
    const userRole = this.getUserRole();
    return userRole ? roles.includes(userRole) : false;
  }

  private loadUserFromStorage(): CurrentUser | null {
    try {
      const stored = localStorage.getItem('current_user');
      if (!stored) return null;
      
      const user = JSON.parse(stored);
      
      if (this.isTokenExpired()) {
        this.clearSession();
        return null;
      }
      
      return user;
    } catch {
      return null;
    }
  }
}