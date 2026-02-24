import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AuthResponse } from '../../shared/models/user.model';

@Injectable({
  providedIn: 'root'
})
export class KeycloakService {

  private readonly KEYCLOAK_URL = 'http://localhost:9090';
  private readonly REALM = 'invest-platform';
  private readonly CLIENT_ID = 'invest-app';

  private tokenEndpoint = `${this.KEYCLOAK_URL}/realms/${this.REALM}/protocol/openid-connect/token`;
  private logoutEndpoint = `${this.KEYCLOAK_URL}/realms/${this.REALM}/protocol/openid-connect/logout`;

  constructor(private http: HttpClient) {}

  login(email: string, password: string): Observable<AuthResponse> {
    const body = new HttpParams()
      .set('grant_type', 'password')
      .set('client_id', this.CLIENT_ID)
      .set('username', email)
      .set('password', password)
      .set('scope', 'openid profile email');

    const headers = new HttpHeaders({
      'Content-Type': 'application/x-www-form-urlencoded'
    });

    return this.http.post<AuthResponse>(this.tokenEndpoint, body.toString(), { headers });
  }

  logout(refreshToken: string): Observable<any> {
    const body = new HttpParams()
      .set('client_id', this.CLIENT_ID)
      .set('refresh_token', refreshToken);

    const headers = new HttpHeaders({
      'Content-Type': 'application/x-www-form-urlencoded'
    });

    return this.http.post(this.logoutEndpoint, body.toString(), { headers });
  }

  decodeToken(token: string): any {
    try {
      const base64Url = token.split('.')[1];
      const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
      const jsonPayload = decodeURIComponent(
        atob(base64)
          .split('')
          .map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
          .join('')
      );
      return JSON.parse(jsonPayload);
    } catch {
      return null;
    }
  }

  extractRoles(token: string): string[] {
    const decoded = this.decodeToken(token);
    if (!decoded) return [];
    return decoded?.realm_access?.roles || [];
  }

  extractEmail(token: string): string {
    const decoded = this.decodeToken(token);
    return decoded?.email || decoded?.preferred_username || '';
  }
}