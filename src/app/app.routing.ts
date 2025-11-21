import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { Login } from './component/login/login';
import { Register } from './component/register/register';
import { Recovery } from './component/recovery/recovery';
import { Homepage } from './component/homepage/homepage';
import { PredictionAdmin } from './component/prediction-admin/prediction-admin';
import { ControlAdmin } from './component/control-admin/control-admin';
import { Tutorial } from './component/tutorial/tutorial';
import { MainLayoutComponent } from './layout/main-layout.component'; // <-- Importa el nuevo layout
import { authGuard } from './service/auth.guard'; // <-- Importa el guard

export const routes: Routes = [
  // Rutas públicas (sin header)
  { path: 'login', component: Login },
  { path: 'register', component: Register },
  { path: 'recovery', component: Recovery },

  // Ruta principal que usa el MainLayoutComponent
  {
    path: '',
    component: MainLayoutComponent,
     canActivate: [authGuard],
    children: [
      { path: 'homepage', component: Homepage },
      { path: 'prediction-admin', component: PredictionAdmin },
      { path: 'control-admin', component: ControlAdmin },
      { path: 'tutorial', component: Tutorial },
      // Si tienes una ruta por defecto después del login, puedes ponerla aquí
      // { path: '', redirectTo: 'homepage', pathMatch: 'full' }
    ]
  },

  // Redirección inicial y para rutas no encontradas
  { path: '', redirectTo: '/login', pathMatch: 'full' },
  { path: '**', redirectTo: '/login' }
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule],
})
export class AppRoutingModule { }