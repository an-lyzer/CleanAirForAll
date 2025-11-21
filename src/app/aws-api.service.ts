import { ApplicationConfig, Injectable } from '@angular/core';
import { provideRouter } from '@angular/router';
import { routes } from './app.routing';
import { HttpClient, provideHttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

@Injectable({
  providedIn: 'root' //nuevo
})
export class AWSApiService {
  private apiUrlAQI: string = 'https://jdvg26gdpb.execute-api.us-east-2.amazonaws.com/dev'; // Replace with your actual API URL
  private dateUrlIoT: string = 'https://jdvg26gdpb.execute-api.us-east-2.amazonaws.com/dev'; // Replace with your actual API URL
  private apiUrlAQIHistorical: string = 'https://jdvg26gdpb.execute-api.us-east-2.amazonaws.com/dev/historical'; // Replace with your actual API URL AQUI VA OTRA
  constructor(private http: HttpClient) { }



  getDataAQI(): Observable<any> {
    return this.http.get<any>(this.apiUrlAQI);
  }
  getDate(): Observable<any> {
    return this.http.get<any>(this.dateUrlIoT);
  }


  // // Datos históricos desde fecha fija
  getHistoricalData(): Observable<any> {
    const from = '2025-06-19T00:00:00';
    return this.http.get<any>(`${this.apiUrlAQIHistorical}?from=${from}`);

  }

  // Datos históricos desde fecha fija
  // getHistoricalData(limit: number = 1000, nextKey?: string, from?: string): Observable<any> {
  //   let params = `?limit=${limit}`;
  //   if (nextKey) {
  //     params += `&nextKey=${encodeURIComponent(nextKey)}`;
  //   }
  //   if (from) {
  //     params += `&from=${encodeURIComponent(from)}`;
  //   }
  //   return this.http.get<any>(`${this.apiUrlAQIHistorical}${params}`);
  // }

  // Datos en tiempo real (últimos 5 minutos)
  getRealtimeData(): Observable<any> {
    return this.http.get<any>(`${this.apiUrlAQI}?from=20s`);
  }

  getPredicciones(fecha: string) {
    // Reemplaza la URL por la de tu API Gateway
    return this.http.post('https://alf5qllu2qwjpjxk3ry733nfbi0rcoye.lambda-url.us-east-2.on.aws/', { date: fecha });
  }
};


