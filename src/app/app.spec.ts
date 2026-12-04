import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { App } from './app';
import { routes } from './app.routes';

describe('App & Routing', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter(routes)],
    }).compileComponents();
  });

  it('should create the root application component', () => {
    const fixture = TestBed.createComponent(App);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('should redirect empty path to /dashboard', async () => {
    const router = TestBed.inject(Router);
    const fixture = TestBed.createComponent(App);
    await router.navigateByUrl('/');
    fixture.detectChanges();
    expect(router.url).toBe('/dashboard');
  });

  it('should navigate cleanly across all feature routes', async () => {
    const router = TestBed.inject(Router);
    const fixture = TestBed.createComponent(App);
    const targetRoutes = [
      '/dashboard',
      '/design-library',
      '/design-editor',
      '/machine-simulator',
      '/machine-configuration',
      '/experiments',
      '/project-information',
    ];

    for (const target of targetRoutes) {
      const navigated = await router.navigateByUrl(target);
      fixture.detectChanges();
      expect(navigated).toBe(true);
      expect(router.url).toBe(target);
    }
  });
});
