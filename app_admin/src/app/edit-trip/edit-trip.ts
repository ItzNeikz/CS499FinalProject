import { Component, inject, OnInit, ChangeDetectorRef } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TripDataService } from '../services/trip-data';
import { tripFields } from '../models/trip-fields';

@Component({
  selector: 'app-edit-trip',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './edit-trip.html',
  styleUrl: './edit-trip.css',
})
export class EditTrip implements OnInit {
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private service = inject(TripDataService);
  private cdr = inject(ChangeDetectorRef);
  fields = tripFields;
  error = '';
  id = '';
  form!: FormGroup;

  ngOnInit() {
    this.id = this.route.snapshot.paramMap.get('id') ?? '';
    this.service.getTrip(this.id).subscribe({
      next: (t) => {
        this.form = this.fb.nonNullable.group({
          code: [t.code, Validators.required],
          name: [t.name, Validators.required],
          length: [t.length, Validators.required],
          start: [t.start.substring(0, 10), Validators.required],
          resort: [t.resort, Validators.required],
          perPerson: [t.perPerson, Validators.required],
          image: [t.image, Validators.required],
          description: [t.description, Validators.required],
        });
        this.cdr.markForCheck();
      },
      error: () => (this.error = 'Unable to load trip.'),
    });
  }

  submit() {
    if (this.form.invalid) return;
    this.service.updateTrip(this.id, this.form.getRawValue()).subscribe({
      next: () => this.router.navigate(['']),
      error: () => (this.error = 'Unable to update trip.'),
    });
  }
}
