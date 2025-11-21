import { Component, ElementRef, HostListener, Input, OnInit, ViewChild, OnDestroy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../service/auth.service'; // Importa el AuthService
import { Subscription } from 'rxjs'; // Importa Subscription
import { NotificationService } from '../../service/notification.service';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [FormsModule, RouterModule, CommonModule],
  templateUrl: './header.html',
  styleUrls: ['./header.css']
})
export class Header implements OnInit, OnDestroy {
  userProfile: any = null;
  private userSubscription: Subscription | undefined;

  // Propiedades para el sidebar y notificaciones (si las usas)
  sidebarOpen: boolean = false;
  notificationsVisible = false;

  notifications: string[] = [];
  showNotifications = true;


  @ViewChild('notificationsPanel') notificationsPanel!: ElementRef;

  constructor(private authService: AuthService, private notificationService: NotificationService) { }

  async ngOnInit(): Promise<void> {
    // Nos suscribimos al observable del usuario en el servicio
    this.userSubscription = this.authService.user$.subscribe(async (user) => {
      if (user) {
        // Si hay un usuario, obtenemos su perfil de Firestore
        this.userProfile = await this.authService.getUserProfile(user.uid);
      } else {
        // Si no hay usuario (logout), limpiamos el perfil
        this.userProfile = null;
      }
    });

    this.notificationService.notifications$.subscribe(n => this.notifications = n);
  }

  ngOnDestroy(): void {
    // Es una buena práctica cancelar la suscripción para evitar fugas de memoria
    if (this.userSubscription) {
      this.userSubscription.unsubscribe();
    }
  }

  toggleSidebar() {
    this.sidebarOpen = !this.sidebarOpen;
  }

  toggleNotifications() {
    this.notificationsVisible = !this.notificationsVisible;
  }

  // Método para cerrar sesión
  async onLogout(): Promise<void> {
    await this.authService.logout();
  }

  @HostListener('document:click', ['$event'])
  handleClickOutside(event: MouseEvent): void {
    const target = event.target as HTMLElement;
    const isInsideButton = target.closest('.notifications-btn');
    const isInsidePanel = this.notificationsPanel?.nativeElement.contains(target);
    if (!isInsideButton && !isInsidePanel) {
      this.notificationsVisible = false;
    }
  }
}