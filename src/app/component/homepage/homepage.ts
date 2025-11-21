import { Component, Input, OnInit, OnDestroy, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { CommonModule, formatDate } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { NgChartsModule } from 'ng2-charts';
import { ChartOptions, ChartType, ChartDataset } from 'chart.js';
import { timer, Subscription, switchMap, catchError, of } from 'rxjs';
import { AWSApiService } from '../../aws-api.service';
import { NotificationService } from '../../service/notification.service';

import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';


interface AQIData {
  id: number;
  datetime: string;
  aqi: {
    id: number;
    datetime: string;
    pm25_pm10: string;
    measure_name: 'pm25' | 'pm10';
    measure_value: number;
  };
}


@Component({
  selector: 'app-homepage',
  standalone: true,
  imports: [FormsModule, NgChartsModule, RouterModule, CommonModule],
  templateUrl: './homepage.html',
  styleUrl: './homepage.css'
})
export class Homepage implements OnInit, OnDestroy {
  //AIRQUALITY DATA
  pm25: number | null = null;
  pm10: number | null = null;
  datosDisponibles: boolean = true;
  // DATA
  dateTime: string | null = null;
  temperature: number | null = null;
  //DIAGRAMA DE LINEAS
  public lineChartData: ChartDataset[] = [];
  public lineChartLabels: string[] = [];
  public lineChartOptions: ChartOptions = {
    responsive: true,
    plugins: {
      legend: { display: false },
    },
    scales: {
      x: {},
      y: {
        beginAtZero: true,
        max: 80,
      },
    },
  };
  public lineChartType: ChartType = 'line';
  public isLoadingChart: boolean = false;
  public isLoadingAirQuality: boolean = false;
  public isLoadingInfo: boolean = false;
  public datosGraficoCargados: boolean = true;
  public noDatosEnRango: boolean = false; // <-- Agrega esto
  public noDatosParaDescargar: boolean = false; // <-- Agrega esto

  //FILTROS DIARIO
  public agrupacionDiaria: 'minuto' | 'hora' | 'bloque2h' = 'minuto';
  public filtroActual: 'diario' | 'semanal' | 'mensual' = 'diario';//para el html


  private awsapi = inject(AWSApiService);
  /*Constructor retirar cuando se haga uso de las APIS*/
  constructor(private http: HttpClient, private notificationService: NotificationService) {
    //this.fetchAirQualityDataFromAPI();
    //this.fetchDataInfo();

  }
  private intervaloInfo: any;
  private intervaloAire: any;
  private intervaloGrafico: any;
  private esPrimeraCarga: boolean = true;
  private esPrimeraCargaInfo: boolean = true;
  private esPrimeraCargaAire: boolean = true;

  public fechaSeleccionada: string = ''; // YYYY-MM-DD
  public minFechaDisponible: string = '';
  public maxFechaDisponible: string = '';

  public notifications: string[] = [];
  public showNotifications: boolean = true; // Para mostrar el panel en el header

  @Input() showHeader: boolean = true;

  isStale = false;

  private prevReadingTs: string | null = null;   // último timestamp recibido
  private lastChangeAt = 0;                      // ms desde epoch cuando cambió el timestamp por última vez
  private staleTimerId: any;

  public mensajeDescarga: string = '';

  ngOnInit(): void {
    this.notificationService.notifications$.subscribe(n => {
      this.notifications = n;
    });
    this.fetchAirQualityDataFromAPI();
    this.fetchDataInfo();
    this.fetchChartData('diario'); //carga el gráfico al iniciar en diario

    //POLLING
    // Actualiza cada 5 segundos la calidad del aire
    this.intervaloAire = setInterval(() => {
      this.fetchAirQualityDataFromAPI();
    }, 10000);

    // Actualiza la fecha/hora y temperatura cada 5 segundos
    this.intervaloInfo = setInterval(() => {
      this.fetchDataInfo();
    }, 10000);

    // // Actualiza el gráfico cada 1 minuto (ajusta si lo deseas)
    // this.intervaloGrafico = setInterval(() => {
    //   this.fetchChartData(this.filtroActual);
    // }, 60000);

    this.startStaleMonitor();
  }
  ngOnDestroy(): void {
    //POLLING
    clearInterval(this.intervaloAire);
    clearInterval(this.intervaloInfo);
    clearInterval(this.intervaloGrafico);
    if (this.staleTimerId) clearInterval(this.staleTimerId);
  }

  private startStaleMonitor(): void {
    const STALE_MS = 18000; // 18s
    this.staleTimerId = setInterval(() => {
      if (this.prevReadingTs) {
        this.isStale = (Date.now() - this.lastChangeAt) >= STALE_MS;
      } else {
        this.isStale = false;
      }
    }, 1000);
  }

  // Llama esto tras asignar this.dateTime desde la respuesta del API
  updateStaleFromTimestamp(newTimestamp: string | null | undefined): void {
    const ts = newTimestamp ?? null;
    if (ts && ts !== this.prevReadingTs) {
      this.prevReadingTs = ts;
      this.lastChangeAt = Date.now(); // llegó un dato nuevo (timestamp distinto)
      this.isStale = false;
    } else if (!this.prevReadingTs && ts) {
      // primera muestra
      this.prevReadingTs = ts;
      this.lastChangeAt = Date.now();
      this.isStale = false;
    }
  }

  //Datos del AQI
  fetchAirQualityDataFromAPI(): void {
    this.isLoadingAirQuality = true;
    this.awsapi.getRealtimeData().subscribe({
      next: (data) => {
        try {
          const body = JSON.parse(data.body);

          // LOG para ver cómo llegan los datos
          console.log('[AQI] Datos recibidos:', body);

          // Soporta ambos formatos: minúsculas y mayúsculas
          this.pm25 = body.current?.pm25 ?? body.current?.PM25 ?? null;
          this.pm10 = body.current?.pm10 ?? body.current?.PM10 ?? null;
          this.dateTime = body.current?.date && body.current?.time
            ? `${body.current.date} ${body.current.time}`
            : body.current?.dateTime ?? body.current?.time ?? null;

          // IMPORTANTE: usar el timestamp del AQI para el detector de "stale"
          const tsForStale = body.current?.date && body.current?.time
            ? `${body.current.date} ${body.current.time}`
            : (body.current?.dateTime ?? body.current?.time ?? null);
          this.updateStaleFromTimestamp(tsForStale as string | null);

          console.log(`[AirQuality] Actualizado: ${new Date().toISOString()}`, {
            pm25: this.pm25,
            pm10: this.pm10,
            dateTime: this.dateTime
          });
        } catch (e) {
          console.error('Error al parsear JSON:', e);
          this.pm25 = null;
          this.pm10 = null;
          this.dateTime = null;
        } finally {
          this.isLoadingAirQuality = false;
          this.checkNotifications();
        }
      },
      error: (error) => {
        console.error('Error al obtener los datos de calidad del aire:', error);
        this.pm25 = null;
        this.pm10 = null;
        this.dateTime = null;
        this.isLoadingAirQuality = false;
      }
    });
  }

  //Datos de fecha y hora, temperatura
  fetchDataInfo(): void {
    if (this.esPrimeraCargaInfo) this.isLoadingInfo = true; // Indica que se está cargando la información
    this.awsapi.getDate().subscribe({
      next: (data) => {
        try {
          const body = JSON.parse(data.body);
          // Prioridad: current > historical[0]
          if (body.current) {
            this.dateTime = body.current.time ?? null;
            this.temperature = body.current.temperature ?? null;
          } else if (Array.isArray(body.historical) && body.historical.length > 0) {
            const latest = body.historical[0];
            this.dateTime = latest.time ?? null;
            this.temperature = latest.temperature ?? null;
          } else {
            this.dateTime = null;
            this.temperature = null;
          }
          // Si el backend no manda temperatura, simula:
          if (this.temperature === null) {
            this.temperature = +(Math.random() * (28 - 18) + 18).toFixed(1);
          }
        } catch (e) {
          console.error('Error al parsear JSON en fetchDataInfo:', e);
          this.dateTime = null;
          this.temperature = null;
        } finally {
          this.isLoadingInfo = false;
          this.esPrimeraCargaInfo = false;
        }
      },
      error: (error) => {
        console.error('Error al obtener info desde getDate():', error);
        this.dateTime = null;
        this.temperature = null;
        this.isLoadingInfo = false; // Oculta el spinner en caso de error
        this.esPrimeraCargaInfo = false;
      }
    });
  }



  fetchChartData(filtro: 'diario' | 'semanal' | 'mensual'): void {
    this.isLoadingChart = true;
    this.filtroActual = filtro;
    this.noDatosEnRango = false; // Reinicia al cargar

    this.awsapi.getHistoricalData().subscribe({
      next: (response) => {
        try {
          // 1. Parsear correctamente el body
          const bodyObj = typeof response.body === 'string' ? JSON.parse(response.body) : response.body;
          let parsedData: any[] = Array.isArray(bodyObj.historical) ? bodyObj.historical : [];

          // 2. Mapear los campos correctamente
          parsedData = parsedData.map(d => ({
            ...d,
            pm25: d.pm25 ?? d.PM25 ?? null,
            pm10: d.pm10 ?? d.PM10 ?? null,
            time: d.date && d.time ? `${d.date} ${d.time}` : d.dateTime ?? d.time ?? d.date ?? '',
          }));

          // 3. (Resto de tu lógica para filtrar, agrupar y graficar)
          if (!parsedData.length) {
            this.renderEmptyChart();
            this.isLoadingChart = false;
            this.datosGraficoCargados = false;
            this.noDatosEnRango = true; // <-- Aquí
            return;
          }

          if (filtro === 'diario') {
            const fechas = parsedData
              .map((d: any) => d.date)
              .filter((fecha: string | undefined): fecha is string => !!fecha)
              .sort();

            this.minFechaDisponible = fechas[0];
            this.maxFechaDisponible = fechas[fechas.length - 1];

            if (!this.fechaSeleccionada) {
              this.fechaSeleccionada = this.maxFechaDisponible;
            }

            const datosFiltrados = parsedData.filter(
              d => d.date && d.date === this.fechaSeleccionada
            );

            if (!datosFiltrados.length) {
              this.renderEmptyChart();
              this.isLoadingChart = false;
              this.datosGraficoCargados = false;
              this.noDatosEnRango = true; // <-- Aquí
              return;
            }

            const agrupado = this.agruparDatos(datosFiltrados, filtro);
            const labels = Object.keys(agrupado).sort();

            const valoresPM25 = labels.map(label => this.calcularPromedio(agrupado[label], 'pm25'));
            const valoresPM10 = labels.map(label => this.calcularPromedio(agrupado[label], 'pm10'));
            const suggestedMax = Math.ceil(Math.max(...valoresPM25, ...valoresPM10) * 1.0);

            const labelsSoloHora = labels.map(label => {
              const partes = label.split(' ');
              if (partes.length > 1) {
                return partes.slice(1).join(' ');
              }
              return label;
            });

            this.lineChartLabels = labelsSoloHora;
            this.lineChartData = [
              {
                data: valoresPM25,
                label: 'PM2.5',
                borderColor: '#007bff',
                backgroundColor: 'transparent',
                tension: 0.4,
                fill: false,
                pointBackgroundColor: '#007bff',
              },
              {
                data: valoresPM10,
                label: 'PM10',
                borderColor: '#28a745',
                backgroundColor: 'transparent',
                tension: 0.4,
                fill: false,
                pointBackgroundColor: '#28a745',
              }
            ];

            this.lineChartOptions = {
              responsive: true,
              plugins: { legend: { display: true } },
              scales: {
                x: {},
                y: {
                  beginAtZero: true,
                  suggestedMax: suggestedMax
                }
              }
            };

            this.datosGraficoCargados = true;
          } else if (filtro === 'semanal' || filtro === 'mensual') {
            // Agrupa los datos por semana o mes
            const agrupado = this.agruparDatos(parsedData, filtro);
            const labels = Object.keys(agrupado).sort();

            const valoresPM25 = labels.map(label => this.calcularPromedio(agrupado[label], 'pm25'));
            const valoresPM10 = labels.map(label => this.calcularPromedio(agrupado[label], 'pm10'));
            const suggestedMax = Math.ceil(Math.max(...valoresPM25, ...valoresPM10) * 1.0);

            this.lineChartLabels = labels;
            this.lineChartData = [
              {
                data: valoresPM25,
                label: 'PM2.5',
                borderColor: '#007bff',
                backgroundColor: 'transparent',
                tension: 0.4,
                fill: false,
                pointBackgroundColor: '#007bff',
              },
              {
                data: valoresPM10,
                label: 'PM10',
                borderColor: '#28a745',
                backgroundColor: 'transparent',
                tension: 0.4,
                fill: false,
                pointBackgroundColor: '#28a745',
              }
            ];

            this.lineChartOptions = {
              responsive: true,
              plugins: { legend: { display: true } },
              scales: {
                x: {},
                y: {
                  beginAtZero: true,
                  suggestedMax: suggestedMax
                }
              }
            };

            this.datosGraficoCargados = true;
          }
          // --- Add your weekly/monthly logic here as needed ---

        } catch (e) {
          console.error('Error al parsear datos del gráfico:', e);
          this.renderEmptyChart();
          this.datosGraficoCargados = false;
          this.noDatosEnRango = true; // <-- Aquí
        } finally {
          this.isLoadingChart = false;
          this.esPrimeraCarga = false;
        }
      },
      error: (error) => {
        console.error('Error al obtener datos del gráfico:', error);
        this.renderEmptyChart();
        this.isLoadingChart = false;
        this.esPrimeraCarga = false;
        this.datosGraficoCargados = false;
        this.noDatosEnRango = true; // <-- Aquí
      }
    });
  }



  // Los siguientes métodos se mantienen igual que en tu código original
  renderEmptyChart(): void {
    this.lineChartLabels = [];
    this.lineChartData = [{
      data: [],
      label: 'Contaminación',
      borderColor: '#ccc',
      backgroundColor: 'transparent',
      pointBackgroundColor: '#ccc',
      fill: false,
      tension: 0.4,
    }];
    this.datosGraficoCargados = false;
  }

  agruparDatos(data: any[], filtro: 'diario' | 'semanal' | 'mensual'): { [key: string]: any[] } {
    const grupos: { [key: string]: any[] } = {};

    data.forEach((item) => {
      const fecha = new Date(item.time.replace(' ', 'T')); // <-- aquí es el cambio

      let clave: string = '';
      if (filtro === 'diario') {
        const horas = fecha.getHours();
        const minutos = fecha.getMinutes();
        const fechaStr = fecha.toISOString().split('T')[0]; // "YYYY-MM-DD"

        if (this.agrupacionDiaria === 'minuto') {
          clave = `${fechaStr} ${horas.toString().padStart(2, '0')}:${minutos.toString().padStart(2, '0')}`;
        } else if (this.agrupacionDiaria === 'hora') {
          clave = `${fechaStr} ${horas.toString().padStart(2, '0')}:00`;
        } else if (this.agrupacionDiaria === 'bloque2h') {
          const bloqueInicio = Math.floor(horas / 2) * 2;
          clave = `${fechaStr} ${bloqueInicio.toString().padStart(2, '0')}:00 - ${(bloqueInicio + 2).toString().padStart(2, '0')}:00`;
        }
      } else if (filtro === 'semanal') {
        const primeraDelAño = new Date(fecha.getFullYear(), 0, 1);
        const semana = Math.ceil((((+fecha - +primeraDelAño) / 86400000) + primeraDelAño.getDay() + 1) / 7);
        clave = `${fecha.getFullYear()}-S${semana}`;
      } else {
        clave = `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, '0')}`;
      }

      if (clave !== '') {
        if (!grupos[clave]) grupos[clave] = [];
        grupos[clave].push(item);
      }
    });

    return grupos;
  }

  calcularPromedio(datos: any[], campo: 'pm25' | 'pm10'): number {
    const valores = datos.map(d => Number(d[campo])).filter(v => !isNaN(v));
    if (valores.length === 0) return 0;
    const suma = valores.reduce((acc, val) => acc + val, 0);
    return parseFloat((suma / valores.length).toFixed(2));
  }



  obtenerSemanaISO(fecha: Date): number {
    const tempDate = new Date(Date.UTC(fecha.getFullYear(), fecha.getMonth(), fecha.getDate()));
    const dayNum = tempDate.getUTCDay() || 7;
    tempDate.setUTCDate(tempDate.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(tempDate.getUTCFullYear(), 0, 1));
    return Math.ceil((((tempDate as any) - (yearStart as any)) / 86400000 + 1) / 7);
  }

  downloadReport(format: 'pdf' | 'excel'): void {
    // Filtra los datos del día seleccionado
    this.awsapi.getHistoricalData().subscribe({
      next: (response) => {
        const bodyObj = typeof response.body === 'string' ? JSON.parse(response.body) : response.body;

        // Base de datos: bodyObj.historical o el propio bodyObj si ya es array
        let parsedData: any[] = Array.isArray(bodyObj?.historical)
          ? bodyObj.historical
          : (Array.isArray(bodyObj) ? bodyObj : []);

        // Normalización de campos (PMs, time/date y taller_id)
        parsedData = parsedData.map((d: any) => ({
          ...d,
          pm25: d?.pm25 ?? d?.PM25 ?? null,
          pm10: d?.pm10 ?? d?.PM10 ?? null,
          time: (d?.date && d?.time) ? `${d.date} ${d.time}` : (d?.dateTime ?? d?.time ?? d?.date ?? ''),
          date: d?.date ?? (d?.time ? String(d.time).split(' ')[0] : null),
          taller_id: d?.taller_id ?? null,
        }));
        const datosFiltrados = parsedData.filter(
          d => d.date && d.date === this.fechaSeleccionada
        );

        // Si no hay datos, muestra el mensaje y NO descarga
        if (!datosFiltrados.length) {
          this.noDatosParaDescargar = true;
          this.mensajeDescarga = '';
          return;
        } else {
          this.noDatosParaDescargar = false;
          this.mensajeDescarga = 'Descarga de reporte realizado';
        }

        // Genera imagen del gráfico
        const chartElement = document.querySelector('canvas');
        let chartImg = '';
        if (chartElement) {
          chartImg = (chartElement as HTMLCanvasElement).toDataURL('image/png');
        }

        if (format === 'pdf') {
          const doc = new jsPDF();
          doc.text(`Reporte de calidad del aire - ${this.fechaSeleccionada}`, 10, 10);

          // Agrega imagen del gráfico
          if (chartImg) {
            doc.addImage(chartImg, 'PNG', 10, 20, 180, 60);
          }

          // Agrega tabla de datos crudos (vacía si no hay datos)
          const tableData = datosFiltrados.map(d => [
            d.time, d.pm25, d.pm10
          ]);
          autoTable(doc, {
            head: [['Fecha/Hora', 'PM2.5', 'PM10']],
            body: tableData,
            startY: 90
          });

          doc.save(`reporte_${this.fechaSeleccionada}.pdf`);
        } else if (format === 'excel') {
          // Prepara datos para Excel (vacío si no hay datos)
          const wsData = [
            ['Fecha/Hora', 'PM2.5', 'PM10'],
            ...datosFiltrados.map(d => [d.time, d.pm25, d.pm10])
          ];
          const ws = XLSX.utils.aoa_to_sheet(wsData);
          const wb = XLSX.utils.book_new();
          XLSX.utils.book_append_sheet(wb, ws, 'Datos');

          // No se puede agregar imagen al Excel fácilmente sin librerías avanzadas
          XLSX.writeFile(wb, `reporte_${this.fechaSeleccionada}.xlsx`);
        }
      },
      error: (error) => {
        console.error('Error al descargar reporte:', error);
        this.noDatosParaDescargar = true;
        this.mensajeDescarga = '';
      }
    });
  }

  // Llama a esta función cuando cambia la fecha
  onFechaSeleccionadaChange(): void {
    this.fetchChartData('diario');
  }

  onFiltroChange(filtro: 'diario' | 'semanal' | 'mensual'): void {
    this.fetchChartData(filtro);
  }

  // Llama a esta función después de actualizar los datos
  private filtrosActivos: boolean | null = null;
  checkNotifications(): void {
    // Alerta: sensor inactivo por más de 15 minutos
    if (this.dateTime) {
      const lastDate = new Date(this.dateTime.replace(' ', 'T'));
      const now = new Date();
      const diffMinutes = (now.getTime() - lastDate.getTime()) / 60000;
      if (diffMinutes > 20) {
        this.notificationService.add('Alerta: sensor inactivo por más de 15 minutos');
      }
    }

    // Lógica de filtros activados/desactivados por nivel de contaminación
    const contaminacionAlta = (this.pm25 !== null && this.pm25 > 100) || (this.pm10 !== null && this.pm10 > 100);

    if (contaminacionAlta && this.filtrosActivos !== true) {
      this.notificationService.add('Filtros activados por alta contaminación');
      this.filtrosActivos = true;
      console.log('pm25:', this.pm25, 'pm10:', this.pm10);
    } else if (!contaminacionAlta && this.filtrosActivos !== false) {
      this.notificationService.add('Filtros desactivados por baja contaminación');
      this.filtrosActivos = false;
      console.log('pm25 no:', this.pm25, 'pm10:', this.pm10);
    }
  }
}

