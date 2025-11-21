import { Component } from '@angular/core';
import { Header } from "../header/header";
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';
//aqui debería poner la misma info que en el dueño del taller pero con
// la diferencia de que aqui se puede ver el console log, con los datos crudos


@Component({
  selector: 'app-control-admin',
  standalone: true,
  imports: [FormsModule, RouterModule, Header,CommonModule],
  templateUrl: './control-admin.html',
  styleUrl: './control-admin.css'
})
export class ControlAdmin {
 // Log de consola
  logs: string[] = [
    '[13:00:42] Sensor deactivated due to IoT connection interruption',
    '[13:09:14] Sensor connection reactivated',
    '[14:20:25] Air filter 1 activated',
    '[14:40:48] Air filter 1 deactivated',
  ];

  // Valores brutos
  rawValues = {
    pm25: 10,
    pm10: 15,
    highPm25: 30,
    highPm10: 25,
  };

  // Control del dispositivo
  airFilter1 = {
    name: 'Air filter 1',
    status: 'Activated',
    icon: '❗'
  };
}
