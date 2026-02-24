import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink, Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './login.html',
  styleUrls: ['./login.css']
})
export class LoginComponent {
  email = '';
  password = '';
  loading = false;
  errorMsg = '';
  showPassword = false;

  constructor(private authService: AuthService, private router: Router) {
    // Si déjà connecté, rediriger
    if (this.authService.isLoggedIn()) {
      const role = this.authService.getUserRole();
      if (role) this.router.navigate([`/${role.toLowerCase().replace('_', '-')}/dashboard`]);
    }
  }

  togglePassword() {
    this.showPassword = !this.showPassword;
  }

 onSubmit() {
    if (!this.email || !this.password) {
      this.errorMsg = 'Veuillez remplir tous les champs.';
      return;
    }

    // Validation email simple
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(this.email)) {
      this.errorMsg = 'Format d\'email invalide.';
      return;
    }

    // 🔎 Test simple pour vérifier les valeurs avant envoi
    console.log('Email:', this.email);
    console.log('Password:', this.password);

    this.loading = true;
    this.errorMsg = '';

    this.authService.login(this.email, this.password).subscribe({
      next: (response) => {
        this.loading = false;
        console.log('Connexion réussie, réponse:', response);
        // La redirection est gérée dans AuthService.handleLoginSuccess()
      },
      error: (err) => {
        this.loading = false;
        this.errorMsg = err.message || 'Erreur de connexion. Vérifiez vos identifiants.';
        console.error('Erreur détaillée:', err);
      }
          });
  }
}