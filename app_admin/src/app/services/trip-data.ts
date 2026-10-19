import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Trip } from '../models/trip';

@Injectable({ providedIn: 'root' })
export class TripDataService {
  private http = inject(HttpClient);
  private url = 'http://localhost:3000/api/trips';

  getTrips(): Observable<Trip[]> {
    return this.http.get<Trip[]>(this.url);
  }
  getTrip(id: string): Observable<Trip> {
    return this.http.get<Trip>(`${this.url}/${id}`);
  }
  addTrip(trip: Trip): Observable<Trip> {
    return this.http.post<Trip>(this.url, trip);
  }
  updateTrip(id: string, trip: Trip): Observable<Trip> {
    return this.http.put<Trip>(`${this.url}/${id}`, trip);
  }
  deleteTrip(id: string): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
