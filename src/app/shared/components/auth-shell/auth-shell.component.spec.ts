import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { BackendWarmupService } from '../../../core/services/backend-warmup.service';
import { AuthShellComponent } from './auth-shell.component';

@Component({
  imports: [AuthShellComponent],
  template: `<app-auth-shell [brand]="brand" headingPrefix="Join" subtitle="Tagline"
    ><form id="f"></form
  ></app-auth-shell>`,
})
class HostComponent {
  brand = true;
}

describe('AuthShellComponent', () => {
  beforeEach(() =>
    TestBed.configureTestingModule({
      imports: [HostComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }),
  );

  it('shows the logo, the brand title with its prefix, the subtitle and the projected form', () => {
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();

    const text: string = fixture.nativeElement.textContent;
    expect(text).toContain('🎮');
    expect(text).toContain('Join');
    expect(text).toContain('GameHub');
    expect(text).toContain('Tagline');
    expect(fixture.nativeElement.querySelector('#f')).not.toBeNull();
  });

  it('keeps only the logo when the brand title is switched off', () => {
    const fixture = TestBed.createComponent(HostComponent);
    fixture.componentInstance.brand = false;
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('h1')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('🎮');
  });
  it('links to the privacy policy and the terms of service', () => {
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();

    const hrefs = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('a')).map(
      (a) => a.getAttribute('href'),
    );
    expect(hrefs).toEqual(['/privacy', '/terms']);
  });
  it('warns the user only while the backend is waking up', () => {
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('[role="status"]')).toBeNull();

    TestBed.inject(BackendWarmupService).waking.set(true);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('[role="status"]')).not.toBeNull();
  });
});
