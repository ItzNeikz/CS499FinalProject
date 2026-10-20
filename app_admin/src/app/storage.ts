import { InjectionToken } from '@angular/core';

// Token used to inject the browser's localStorage into components and services
export const BROWSER_STORAGE = new InjectionToken<Storage>('Browser Storage', {
  providedIn: 'root',
  factory: () => localStorage
});
