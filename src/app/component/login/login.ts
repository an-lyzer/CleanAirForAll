import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../service/auth.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-login',
  imports: [FormsModule, RouterModule, CommonModule],
  standalone: true,
  templateUrl: './login.html',
  styleUrl: './login.css'
})
export class Login {
  email: string = '';
  password: string = '';
  isLoading: boolean = false;
  errorMessage: string = '';

  constructor(
    private authService: AuthService,
    private router: Router
  ) { }

  async onLogin(): Promise<void> {
    if (!this.email || !this.password) {
      this.errorMessage = 'Por favor ingresa email y contraseña';
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';

    try {
      // 1. El servicio de login obtiene el perfil del usuario desde Firestore
      const userProfile = await this.authService.loginWithEmailAndPassword(this.email, this.password);

      if (userProfile && userProfile.perfil) {
        // 2. Redirigir según el perfil
        if (userProfile.perfil === 'dueño') {
          this.router.navigate(['/homepage']);
        } else if (userProfile.perfil === 'admin') {
          this.router.navigate(['/prediction-admin']);
        } else {
          this.errorMessage = 'Perfil de usuario no reconocido.';
        }
      } else {
        this.errorMessage = 'No se pudo obtener el perfil del usuario.';
      }

    } catch (error: any) {
      this.handleLoginError(error);
    } finally {
      this.isLoading = false;
    }
  }

  private handleLoginError(error: any): void {
    switch (error.code) {
      case 'auth/user-not-found':
        this.errorMessage = 'Usuario no encontrado';
        break;
      case 'auth/wrong-password':
        this.errorMessage = 'Contraseña incorrecta';
        break;
      case 'auth/invalid-email':
        this.errorMessage = 'Email inválido';
        break;
      case 'auth/user-disabled':
        this.errorMessage = 'Cuenta deshabilitada';
        break;
      case 'auth/too-many-requests':
        this.errorMessage = 'Demasiados intentos. Intenta más tarde';
        break;
      default:
        this.errorMessage = 'Error: credenciales incorrectas, revisar';
        break;
    }
  }
}
