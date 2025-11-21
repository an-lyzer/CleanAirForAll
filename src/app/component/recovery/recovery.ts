import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';
import { Auth, sendPasswordResetEmail } from '@angular/fire/auth';

@Component({
  selector: 'app-recovery',
  imports: [FormsModule, RouterModule, CommonModule],
  standalone: true,
  templateUrl: './recovery.html',
  styleUrl: './recovery.css'
})
export class Recovery {
  email: string = '';
  isLoading: boolean = false;
  errorMessage: string = '';
  successMessage: string = '';

  constructor(private auth: Auth) { }

  async onPasswordReset(): Promise<void> {
    if (!this.email) {
      this.errorMessage = 'Por favor ingresa tu correo electrónico';
      return;
    }
    this.isLoading = true;
    this.errorMessage = '';
    this.successMessage = '';
    try {
      await sendPasswordResetEmail(this.auth, this.email);
      this.successMessage = 'Correo de recuperación enviado. Revisa tu bandeja de entrada.';
      setTimeout(() => {
        this.successMessage = '';
        // Redirigir al login después de 2 segundos
        (window as any).location.href = '/login';
      }, 2000);
    } catch (error: any) {
      this.handlePasswordError(error);
    } finally {
      this.isLoading = false;
    }
  }

  private handlePasswordError(error: any): void {
    switch (error.code) {
      case 'auth/user-not-found':
        this.errorMessage = 'Usuario no encontrado';
        break;
      case 'auth/invalid-email':
        this.errorMessage = 'Correo electrónico inválido';
        break;
      default:
        this.errorMessage = 'Error al enviar el correo de recuperación. Intenta nuevamente';
        break;
    }
  }
}
