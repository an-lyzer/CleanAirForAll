import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private notificationsSubject = new BehaviorSubject<string[]>([]);
  notifications$ = this.notificationsSubject.asObservable();

  add(notification: string) {
    const current = this.notificationsSubject.value;
    this.notificationsSubject.next([...current, notification]);
  }

  clear() {
    this.notificationsSubject.next([]);
  }
}