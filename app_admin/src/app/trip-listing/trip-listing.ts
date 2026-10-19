import { Component, inject, signal, OnInit } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TripCard } from '../trip-card/trip-card';
import { TripDataService } from '../services/trip-data';
import { Trip } from '../models/trip';

@Component({
  selector: 'app-trip-listing',
  imports: [TripCard, RouterLink],
  templateUrl: './trip-listing.html',
  styleUrl: './trip-listing.css',
})
export class TripListing implements OnInit {
  private service = inject(TripDataService);
  private router = inject(Router);
  trips = signal<Trip[]>([]);
  error = signal('');

  ngOnInit() {
    this.load();
  }

  load() {
    this.service.getTrips().subscribe({
      next: (t) => this.trips.set(t),
      error: () => this.error.set('Unable to load trips from the API.'),
    });
  }

  edit(trip: Trip) {
    this.router.navigate(['edit-trip', trip._id]);
  }

  remove(trip: Trip) {
    if (!confirm(`Delete ${trip.name}?`)) return;
    this.service.deleteTrip(trip._id!).subscribe({
      next: () => this.load(),
      error: () => this.error.set('Delete failed.'),
    });
  }
}
