import { Component } from '@angular/core';
import { NavbarComponent } from '../../../shared/navbar/navbar';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [NavbarComponent],
  template: `
    <app-navbar></app-navbar>
    <div class="dashboard">
      <h1>💼 Dashboard Investisseur</h1>
      <p>Explorez les opportunités d'investissement disponibles.</p>
    </div>
  `,
  styles: [`
    .dashboard {
      padding: 2rem;
      font-family: 'Segoe UI', system-ui, sans-serif;
    }
    h1 { color: #1e3a5f; margin-bottom: 1rem; }
    p { color: #555; }
  `]
})
export class DashboardComponent {}