import { Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { PageLayoutComponent } from '../../shared/components/page-layout/page-layout.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { BackButtonComponent } from '../../shared/components/back-button/back-button.component';
import { LangCode, TranslationService } from '../../core/services/translation.service';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-settings',
  imports: [
    PageLayoutComponent,
    PageHeaderComponent,
    BackButtonComponent,
    ReactiveFormsModule,
    RouterLink,
  ],
  template: `
    <app-page-layout>
      <app-back-button />
      <app-page-header [title]="i18n.t('settings.title')" />

      <div class="grid items-start gap-6 md:grid-cols-2 xl:grid-cols-3">
        <section id="language-section" class="gh-card p-6">
          <h2 class="text-lg font-semibold text-white">
            {{ i18n.t('settings.languageSectionTitle') }}
          </h2>
          <p class="mt-1 text-sm text-slate-400">
            {{ i18n.t('settings.languageSectionDescription') }}
          </p>

          <div class="mt-4 flex gap-2">
            @for (option of i18n.availableLanguages; track option.code) {
              <button
                type="button"
                (click)="select(option.code)"
                class="gh-btn"
                [class]="i18n.lang() === option.code ? 'gh-btn-primary' : 'gh-btn-outline'"
              >
                {{ i18n.t(option.labelKey) }}
              </button>
            }
          </div>
        </section>

        <section id="legal-section" class="gh-card p-6">
          <h2 class="text-lg font-semibold text-white">{{ i18n.t('settings.legalTitle') }}</h2>
          <p class="mt-1 text-sm text-slate-400">{{ i18n.t('settings.legalDescription') }}</p>
          <p class="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm">
            <a routerLink="/privacy" class="gh-link">{{ i18n.t('legal.privacy') }}</a>
            <a routerLink="/terms" class="gh-link">{{ i18n.t('legal.terms') }}</a>
          </p>
        </section>

        <section id="delete-account-section" class="gh-card border-rose-500/30 p-6">
          <h2 class="text-lg font-semibold text-rose-300">
            {{ i18n.t('settings.deleteAccount.title') }}
          </h2>
          <p class="mt-1 text-sm text-slate-400">
            {{ i18n.t('settings.deleteAccount.description') }}
          </p>

          @if (!confirming()) {
            <button
              type="button"
              (click)="confirming.set(true)"
              class="gh-btn gh-btn-danger-soft mt-4"
            >
              {{ i18n.t('settings.deleteAccount.open') }}
            </button>
          } @else {
            <form [formGroup]="deleteForm" (ngSubmit)="deleteAccount()" class="mt-4">
              <label class="block">
                <span class="gh-label">{{ i18n.t('settings.deleteAccount.confirmPrompt') }}</span>
                <input
                  formControlName="password"
                  type="password"
                  autocomplete="current-password"
                  class="gh-input"
                  [attr.aria-label]="i18n.t('settings.deleteAccount.passwordLabel')"
                />
              </label>
              <div class="mt-4 flex flex-wrap gap-2">
                <button
                  type="submit"
                  [disabled]="deleteForm.invalid || deleting()"
                  class="gh-btn gh-btn-danger-soft"
                >
                  {{
                    deleting()
                      ? i18n.t('settings.deleteAccount.confirming')
                      : i18n.t('settings.deleteAccount.confirm')
                  }}
                </button>
                <button
                  type="button"
                  (click)="cancelDelete()"
                  [disabled]="deleting()"
                  class="gh-btn gh-btn-outline"
                >
                  {{ i18n.t('settings.deleteAccount.cancel') }}
                </button>
              </div>
            </form>
          }
        </section>
      </div>
    </app-page-layout>
  `,
})
export class SettingsComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);
  readonly i18n = inject(TranslationService);

  readonly confirming = signal(false);
  readonly deleting = signal(false);

  readonly deleteForm = this.fb.nonNullable.group({
    password: ['', Validators.required],
  });

  select(lang: LangCode): void {
    this.i18n.setLang(lang);
  }

  cancelDelete(): void {
    this.confirming.set(false);
    this.deleteForm.reset();
  }

  deleteAccount(): void {
    if (this.deleteForm.invalid || this.deleting()) return;

    this.deleting.set(true);
    this.auth.deleteAccount(this.deleteForm.getRawValue().password).subscribe({
      next: () => {
        this.deleting.set(false);
        this.toast.success(this.i18n.t('settings.deleteAccount.success'));
        this.router.navigate(['/login']);
      },
      error: (err: HttpErrorResponse) => {
        this.deleting.set(false);
        this.toast.error(this.errorMessage(err));
      },
    });
  }

  private errorMessage(err: HttpErrorResponse): string {
    switch (err.status) {
      case 403:
        return this.i18n.t('settings.deleteAccount.wrongPassword');
      case 409:
        return this.i18n.t('settings.deleteAccount.adminBlocked');
      case 429:
        return this.i18n.t('settings.deleteAccount.tooManyAttempts');
      default:
        return this.i18n.t('settings.deleteAccount.genericError');
    }
  }
}
