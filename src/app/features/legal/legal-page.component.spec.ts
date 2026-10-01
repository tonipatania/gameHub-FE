import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { LegalPageComponent } from './legal-page.component';
import { LEGAL_DOCS, LegalDocId } from './legal-content';
import { TranslationService } from '../../core/services/translation.service';

describe('LegalPageComponent', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });
  afterEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  function create(doc: LegalDocId) {
    TestBed.configureTestingModule({
      imports: [LegalPageComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: ActivatedRoute, useValue: { snapshot: { data: { doc } } } },
      ],
    });
    const fixture = TestBed.createComponent(LegalPageComponent);
    fixture.detectChanges();
    return fixture;
  }

  it.each(['privacy', 'terms'] as LegalDocId[])(
    'renders every section of the %s document',
    (id) => {
      TestBed.configureTestingModule({});
      const fixture = create(id);
      const lang = TestBed.inject(TranslationService).lang();
      const doc = LEGAL_DOCS[id][lang];

      const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
      expect(text).toContain(doc.title);
      for (const section of doc.sections) {
        expect(text).toContain(section.heading);
      }
    },
  );

  it('shows the guest header with a login link when nobody is logged in', () => {
    const fixture = create('privacy');
    const hrefs = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('a')).map(
      (a) => a.getAttribute('href'),
    );
    expect(hrefs).toContain('/login');
  });

  it('shows the toolbar layout when the user is logged in', () => {
    sessionStorage.setItem('gamehub_user', 'toni');
    const fixture = create('terms');
    expect((fixture.nativeElement as HTMLElement).querySelector('app-navbar')).not.toBeNull();
  });

  it('has the same sections in Italian and English for both documents', () => {
    for (const id of ['privacy', 'terms'] as LegalDocId[]) {
      expect(LEGAL_DOCS[id].it.sections.length).toBe(LEGAL_DOCS[id].en.sections.length);
    }
  });
});
