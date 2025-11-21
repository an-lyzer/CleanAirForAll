import { Component } from '@angular/core';
import { Header } from "../header/header";
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';
import { NgChartsModule } from 'ng2-charts';
import { ChartOptions, ChartType, ChartDataset } from 'chart.js';
import { HttpClient } from '@angular/common/http';
import { Homepage } from "../homepage/homepage";
import { AWSApiService } from '../../aws-api.service';
import { NotificationService } from '../../service/notification.service';


interface DataApi {
  fecha: string;
  valor: number;
}
@Component({
  selector: 'app-prediction-admin',
  standalone: true,
  imports: [FormsModule, NgChartsModule, RouterModule, CommonModule, Homepage],
  templateUrl: './prediction-admin.html',
  styleUrl: './prediction-admin.css'
})
export class PredictionAdmin {
  public notifications: string[] = [];
  public showNotifications: boolean = true;
  private filtrosActivos: boolean | null = null;

  // Lógica de notificaciones para filtros activados/desactivados
  checkNotifications(pm25: number | null, pm10: number | null): void {
    const contaminacionAlta = (pm25 !== null && pm25 > 100) || (pm10 !== null && pm10 > 100);
    if (contaminacionAlta && this.filtrosActivos !== true) {
      this.notificationService.add('Filtros activados por alta contaminación');
      this.filtrosActivos = true;
    } else if (!contaminacionAlta && this.filtrosActivos !== false) {
      this.notificationService.add('Filtros desactivados por baja contaminación');
      this.filtrosActivos = false;
    }
  }
  fechaCrudos: string = '';

  mostrarDatosCrudos(fecha: string): void {
    if (!fecha) return;
    this.awsapi.getHistoricalData().subscribe({
      next: (response: any) => {
        // Parsear el body si es string
        const bodyObj = typeof response.body === 'string' ? JSON.parse(response.body) : response.body;
        let parsedData: any[] = Array.isArray(bodyObj.historical) ? bodyObj.historical : [];

        // Unir date y time, y normalizar los campos PM25/pm25 y PM10/pm10
        parsedData = parsedData.map(d => ({
          ...d,
          pm25: d.pm25 ?? d.PM25 ?? null,
          pm10: d.pm10 ?? d.PM10 ?? null,
          time: d.date && d.time ? `${d.date} ${d.time}` : d.dateTime ?? d.time ?? d.date ?? '',
          date: d.date ?? (d.time ? d.time.split(' ')[0] : null),
          taller_id: d.taller_id ?? null
        }));

        // Filtra los datos por la fecha seleccionada (YYYY-MM-DD)
        const datosFiltrados = parsedData.filter(
          d => d.date === fecha
        );

        console.log('Datos recibidos:', parsedData);
        console.log('Datos filtrados:', datosFiltrados);

        this.datosCrudos = datosFiltrados;
      },
      error: (err) => {
        console.error('Error al obtener datos crudos por fecha:', err);
        this.datosCrudos = [];
      }
    });
  }
  constructor(
    private http: HttpClient,
    private awsapi: AWSApiService,
    private notificationService: NotificationService // <-- agrega esto
  ) { }

  datosGraficoCargados = false;
  datosCrudos: any[] = [];

  // Estructura para PM2.5 y PM10
  lineChartLabelsPM25: string[] = [];
  lineChartDataPM25: ChartDataset[] = [];

  lineChartLabelsPM10: string[] = [];
  lineChartDataPM10: ChartDataset[] = [];

  lineChartOptions: ChartOptions = {
    responsive: true,
    plugins: { legend: { display: true } },
    scales: {
      x: {},
      y: {
        beginAtZero: true,
        max: 60
      }
    }
  };

  lineChartType: ChartType = 'line';

  ngOnInit(): void {
    this.fetchPredictionData();
  }

  // Función para cargar los datos desde el archivo JSON
  fetchPredictionData(): void {
    this.awsapi.getHistoricalData().subscribe({
      next: (response: any) => {
        // Si la respuesta es un array, úsala directamente. Si es un objeto, busca la propiedad correcta.
        let data: any[] = Array.isArray(response) ? response : (response.historical ? Object.values(response.historical) : []);
        // Si hay un dato actual, lo agregamos al final
        if (response.current) {
          data.push(response.current);
        }
        // Ordenar por fecha si es necesario
        data.sort((a: any, b: any) => new Date(a.time || a.local_time_base).getTime() - new Date(b.time || b.local_time_base).getTime());

        this.datosCrudos = data;

        // Notificación de filtros según el último valor real
        const last = data.length ? data[data.length - 1] : null;
        const pm25 = last ? (last.pm25_real ?? last.pm25 ?? null) : null;
        const pm10 = last ? (last.pm10_real ?? last.pm10 ?? null) : null;
        this.checkNotifications(pm25, pm10);

        const labels = data.map(d => (d.local_time_base ? d.local_time_base.slice(11, 16) : (d.time ? d.time.slice(11, 16) : '')));
        const pm25Real = data.map(d => d.pm25_real ?? d.pm25);
        const pm25Pred = data.map(d => d.pm25_pred ?? null);
        const pm10Real = data.map(d => d.pm10_real ?? d.pm10);
        const pm10Pred = data.map(d => d.pm10_pred ?? null);

        this.lineChartLabelsPM25 = labels;
        this.lineChartDataPM25 = [
          
          {
            data: pm25Pred,
            label: 'PM2.5 Predicción',
            borderColor: '#00c7ff',
            backgroundColor: 'transparent',
            pointBackgroundColor: '#00c7ff',
            fill: false,
            tension: 0.4
          }
        ];

        this.lineChartLabelsPM10 = labels;
        this.lineChartDataPM10 = [
          {
            data: pm10Pred,
            label: 'PM10 Predicción',
            borderColor: '#88ff28',
            backgroundColor: 'transparent',
            pointBackgroundColor: '#88ff28',
            fill: false,
            tension: 0.4
          }
        ];

        this.datosGraficoCargados = true;
      },
      error: (err) => {
        console.error('Error al obtener datos históricos:', err);
        this.datosGraficoCargados = false;
        this.datosCrudos = [];
        this.lineChartLabelsPM25 = [];
        this.lineChartDataPM25 = [];
        this.lineChartLabelsPM10 = [];
        this.lineChartDataPM10 = [];
      }
    });
  }

  viewMode: string = 'dashboard';

  public predicciones: any[] = [];

  fechaSeleccionada: string = ''; // YYYY-MM-DD

  mostrarPredicciones(fecha: string): void {
    console.log('Fecha enviada a la API:', fecha); // <-- Verifica aquí
    this.awsapi.getPredicciones(fecha).subscribe({
      next: (response: any) => {
        // Si la respuesta es string, parsea; si es array, úsala directamente
        const data = typeof response === 'string' ? JSON.parse(response) : response;
        console.log('Datos recibidos de la API:', data);

        if (!Array.isArray(data)) {
          this.datosGraficoCargados = false;
          this.lineChartLabelsPM25 = [];
          this.lineChartDataPM25 = [];
          this.lineChartLabelsPM10 = [];
          this.lineChartDataPM10 = [];
          return;
        }

        // Procesa los datos para los gráficos
        const labels = data.map((d: any) => {
          const dt = new Date(d.time);
          return dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        });
        const pm25Pred = data.map((d: any) => d.pm25);
        const pm10Pred = data.map((d: any) => d.pm10);

        this.lineChartLabelsPM25 = labels;
        this.lineChartDataPM25 = [
          {
            data: pm25Pred,
            label: 'PM2.5 Predicción',
            borderColor: '#00c7ff',
            backgroundColor: 'transparent',
            pointBackgroundColor: '#00c7ff',
            fill: false,
            tension: 0.4
          }
        ];

        this.lineChartLabelsPM10 = labels;
        this.lineChartDataPM10 = [
          {
            data: pm10Pred,
            label: 'PM10 Predicción',
            borderColor: '#88ff28',
            backgroundColor: 'transparent',
            pointBackgroundColor: '#88ff28',
            fill: false,
            tension: 0.4
          }
        ];

        // --- Ajuste dinámico del eje Y ---
        const maxPM25 = Math.max(...pm25Pred, 60);
        const maxPM10 = Math.max(...pm10Pred, 60);
        const maxY = Math.ceil(Math.max(maxPM25, maxPM10) / 10) * 10;

        this.lineChartOptions = {
          ...this.lineChartOptions,
          scales: {
            x: {},
            y: {
              beginAtZero: true,
              max: maxY
            }
          }
        };

        this.datosGraficoCargados = true;
      },
      error: (err) => {
        console.error('Error al obtener predicciones:', err);
        this.datosGraficoCargados = false;
        this.lineChartLabelsPM25 = [];
        this.lineChartDataPM25 = [];
        this.lineChartLabelsPM10 = [];
        this.lineChartDataPM10 = [];
      }
    });
  }
}