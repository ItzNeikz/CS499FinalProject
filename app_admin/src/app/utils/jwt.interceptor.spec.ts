import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { authInterceptProvider } from './jwt.interceptor';
import { AuthenticationService } from '../services/authentication.service';

function fakeToken(exp: number): string {
  return 'h.' + btoa(JSON.stringify({ email: 'a@b.c', name: 'A', exp })) + '.s';
}

describe('JwtInterceptor', () => {
  let http: HttpClient;
  let ctrl: HttpTestingController;
  let auth: AuthenticationService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptorsFromDi()),
        provideHttpClientTesting(),
        authInterceptProvider
      ]
    });
    http = TestBed.inject(HttpClient);
    ctrl = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(AuthenticationService);
  });

  afterEach(() => localStorage.clear());

  it('adds the bearer token to trip requests when logged in', () => {
    const token = fakeToken(Math.floor(Date.now() / 1000) + 3600);
    auth.saveToken(token);
    http.post('http://localhost:3000/api/trips', {}).subscribe();
    const req = ctrl.expectOne('http://localhost:3000/api/trips');
    expect(req.request.headers.get('Authorization')).toBe(`Bearer ${token}`);
  });

  it('does not add a token to the login request', () => {
    auth.saveToken(fakeToken(Math.floor(Date.now() / 1000) + 3600));
    http.post('http://localhost:3000/api/login', {}).subscribe();
    const req = ctrl.expectOne('http://localhost:3000/api/login');
    expect(req.request.headers.has('Authorization')).toBe(false);
  });

  it('sends no token when logged out', () => {
    http.get('http://localhost:3000/api/trips').subscribe();
    const req = ctrl.expectOne('http://localhost:3000/api/trips');
    expect(req.request.headers.has('Authorization')).toBe(false);
  });
});
