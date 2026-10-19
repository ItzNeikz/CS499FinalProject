import { Component, input, output } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { Trip } from '../models/trip';

@Component({
  selector: 'app-trip-card',
  imports: [CurrencyPipe],
  templateUrl: './trip-card.html',
  styleUrl: './trip-card.css',
})
export class TripCard {
  trip = input.required<Trip>();
  edit = output<Trip>();
  remove = output<Trip>();
}
