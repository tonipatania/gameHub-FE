import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslationService } from '../../../core/services/translation.service';
import { NavbarComponent } from '../navbar/navbar.component';

/**
 * Guscio comune di tutte le pagine autenticate: toolbar + contenuto a tutta larghezza con gli
 * stessi margini (`gh-gutter`) della toolbar. Le pagine ci mettono dentro solo il proprio contenuto.
 */
@Component({
  selector: 'app-page-layout',
  imports: [NavbarComponent, RouterLink],
  host: { class: 'block' },
  template: `
    <app-navbar />
    <main class="gh-gutter py-6 sm:py-8">
      <ng-content />
    </main>
    <footer class="gh-gutter flex justify-center gap-4 pb-8 text-xs text-slate-500">
      <a routerLink="/privacy" class="hover:text-slate-300">{{ i18n.t('legal.privacy') }}</a>
      <a routerLink="/terms" class="hover:text-slate-300">{{ i18n.t('legal.terms') }}</a>
    </footer>
  `,
})
export class PageLayoutComponent {
  readonly i18n = inject(TranslationService);
}
