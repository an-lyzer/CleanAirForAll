import { Injectable } from '@angular/core';
import { Auth, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, User, UserCredential } from '@angular/fire/auth';
import { Router } from '@angular/router';
import { Observable, BehaviorSubject, from } from 'rxjs';
import { Firestore, doc, setDoc, getDoc } from '@angular/fire/firestore';

@Injectable({
    providedIn: 'root'
})
export class AuthService {
    private userSubject = new BehaviorSubject<User | null>(null);
    public user$: Observable<User | null> = this.userSubject.asObservable();

    constructor(
        private auth: Auth,
        private router: Router,
        private firestore: Firestore
    ) {
        // Escuchar cambios en el estado de autenticación
        this.auth.onAuthStateChanged(user => {
            this.userSubject.next(user);
        });
    }

    // MODIFICADO: Ahora retorna el perfil del usuario
    async loginWithEmailAndPassword(email: string, password: string): Promise<any> {
        try {
            const userCredential = await signInWithEmailAndPassword(this.auth, email, password);
            // Después del login, obtenemos el perfil del usuario desde Firestore
            const userProfile = await this.getUserProfile(userCredential.user.uid);
            return userProfile;
        } catch (error) {
            console.error('Error en login:', error);
            throw error;
        }
    }

    // NUEVO: Método para obtener el perfil de un usuario desde Firestore
    async getUserProfile(uid: string): Promise<any> {
        const userRef = doc(this.firestore, `users/${uid}`);
        const docSnap = await getDoc(userRef);
        if (docSnap.exists()) {
            return docSnap.data();
        } else {
            // Manejar el caso donde el usuario existe en Auth pero no en Firestore
            console.error("No se encontró el perfil del usuario en Firestore.");
            return null;
        }
    }

    // Registrar nuevo usuario
    async registerWithEmailAndPassword(email: string, password: string): Promise<any> {
        try {
            const userCredential = await createUserWithEmailAndPassword(this.auth, email, password);
            // Ya no guardes datos aquí, solo retorna el userCredential
            return userCredential;
        } catch (error) {
            console.error('Error en registro:', error);
            throw error;
        }
    }

    // Cerrar sesión
    async logout(): Promise<void> {
        try {
            await signOut(this.auth);
            this.router.navigate(['/login']);
        } catch (error) {
            console.error('Error al cerrar sesión:', error);
            throw error;
        }
    }

    // Obtener usuario actual
    getCurrentUser(): User | null {
        return this.auth.currentUser;
    }

    // Verificar si está autenticado
    isAuthenticated(): boolean {
        return this.auth.currentUser !== null;
    }

    async saveUserData(uid: string, data: any): Promise<void> {
        const userRef = doc(this.firestore, 'users', uid);

        // Elimina la contraseña si está presente en el objeto data
        if ('password' in data) {
            delete data.password;
        }
        await setDoc(userRef, data);
    }
}