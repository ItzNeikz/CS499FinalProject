import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { TripDataService } from '../services/trip-data';
import { tripFields } from '../models/trip-fields';

@Component({
  selector: 'app-add-trip',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './add-trip.html',
  styleUrl: './add-trip.css',
})
export class AddTrip {
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private service = inject(TripDataService);
  fields = tripFields;
  error = '';
  form = this.fb.nonNullable.group({
    code: ['', Validators.required],
    name: ['', Validators.required],
    length: ['', Validators.required],
    start: ['', Validators.required],
    resort: ['', Validators.required],
    perPerson: ['', Validators.required],
    image: ['', Validators.required],
    description: ['', Validators.required],
  });

  submit() {
    if (this.form.invalid) return;
    this.service.addTrip(this.form.getRawValue()).subscribe({
      next: () => this.router.navigate(['']),
      error: () => (this.error = 'Unable to save trip.'),
    });
  }
}
