import { Component, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BackendWarmupService } from '../../../core/services/backend-warmup.service';
import { TranslationService } from '../../../core/services/translation.service';

/** Cornice delle pagine senza toolbar (login, registrazione, recupero password): centrata, stretta. */
@Component({
  selector: 'app-auth-shell',
  imports: [RouterLink],
  host: { class: 'flex min-h-screen items-center justify-center gh-gutter py-8' },
  template: `
    <div class="w-full max-w-md">
      <div class="mb-8 text-center">
        <span class="text-5xl">🎮</span>
        @if (brand()) {
          <h1 class="mt-4 text-3xl font-bold text-white">
            @if (headingPrefix()) {
              {{ headingPrefix() }}
            }
            Game<span class="text-violet-400">Hub</span>
          </h1>
        }
        @if (subtitle()) {
          <p class="mt-2 text-slate-400">{{ subtitle() }}</p>
        }
      </div>
      @if (warmup.waking()) {
        <p
          role="status"
          class="mb-4 rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-200"
        >
          {{ i18n.t('common.serverWaking') }}
        </p>
      }
      <ng-content />
      <p class="mt-6 flex justify-center gap-4 text-xs text-slate-500">
        <a routerLink="/privacy" class="hover:text-slate-300">{{ i18n.t('legal.privacy') }}</a>
        <a routerLink="/terms" class="hover:text-slate-300">{{ i18n.t('legal.terms') }}</a>
      </p>
    </div>
  `,
})
export class AuthShellComponent {
  readonly i18n = inject(TranslationService);
  readonly warmup = inject(BackendWarmupService);

  /** mostra il titolo "GameHub" sotto il logo (la conferma email ha solo il logo) */
  readonly brand = input(true);
  /** testo prima di "GameHub", es. "Iscriviti a" */
  readonly headingPrefix = input('');
  readonly subtitle = input('');
}
