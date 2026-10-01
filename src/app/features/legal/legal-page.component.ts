import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { TranslationService } from '../../core/services/translation.service';
import { PageLayoutComponent } from '../../shared/components/page-layout/page-layout.component';
import { BackButtonComponent } from '../../shared/components/back-button/back-button.component';
import { CONTACT, CONTROLLER, LEGAL_DOCS, LegalDocId } from './legal-content';
import { LEGAL } from './legal.config';

/**
 * Privacy Policy e Termini di servizio. Pubbliche (senza guard): servono anche a chi non ha
 * ancora un account. Dentro la toolbar per chi e' loggato, con un'intestazione minima per gli altri.
 */
@Component({
  selector: 'app-legal-page',
  imports: [PageLayoutComponent, BackButtonComponent, RouterLink, NgTemplateOutlet],
  template: `
    @if (auth.isLoggedIn()) {
      <app-page-layout>
        <app-back-button />
        <ng-container *ngTemplateOutlet="body" />
      </app-page-layout>
    } @else {
      <div class="gh-gutter py-6 sm:py-8">
        <p class="mb-6 flex items-center justify-between gap-4">
          <a routerLink="/login" class="text-xl font-bold text-white">
            🎮 Game<span class="text-violet-400">Hub</span>
          </a>
          <a routerLink="/login" class="gh-link text-sm">{{ i18n.t('legal.login') }}</a>
        </p>
        <ng-container *ngTemplateOutlet="body" />
      </div>
    }

    <ng-template #body>
      <article class="mx-auto max-w-3xl">
        <h1 class="gh-page-title">{{ doc().title }}</h1>
        <p class="mt-1 text-sm text-slate-500">
          {{ i18n.t('legal.lastUpdated', { date: updatedAt }) }}
        </p>
        <p class="mt-6 text-slate-300">{{ fill(doc().intro) }}</p>

        @for (section of doc().sections; track section.heading) {
          <section class="mt-8">
            <h2 class="gh-section-title">{{ section.heading }}</h2>
            @for (paragraph of section.paragraphs ?? []; track $index) {
              @if (fill(paragraph)) {
                <p class="mt-3 text-slate-300">{{ fill(paragraph) }}</p>
              }
            }
            @if (section.items?.length) {
              <ul class="mt-3 list-disc space-y-2 pl-5 text-slate-300">
                @for (item of section.items; track $index) {
                  <li>{{ fill(item) }}</li>
                }
              </ul>
            }
          </section>
        }
      </article>
    </ng-template>
  `,
})
export class LegalPageComponent {
  readonly auth = inject(AuthService);
  readonly i18n = inject(TranslationService);
  private readonly route = inject(ActivatedRoute);

  readonly updatedAt = LEGAL.updatedAt;

  private readonly docId = this.route.snapshot.data['doc'] as LegalDocId;
  readonly doc = computed(() => LEGAL_DOCS[this.docId][this.i18n.lang()]);

  /** Sostituisce i segnaposto del titolare; un paragrafo solo-contatto sparisce se manca l'email. */
  fill(text: string): string {
    return text.replace(CONTROLLER, LEGAL.controllerName).replace(CONTACT, this.contactSentence());
  }

  private contactSentence(): string {
    if (!LEGAL.contactEmail) return '';
    return this.i18n.lang() === 'it'
      ? `Per esercitare i tuoi diritti o per qualsiasi domanda scrivi a ${LEGAL.contactEmail}.`
      : `To exercise your rights or for any question write to ${LEGAL.contactEmail}.`;
  }
}
