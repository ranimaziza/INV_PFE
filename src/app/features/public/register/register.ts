import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink, Router } from '@angular/router';
import { Role, RegisterRequest } from '../../../shared/models/user.model';
import { HttpClientModule, HttpClient } from '@angular/common/http';
import { lastValueFrom } from 'rxjs';

interface RoleOption {
  value: Role;
  label: string;
  icon: string;
  color: string;
  description: string;
}

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, HttpClientModule],
  templateUrl: './register.html',
  styleUrls: ['./register.css']
})
export class RegisterComponent {
  Role = Role;

  step = 1;
  selectedRole: Role | null = null;
  loading = false;
  errorMsg = '';
  successMsg = '';
  showPassword = false;
  confirmPassword = '';

  form: RegisterRequest = {
    nom: '',
    prenom: '',
    email: '',
    motDePasse: '',
    role: Role.LOCAL_PARTNER,
    actif: true,
    dateInscription: new Date().toISOString(),
    // Initialiser les champs optionnels
    telephone: '',
    nationality: '',
    investmentBudget: undefined,
    companyName: '',
    secteurActivite: '',
    region: '',
    adresse: '',
    paysOrigine: '',
    siret: '',
    numeroRegistreCommerce: '',
    taxeProfessionnelle: '',
    siteWeb: '',
    description: ''
  };

  roles: RoleOption[] = [
    { value: Role.TOURIST, label: 'Touriste', icon: '✈️', color: '#b5451b', description: 'Explorer la Tunisie' },
    { value: Role.INVESTOR, label: 'Investisseur', icon: '💼', color: '#1e3a5f', description: 'Investir en Tunisie' },
    { value: Role.PARTNER, label: 'Partenaire Économique', icon: '🤝', color: '#2d6a4f', description: 'Développer des partenariats' },
    { value: Role.LOCAL_PARTNER, label: 'Partenaire Local', icon: '🏘️', color: '#7b2d8b', description: 'Développement local' },
    { value: Role.INTERNATIONAL_COMPANY, label: 'Société Internationale', icon: '🌍', color: '#1a6b8a', description: 'Présence internationale' },
  ];

  private roleEndpoints: { [key in Role]: string } = {
    [Role.TOURIST]: 'http://localhost:8089/api/touristes/register',
    [Role.INVESTOR]: 'http://localhost:8089/api/auth/register',
    [Role.PARTNER]: 'http://localhost:8089/api/partenaires-economiques/register',
    [Role.LOCAL_PARTNER]: 'http://localhost:8089/api/partenaires-locaux/register',
    [Role.INTERNATIONAL_COMPANY]: 'http://localhost:8089/api/international-companies/register',
    [Role.ADMIN]: 'http://localhost:8089/api/admin/register',
  };

  constructor(private router: Router, private http: HttpClient) {}

  selectRole(role: Role) {
    this.selectedRole = role;
    this.form.role = role;
  }

  goToStep2() {
    if (!this.selectedRole) {
      this.errorMsg = 'Veuillez choisir un rôle.';
      return;
    }
    this.errorMsg = '';
    this.step = 2;
  }

  goBack() {
    this.step = 1;
    this.errorMsg = '';
  }

  togglePassword() {
    this.showPassword = !this.showPassword;
  }

  getSelectedRoleInfo(): RoleOption | undefined {
    return this.roles.find(r => r.value === this.selectedRole);
  }

  prepareUserData(): any {
    const userData: any = {
      email: this.form.email,
      password: this.form.motDePasse,
      role: this.form.role
    };

    // Adapter selon le rôle
    switch (this.selectedRole) {
      case Role.TOURIST:
        userData.nom = this.form.nom;
        userData.prenom = this.form.prenom;
        userData.telephone = this.form.telephone;
        break;

      case Role.INVESTOR:
        userData.firstName = this.form.prenom;
        userData.lastName = this.form.nom;
        userData.phone = this.form.telephone;
        userData.nationality = this.form.nationality;
        userData.investmentBudget = this.form.investmentBudget;
        break;

      case Role.PARTNER:
        userData.nom = this.form.nom;
        userData.prenom = this.form.prenom;
        userData.companyName = this.form.companyName;
        userData.secteurActivite = this.form.secteurActivite;
        userData.telephone = this.form.telephone;
        userData.numeroRegistreCommerce = this.form.numeroRegistreCommerce;
        userData.taxeProfessionnelle = this.form.taxeProfessionnelle;
        break;

      case Role.LOCAL_PARTNER:
        userData.nom = this.form.nom;
        userData.prenom = this.form.prenom;
        userData.region = this.form.region;
        userData.adresse = this.form.adresse;
        userData.telephone = this.form.telephone;
        break;

case Role.INTERNATIONAL_COMPANY:
      userData.companyName = this.form.companyName;
      userData.originCountry = this.form.paysOrigine;  // ← Changé: paysOrigine → originCountry
      userData.siret = this.form.siret;
      userData.website = this.form.siteWeb;  // ← Changé: siteWeb → website
      userData.phone = this.form.telephone;  // ← CORRECTION CRITIQUE: telephone → phone
      userData.contactLastName = this.form.nom;
      userData.contactFirstName = this.form.prenom;
      userData.activitySector = this.form.secteurActivite;
      userData.interetPrincipal = this.form.description || 'Investissement en Tunisie';
      
      // Log pour déboguer
      console.log('Données INTERNATIONAL_COMPANY préparées:', {
        phone: userData.phone,
        contactLastName: userData.contactLastName,
        contactFirstName: userData.contactFirstName,
        companyName: userData.companyName,
        originCountry: userData.originCountry
      });
        break;

      case Role.ADMIN:
        userData.nom = this.form.nom;
        userData.prenom = this.form.prenom;
        userData.telephone = this.form.telephone;
        break;
    }

    return userData;
  }

  async onSubmit() {
    if (!this.selectedRole) {
      this.errorMsg = 'Veuillez choisir un rôle.';
      return;
    }

    // Validation des champs obligatoires selon le rôle
    if (!this.validateRequiredFields()) {
      return;
    }

    if (this.form.motDePasse !== this.confirmPassword) {
      this.errorMsg = 'Les mots de passe ne correspondent pas.';
      return;
    }

    this.loading = true;
    this.errorMsg = '';
    this.successMsg = '';

    const url = this.roleEndpoints[this.selectedRole];
    const userData = this.prepareUserData();

    try {
      console.log('Envoi des données:', userData);
      
      // Utiliser lastValueFrom pour une meilleure gestion des erreurs
      const response = await lastValueFrom(
        this.http.post(url, userData)
      );

      console.log('Réponse du serveur:', response);
      this.loading = false;
      this.successMsg = 'Inscription réussie ! Redirection vers la page de connexion...';
      
      // Rediriger après 2 secondes
      setTimeout(() => {
        this.router.navigate(['/login']);
      }, 2000);

    } catch (error: any) {
      this.loading = false;
      console.error('Erreur complète:', error);
      
      // Gestion améliorée des erreurs
      if (error.error) {
        if (typeof error.error === 'string') {
          this.errorMsg = error.error;
        } else if (error.error.error) {
          this.errorMsg = error.error.error;
        } else if (error.error.message) {
          this.errorMsg = error.error.message;
        } else {
          this.errorMsg = 'Erreur lors de l\'inscription: ' + JSON.stringify(error.error);
        }
      } else if (error.message) {
        this.errorMsg = error.message;
      } else {
        this.errorMsg = 'Erreur lors de l\'inscription. Vérifiez votre connexion au serveur.';
      }
    }
  }

  validateRequiredFields(): boolean {
    if (!this.form.email) {
      this.errorMsg = 'L\'email est requis.';
      return false;
    }

    // Validation email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(this.form.email)) {
      this.errorMsg = 'Format d\'email invalide.';
      return false;
    }

    if (!this.form.motDePasse || this.form.motDePasse.length < 6) {
      this.errorMsg = 'Le mot de passe doit contenir au moins 6 caractères.';
      return false;
    }

    // Validation selon le rôle
    switch (this.selectedRole) {
      case Role.TOURIST:
      case Role.LOCAL_PARTNER:
      case Role.PARTNER:
        if (!this.form.nom || !this.form.prenom) {
          this.errorMsg = 'Le nom et le prénom sont requis.';
          return false;
        }
        break;

      case Role.INVESTOR:
        if (!this.form.nom || !this.form.prenom) {
          this.errorMsg = 'Le nom et le prénom sont requis.';
          return false;
        }
        break;

      case Role.ADMIN:
        if (!this.form.companyName) {
          this.errorMsg = 'Le nom de la société est requis.';
          return false;
        }
        if (!this.form.nom || !this.form.prenom) {
          this.errorMsg = 'Le nom et prénom du contact sont requis.';
          return false;
        }
        break;
    }

    return true;
  }
}