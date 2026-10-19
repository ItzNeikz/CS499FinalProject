import { Component, input, output } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Trip } from '../models/trip';

@Component({
  selector: 'app-trip-card',
  imports: [DatePipe],
  templateUrl: './trip-card.html',
  styleUrl: './trip-card.css',
})
export class TripCard {
  trip = input.required<Trip>();
  edit = output<Trip>();
  remove = output<Trip>();
  imageUrl(name: string) {
    return `http://localhost:3000/images/${name}`;
  }
}
