// filepath: d:\Andre\Documents SSD\Visual Studio 2019\tesis\src\app\service\auth.guard.ts
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';
import { map, take } from 'rxjs/operators';

export const authGuard: CanActivateFn = (route, state) => {
    const authService = inject(AuthService);
    const router = inject(Router);

    // Usamos el observable user$ que nos dice el estado de autenticación
    return authService.user$.pipe(
        take(1), // Tomamos solo el primer valor emitido para no dejar la suscripción abierta
        map(user => {
            // Si el usuario existe (no es null), está autenticado.
            if (user) {
                return true; // Permitir el acceso a la ruta
            } else {
                // Si no hay usuario, redirigir a la página de login.
                return router.createUrlTree(['/login']);
            }
        })
    );
};