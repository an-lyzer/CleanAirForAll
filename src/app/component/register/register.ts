import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../service/auth.service';
import { Router } from '@angular/router';
import { UserCredential } from '@angular/fire/auth'; // or the correct import for UserCredential

@Component({
  selector: 'app-register',
  imports: [FormsModule, RouterModule, CommonModule],
  templateUrl: './register.html',
  styleUrl: './register.css'
})
export class Register {
  email: string = '';
  password: string = '';
  repeatPassword: string = '';
  isLoading: boolean = false;
  errorMessage: string = '';
  perfil: 'dueño' | 'admin' = 'dueño';
  constructor(
    private authService: AuthService,
    private router: Router
  ) { }

  async onRegister(): Promise<void> {
    if (!this.email || !this.password || !this.repeatPassword || !this.perfil) {
      this.errorMessage = 'Por favor completa todos los campos';
      return;
    }
    if (this.password !== this.repeatPassword) {
      this.errorMessage = 'Las contraseñas no coinciden';
      return;
    }
    this.isLoading = true;
    this.errorMessage = '';
    try {
      // 1. Registrar usuario en Auth
      const userCredential = await this.authService.registerWithEmailAndPassword(this.email, this.password);
      const uid = userCredential.user.uid;
      console.log('Usuario registrado en Auth con UID:', uid);

      // 2. Guardar datos en Firestore
      await this.authService.saveUserData(uid, {
        email: this.email,
        perfil: this.perfil,
        // otros campos públicos
      });
      console.log('Datos guardados en Firestore para el UID:', uid); // <-- Log de éxito

      // 3. Mostrar mensaje y navegar
      alert('¡Registro exitoso!');
      this.router.navigate(['/login']);

    } catch (error: any) {
      console.error('Ocurrió un error durante el registro o guardado:', error);
      this.handleRegisterError(error);
    } finally {
      this.isLoading = false;
    }
    console.log(this.getDatosUsuario());
  }

  private handleRegisterError(error: any): void {
    switch (error.code) {
      case 'auth/email-already-in-use':
        this.errorMessage = 'Error: Correo ya registrado';
        break;
      case 'auth/invalid-email':
        this.errorMessage = 'Correo inválido';
        break;
      case 'auth/weak-password':
        this.errorMessage = 'La contraseña es muy débil';
        break;
      default:
        this.errorMessage = 'Error al registrar. Intenta nuevamente';
        break;
    }
  }
  getDatosUsuario() {
    return {
      email: this.email,
      password: this.password,
      repeatPassword: this.repeatPassword,
      perfil: this.perfil
    };
  }
}

