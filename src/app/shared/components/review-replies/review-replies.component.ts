import { Component, computed, inject, input, OnInit, output, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { ReviewReply } from '../../../core/models/review.model';
import { AuthService } from '../../../core/services/auth.service';
import { ReviewService } from '../../../core/services/review.service';
import { ToastService } from '../../../core/services/toast.service';
import { TranslationService } from '../../../core/services/translation.service';
import { LoadingSpinnerComponent } from '../loading-spinner/loading-spinner.component';
import { ReplyItemComponent } from '../reply-item/reply-item.component';

const MAX_REPLY_LENGTH = 500;

/**
 * Il thread di risposte sotto una recensione, su due livelli: le risposte alla recensione e, sotto
 * ognuna, quelle date a lei (caricate solo quando si apre "Mostra N risposte"). Rispondere a una
 * risposta di secondo livello non crea un terzo livello: finisce sotto lo stesso genitore con la
 * @menzione di chi l'ha scritta.
 *
 * `canReply` governa solo il campo "rispondi alla recensione" (falso per chi l'ha scritta); a chi
 * ha risposto si puo' sempre rispondere, anche da autore della recensione o a se stessi.
 */
@Component({
  selector: 'app-review-replies',
  imports: [ReactiveFormsModule, NgTemplateOutlet, LoadingSpinnerComponent, ReplyItemComponent],
  template: `
    <div class="mt-4 border-t border-slate-800 pt-4">
      @if (loading()) {
        <app-loading-spinner />
      } @else {
        @if (replies().length === 0) {
          <p class="text-sm text-slate-500">{{ i18n.t('replies.empty') }}</p>
        } @else {
          <ul class="space-y-3">
            @for (reply of replies(); track reply.id) {
              <li>
                <app-reply-item
                  [reply]="reply"
                  [canReply]="loggedIn()"
                  (updated)="onUpdated($event)"
                  (replyRequested)="requestReply($event)"
                />
                @if (replyTarget()?.id === reply.id) {
                  <ng-container *ngTemplateOutlet="nestedForm" />
                }

                @let count = childCounts()[reply.id] ?? 0;
                @if (count > 0) {
                  <button
                    type="button"
                    (click)="toggle(reply.id)"
                    [disabled]="loadingChildren().has(reply.id)"
                    [attr.aria-expanded]="expanded().has(reply.id)"
                    class="ml-11 mt-1 cursor-pointer text-xs text-slate-400 transition hover:text-violet-300"
                  >
                    {{ toggleLabel(reply.id, count) }}
                  </button>
                }
                @if (expanded().has(reply.id)) {
                  <ul class="ml-11 mt-2 space-y-2 border-l border-slate-800 pl-3">
                    @for (item of children()[reply.id] ?? []; track item.id) {
                      <li>
                        <app-reply-item
                          [reply]="item"
                          [nested]="true"
                          [canReply]="loggedIn()"
                          (updated)="onUpdated($event)"
                          (replyRequested)="requestReply($event)"
                        />
                        @if (replyTarget()?.id === item.id) {
                          <ng-container *ngTemplateOutlet="nestedForm" />
                        }
                      </li>
                    }
                  </ul>
                }
              </li>
            }
          </ul>
        }

        @if (canReply()) {
          <!-- (submit) con preventDefault e non (ngSubmit): senza un [formGroup] sul form Angular non
               lo intercetta e il browser ricaricherebbe la pagina -->
          <form (submit)="onSubmit($event)" class="mt-4">
            <textarea
              [formControl]="control"
              rows="2"
              [attr.maxlength]="maxLength"
              [placeholder]="i18n.t('replies.placeholder')"
              class="gh-input resize-none text-sm"
            ></textarea>
            <div class="mt-2 flex items-center justify-between gap-3">
              <span class="text-xs text-slate-500">
                {{ control.value.length }}/{{ maxLength }}
              </span>
              <button
                type="submit"
                [disabled]="control.invalid || submitting()"
                class="gh-btn gh-btn-primary gh-btn-sm"
              >
                {{ i18n.t('replies.submit') }}
              </button>
            </div>
          </form>
        }
      }
    </div>

    <!-- campo per rispondere a una risposta: sotto la riga che si sta commentando -->
    <ng-template #nestedForm>
      <form (submit)="onSubmitNested($event)" class="ml-11 mt-2">
        <p class="mb-1 text-xs text-slate-500">
          {{ i18n.t('replies.replyingTo', { user: replyTargetName() }) }}
        </p>
        <textarea
          [formControl]="nestedControl"
          rows="2"
          [attr.maxlength]="maxLength"
          [placeholder]="i18n.t('replies.placeholder')"
          class="gh-input resize-none text-sm"
        ></textarea>
        <div class="mt-2 flex items-center justify-between gap-3">
          <span class="text-xs text-slate-500">
            {{ nestedControl.value.length }}/{{ maxLength }}
          </span>
          <div class="flex gap-2">
            <button type="button" (click)="cancelReply()" class="gh-btn gh-btn-outline gh-btn-sm">
              {{ i18n.t('replies.cancel') }}
            </button>
            <button
              type="submit"
              [disabled]="nestedControl.invalid || submittingNested()"
              class="gh-btn gh-btn-primary gh-btn-sm"
            >
              {{ i18n.t('replies.submit') }}
            </button>
          </div>
        </div>
      </form>
    </ng-template>
  `,
})
export class ReviewRepliesComponent implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly reviewService = inject(ReviewService);
  private readonly toast = inject(ToastService);
  readonly i18n = inject(TranslationService);

  readonly reviewId = input.required<string>();
  /** falso per l'autore della recensione: puo' leggere le risposte ma non darne una alla recensione */
  readonly canReply = input(false);
  /** il numero totale di risposte, di tutti i livelli, dopo un'aggiunta */
  readonly countChange = output<number>();

  readonly maxLength = MAX_REPLY_LENGTH;
  readonly loggedIn = computed(() => !!this.auth.currentUser());

  readonly loading = signal(true);
  readonly submitting = signal(false);
  readonly submittingNested = signal(false);
  /** risposte di primo livello */
  readonly replies = signal<ReviewReply[]>([]);
  /** risposte di secondo livello per genitore, caricate quando si apre il gruppo */
  readonly children = signal<Record<string, ReviewReply[]>>({});
  readonly childCounts = signal<Record<string, number>>({});
  readonly expanded = signal<ReadonlySet<string>>(new Set());
  readonly loadingChildren = signal<ReadonlySet<string>>(new Set());
  /** la risposta (di qualsiasi livello) a cui sta rispondendo l'utente, se c'e' il campo aperto */
  readonly replyTarget = signal<ReviewReply | null>(null);
  readonly replyTargetName = computed(() => this.replyTarget()?.username ?? '');
  /** tutte le righe del thread, cancellate comprese (restano come segnaposto) */
  readonly total = computed(
    () =>
      this.replies().length +
      Object.values(this.childCounts()).reduce((sum, count) => sum + count, 0),
  );

  readonly control = this.newControl();
  readonly nestedControl = this.newControl();

  ngOnInit(): void {
    const me = this.auth.getUsername();
    if (me) this.reviewService.loadLikedReplies(me);

    this.reviewService.getReplies(this.reviewId()).subscribe({
      next: (replies) => {
        this.replies.set(replies);
        this.loading.set(false);
        this.loadChildCounts(replies);
      },
      error: () => this.loading.set(false),
    });
  }

  private newControl(): FormControl<string> {
    return new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(MAX_REPLY_LENGTH)],
    });
  }

  private loadChildCounts(replies: ReviewReply[]): void {
    if (replies.length === 0) return;
    this.reviewService.getChildReplyCounts(replies.map((r) => r.id)).subscribe({
      next: (counts) => this.childCounts.set(counts),
      // senza i conteggi il thread resta usabile, solo senza il "Mostra N risposte"
      error: () => undefined,
    });
  }

  toggleLabel(replyId: string, count: number): string {
    if (this.expanded().has(replyId)) return this.i18n.t('replies.hide');
    return count === 1
      ? this.i18n.t('replies.showOne')
      : this.i18n.t('replies.showMany', { count });
  }

  /** Apre o chiude il gruppo di risposte sotto una risposta; la prima volta le scarica. */
  toggle(parentId: string): void {
    if (this.expanded().has(parentId)) {
      this.setExpanded(parentId, false);
      return;
    }
    if (this.children()[parentId] !== undefined) {
      this.setExpanded(parentId, true);
      return;
    }
    this.loadChildren(parentId);
  }

  private loadChildren(parentId: string): void {
    this.setLoading(parentId, true);
    this.reviewService.getChildReplies(parentId).subscribe({
      next: (list) => {
        this.children.update((all) => ({ ...all, [parentId]: list }));
        this.childCounts.update((all) => ({ ...all, [parentId]: list.length }));
        this.setLoading(parentId, false);
        this.setExpanded(parentId, true);
      },
      error: () => {
        this.setLoading(parentId, false);
        this.toast.error(this.i18n.t('replies.error'));
      },
    });
  }

  private setExpanded(parentId: string, open: boolean): void {
    this.expanded.update((set) => {
      const next = new Set(set);
      if (open) next.add(parentId);
      else next.delete(parentId);
      return next;
    });
  }

  private setLoading(parentId: string, on: boolean): void {
    this.loadingChildren.update((set) => {
      const next = new Set(set);
      if (on) next.add(parentId);
      else next.delete(parentId);
      return next;
    });
  }

  /** Il genitore sotto cui finisce una risposta data a `target`: sempre di primo livello. */
  private parentOf(target: ReviewReply): string {
    return target.parentReplyId ?? target.id;
  }

  requestReply(target: ReviewReply): void {
    this.nestedControl.reset('');
    this.replyTarget.set(target);
    // la risposta nuova va vista nel suo contesto: se sotto c'e' gia' qualcosa lo si apre
    const parent = this.parentOf(target);
    if ((this.childCounts()[parent] ?? 0) > 0 && this.children()[parent] === undefined) {
      this.loadChildren(parent);
    } else if (this.children()[parent] !== undefined) {
      this.setExpanded(parent, true);
    }
  }

  cancelReply(): void {
    this.replyTarget.set(null);
  }

  onSubmit(event: Event): void {
    event.preventDefault();
    this.submit();
  }

  submit(): void {
    const comment = this.control.value.trim();
    if (!comment || this.control.invalid || this.submitting()) return;

    this.submitting.set(true);
    this.reviewService.createReply(this.reviewId(), comment).subscribe({
      next: (reply) => {
        this.submitting.set(false);
        this.control.reset('');
        this.replies.update((list) => [...list, reply]);
        this.countChange.emit(this.total());
      },
      error: () => {
        this.submitting.set(false);
        this.toast.error(this.i18n.t('replies.error'));
      },
    });
  }

  onSubmitNested(event: Event): void {
    event.preventDefault();
    this.submitNested();
  }

  submitNested(): void {
    const target = this.replyTarget();
    const comment = this.nestedControl.value.trim();
    if (!target || !comment || this.nestedControl.invalid || this.submittingNested()) return;

    this.submittingNested.set(true);
    this.reviewService.createReply(this.reviewId(), comment, target.id).subscribe({
      next: (reply) => {
        this.submittingNested.set(false);
        this.nestedControl.reset('');
        this.replyTarget.set(null);
        this.appendChild(reply.parentReplyId ?? this.parentOf(target), reply);
        this.countChange.emit(this.total());
      },
      error: () => {
        this.submittingNested.set(false);
        this.toast.error(this.i18n.t('replies.error'));
      },
    });
  }

  private appendChild(parentId: string, reply: ReviewReply): void {
    const loaded = this.children()[parentId];
    if (loaded !== undefined) {
      const list = [...loaded, reply];
      this.children.update((all) => ({ ...all, [parentId]: list }));
      this.childCounts.update((all) => ({ ...all, [parentId]: list.length }));
      this.setExpanded(parentId, true);
    } else if ((this.childCounts()[parentId] ?? 0) === 0) {
      // prima risposta sotto questa: non c'e' nulla da scaricare, il gruppo nasce con lei
      this.children.update((all) => ({ ...all, [parentId]: [reply] }));
      this.childCounts.update((all) => ({ ...all, [parentId]: 1 }));
      this.setExpanded(parentId, true);
    } else {
      // gruppo non ancora scaricato: lo si carica, comprendera' gia' la nuova risposta
      this.loadChildren(parentId);
    }
  }

  /** Una risposta cambiata da un like, una modifica o una cancellazione: la riga resta al suo posto. */
  onUpdated(updated: ReviewReply): void {
    const replace = (r: ReviewReply) => (r.id === updated.id ? updated : r);
    if (updated.parentReplyId) {
      const parentId = updated.parentReplyId;
      this.children.update((all) => ({ ...all, [parentId]: (all[parentId] ?? []).map(replace) }));
    } else {
      this.replies.update((list) => list.map(replace));
    }
  }
}
