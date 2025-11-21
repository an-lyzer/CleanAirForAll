import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Header } from '../component/header/header';

@Component({
  selector: 'app-main-layout',
  standalone: true,
  imports: [RouterOutlet, Header],
  template: `
    <app-header></app-header>
    <router-outlet></router-outlet>
  `,
})
export class MainLayoutComponent {}