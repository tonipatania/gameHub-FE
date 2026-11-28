import { Component, computed, inject, input, output, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import {
  DELETED_USERNAME,
  REPLY_EDIT_WINDOW_MS,
  ReviewReply,
} from '../../../core/models/review.model';
import { AuthService } from '../../../core/services/auth.service';
import { ReviewService } from '../../../core/services/review.service';
import { ToastService } from '../../../core/services/toast.service';
import { TranslationService } from '../../../core/services/translation.service';
import { relativeTime } from '../../utils/relative-time';

const MAX_REPLY_LENGTH = 500;

/**
 * Una singola risposta (di qualsiasi livello) con le sue azioni: like, rispondi, modifica (solo
 * l'autore e solo entro 15 minuti) ed elimina. Parla da solo con il backend per like, modifica ed
 * eliminazione e comunica il risultato con `updated`; per "rispondi" chiede al genitore di aprire
 * il campo (`replyRequested`), perche' la risposta nuova va inserita nel thread.
 * Una risposta eliminata resta come segnaposto, senza testo e senza azioni.
 */
@Component({
  selector: 'app-reply-item',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <div class="flex gap-3">
      <div
        class="flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-600 to-cyan-500 font-bold text-white"
        [class]="nested() ? 'h-6 w-6 text-[10px]' : 'h-8 w-8 text-xs'"
        aria-hidden="true"
      >
        {{ initials() }}
      </div>
      <div class="min-w-0 flex-1 rounded-lg bg-slate-800/60 px-3 py-2">
        <div class="flex flex-wrap items-center gap-x-2 text-xs">
          @if (authorDeleted()) {
            <span class="italic text-slate-500">{{ i18n.t('replies.deletedUser') }}</span>
          } @else {
            <a [routerLink]="['/profile', reply().username]" class="font-semibold gh-link">
              {{ reply().username }}
            </a>
          }
          <span class="text-slate-500">{{ timeAgo() }}</span>
          @if (reply().editedAt && !reply().deleted) {
            <span class="text-slate-500">{{ i18n.t('replies.edited') }}</span>
          }
        </div>

        @if (reply().deleted) {
          <p class="mt-1 text-sm italic text-slate-500">{{ i18n.t('replies.deletedText') }}</p>
        } @else if (editing()) {
          <form (submit)="onEditSubmit($event)" class="mt-2">
            <textarea
              [formControl]="editControl"
              rows="2"
              [attr.maxlength]="maxLength"
              class="gh-input resize-none text-sm"
            ></textarea>
            <div class="mt-2 flex items-center justify-end gap-2">
              <button type="button" (click)="cancelEdit()" class="gh-btn gh-btn-outline gh-btn-sm">
                {{ i18n.t('replies.cancel') }}
              </button>
              <button
                type="submit"
                [disabled]="editControl.invalid || saving()"
                class="gh-btn gh-btn-primary gh-btn-sm"
              >
                {{ i18n.t('replies.save') }}
              </button>
            </div>
          </form>
        } @else {
          <p class="mt-1 whitespace-pre-line break-words text-sm text-slate-200">
            @if (nested() && reply().replyToUsername) {
              <span class="font-semibold text-violet-300">@{{ mentionName() }}</span>
            }
            {{ reply().comment }}
          </p>
        }

        @if (!reply().deleted && !editing()) {
          <div class="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
            <button
              type="button"
              (click)="toggleLike()"
              [disabled]="!canLike() || liking()"
              [attr.aria-pressed]="liked()"
              [attr.aria-label]="liked() ? i18n.t('replies.unlike') : i18n.t('replies.like')"
              class="cursor-pointer transition enabled:hover:text-rose-400 disabled:cursor-default"
              [class.text-rose-400]="liked()"
            >
              <span aria-hidden="true">{{ liked() ? '♥' : '♡' }}</span>
              {{ reply().likeCount }}
            </button>
            @if (canReply()) {
              <button
                type="button"
                (click)="replyRequested.emit(reply())"
                class="cursor-pointer transition hover:text-violet-300"
              >
                {{ i18n.t('replies.reply') }}
              </button>
            }
            @if (canEdit()) {
              <button
                type="button"
                (click)="startEdit()"
                class="cursor-pointer transition hover:text-violet-300"
              >
                {{ i18n.t('replies.edit') }}
              </button>
            }
            @if (isAuthor()) {
              <button
                type="button"
                (click)="remove()"
                class="ml-auto cursor-pointer transition hover:text-rose-400"
              >
                {{ i18n.t('replies.delete') }}
              </button>
            }
          </div>
        }
      </div>
    </div>
  `,
})
export class ReplyItemComponent {
  private readonly auth = inject(AuthService);
  private readonly reviewService = inject(ReviewService);
  private readonly toast = inject(ToastService);
  readonly i18n = inject(TranslationService);

  readonly reply = input.required<ReviewReply>();
  /** utente loggato: puo' rispondere anche chi ha scritto la recensione, ma non a se stesso lì */
  readonly canReply = input(false);
  /** risposta di secondo livello: avatar piu' piccolo e @menzione davanti al testo */
  readonly nested = input(false);
  /** la risposta aggiornata dopo un like, una modifica o una cancellazione */
  readonly updated = output<ReviewReply>();
  readonly replyRequested = output<ReviewReply>();

  readonly maxLength = MAX_REPLY_LENGTH;
  readonly liking = signal(false);
  readonly saving = signal(false);
  readonly editing = signal(false);
  readonly editControl = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.maxLength(MAX_REPLY_LENGTH)],
  });

  readonly isAuthor = computed(
    () => !this.reply().deleted && this.reply().username === this.auth.currentUser(),
  );
  readonly canEdit = computed(
    () => this.isAuthor() && Date.now() - Date.parse(this.reply().createdAt) < REPLY_EDIT_WINDOW_MS,
  );
  /** non si mette like ai propri contenuti ne' da disconnessi (il server lo rifiuterebbe) */
  readonly canLike = computed(
    () =>
      !!this.auth.currentUser() &&
      !this.reply().deleted &&
      this.reply().username !== this.auth.currentUser(),
  );
  readonly liked = computed(() => this.reviewService.hasLikedReply(this.reply().id));
  readonly authorDeleted = computed(() => this.reply().username === DELETED_USERNAME);
  readonly mentionName = computed(() =>
    this.reply().replyToUsername === DELETED_USERNAME
      ? this.i18n.t('replies.deletedUser')
      : this.reply().replyToUsername,
  );
  readonly initials = computed(() =>
    this.authorDeleted() ? '?' : this.reply().username.slice(0, 2).toUpperCase(),
  );

  timeAgo(): string {
    return relativeTime(this.reply().createdAt, this.i18n);
  }

  toggleLike(): void {
    if (!this.canLike() || this.liking()) return;

    this.liking.set(true);
    const request = this.liked()
      ? this.reviewService.unlikeReply(this.reply().id)
      : this.reviewService.likeReply(this.reply().id);
    request.subscribe({
      next: (updated) => {
        this.liking.set(false);
        this.updated.emit(updated);
      },
      error: () => {
        this.liking.set(false);
        this.toast.error(this.i18n.t('replies.error'));
      },
    });
  }

  startEdit(): void {
    this.editControl.setValue(this.reply().comment);
    this.editing.set(true);
  }

  cancelEdit(): void {
    this.editing.set(false);
  }

  onEditSubmit(event: Event): void {
    event.preventDefault();
    this.saveEdit();
  }

  saveEdit(): void {
    const comment = this.editControl.value.trim();
    if (!comment || this.editControl.invalid || this.saving()) return;

    this.saving.set(true);
    this.reviewService.editReply(this.reply().id, comment).subscribe({
      next: (updated) => {
        this.saving.set(false);
        this.editing.set(false);
        this.updated.emit(updated);
      },
      error: (err: HttpErrorResponse) => {
        this.saving.set(false);
        // 403: la finestra di 15 minuti e' scaduta mentre il campo era aperto
        this.toast.error(this.i18n.t(err.status === 403 ? 'replies.editExpired' : 'replies.error'));
      },
    });
  }

  remove(): void {
    this.reviewService.deleteReply(this.reply().id).subscribe({
      // il backend tiene la riga come segnaposto: qui si rispecchia lo stesso stato
      next: () => this.updated.emit({ ...this.reply(), deleted: true }),
      error: () => this.toast.error(this.i18n.t('replies.error')),
    });
  }
}
