import { MediaMatcher } from '@angular/cdk/layout';
import { Component, inject, signal, OnDestroy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatListModule } from '@angular/material/list';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatToolbarModule } from '@angular/material/toolbar';
import { RouterModule } from '@angular/router';
import { Header } from '../header/header';

@Component({
  selector: 'app-tutorial',
  imports: [FormsModule, RouterModule, Header, MatToolbarModule, MatButtonModule, MatIconModule, MatSidenavModule, MatListModule],
  templateUrl: './tutorial.html',
  styleUrl: './tutorial.css'
})
export class Tutorial implements OnDestroy {
  protected readonly fillerNav = ['Pagina Principal', 'Tutorial', 'Preferencias', 'Cerrar Sesion']

  protected readonly isMobile = signal(true);

  private readonly _mobileQuery: MediaQueryList;
  private readonly _mobileQueryListener: () => void;

  constructor() {
    const media = inject(MediaMatcher);

    this._mobileQuery = media.matchMedia('(max-width: 600px)');
    this.isMobile.set(this._mobileQuery.matches);
    this._mobileQueryListener = () => this.isMobile.set(this._mobileQuery.matches);
    this._mobileQuery.addEventListener('change', this._mobileQueryListener);
  }

  ngOnDestroy(): void {
    this._mobileQuery.removeEventListener('change', this._mobileQueryListener);
  }

  protected readonly shouldRun = /(^|.)(stackblitz|webcontainer).(io|com)$/.test(
    window.location.host,
  );

  modalOpen = false;
  modalImgSrc = '';

  openModal(imgSrc: string) {
    this.modalImgSrc = imgSrc;
    this.modalOpen = true;
  }

  closeModal() {
    this.modalOpen = false;
    this.modalImgSrc = '';
  }
}
