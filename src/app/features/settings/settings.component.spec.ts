import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router, provideRouter } from '@angular/router';
import { SettingsComponent } from './settings.component';
import { TranslationService } from '../../core/services/translation.service';
import { ToastService } from '../../core/services/toast.service';
import { environment } from '../../../environments/environment';

describe('SettingsComponent', () => {
  let httpMock: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    TestBed.configureTestingModule({
      imports: [SettingsComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
    sessionStorage.clear();
  });

  function create() {
    const fixture = TestBed.createComponent(SettingsComponent);
    fixture.detectChanges();
    return fixture;
  }

  it('selecting a language updates TranslationService', () => {
    const fixture = create();
    const i18n = TestBed.inject(TranslationService);

    fixture.componentInstance.select('it');

    expect(i18n.lang()).toBe('it');
    expect(localStorage.getItem('gamehub_lang')).toBe('it');
  });

  it('renders a button per available language', () => {
    const fixture = create();
    // scoped to the language section: the page also renders a back button and other sections
    const buttons = (fixture.nativeElement as HTMLElement).querySelectorAll(
      '#language-section button',
    );
    expect(buttons.length).toBe(fixture.componentInstance.i18n.availableLanguages.length);
  });

  it('links to the privacy policy and the terms of service', () => {
    const fixture = create();
    const links = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('#legal-section a'),
    ).map((a) => a.getAttribute('href'));
    expect(links).toEqual(['/privacy', '/terms']);
  });

  describe('delete account', () => {
    it('asks for the password only after the user opts in', () => {
      const fixture = create();
      const root = fixture.nativeElement as HTMLElement;
      expect(root.querySelector('#delete-account-section input')).toBeNull();

      fixture.componentInstance.confirming.set(true);
      fixture.detectChanges();

      expect(root.querySelector('#delete-account-section input[type="password"]')).not.toBeNull();
    });

    it('cancel hides the form and clears the typed password', () => {
      const fixture = create();
      const cmp = fixture.componentInstance;
      cmp.confirming.set(true);
      cmp.deleteForm.setValue({ password: 'secret' });

      cmp.cancelDelete();

      expect(cmp.confirming()).toBe(false);
      expect(cmp.deleteForm.getRawValue().password).toBe('');
    });

    it('does not call the backend without a password', () => {
      const fixture = create();
      fixture.componentInstance.deleteAccount();
      httpMock.expectNone(`${environment.apiUrl}/user/account`);
    });

    it('on success deletes, notifies and goes to the login page', () => {
      sessionStorage.setItem('gamehub_user', 'toni');
      sessionStorage.setItem('gamehub_token', 'tok');
      const fixture = create();
      const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
      const success = vi.spyOn(TestBed.inject(ToastService), 'success');
      fixture.componentInstance.deleteForm.setValue({ password: 'Password1!' });

      fixture.componentInstance.deleteAccount();
      httpMock.expectOne(`${environment.apiUrl}/user/account`).flush('Account eliminato');

      expect(success).toHaveBeenCalled();
      expect(navigate).toHaveBeenCalledWith(['/login']);
      expect(sessionStorage.getItem('gamehub_token')).toBeNull();
    });

    it.each([
      [403, 'settings.deleteAccount.wrongPassword'],
      [409, 'settings.deleteAccount.adminBlocked'],
      [429, 'settings.deleteAccount.tooManyAttempts'],
      [500, 'settings.deleteAccount.genericError'],
    ])('maps HTTP %i to its own error message and stays on the page', (status, key) => {
      const fixture = create();
      const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
      const error = vi.spyOn(TestBed.inject(ToastService), 'error');
      fixture.componentInstance.deleteForm.setValue({ password: 'x' });

      fixture.componentInstance.deleteAccount();
      httpMock
        .expectOne(`${environment.apiUrl}/user/account`)
        .flush('nope', { status, statusText: 'err' });

      expect(error).toHaveBeenCalledWith(TestBed.inject(TranslationService).t(key));
      expect(navigate).not.toHaveBeenCalled();
      expect(fixture.componentInstance.deleting()).toBe(false);
    });
  });
});
