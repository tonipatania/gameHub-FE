import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { GameService } from '../../../core/services/game.service';
import { ReviewService } from '../../../core/services/review.service';
import { UserService } from '../../../core/services/user.service';
import { Game } from '../../../core/models/game.model';
import { Review } from '../../../core/models/review.model';
import { PageLayoutComponent } from '../../../shared/components/page-layout/page-layout.component';
import { BackButtonComponent } from '../../../shared/components/back-button/back-button.component';
import {
  LikeChange,
  ReviewCardComponent,
} from '../../../shared/components/review-card/review-card.component';
import { PaginationComponent } from '../../../shared/components/pagination/pagination.component';
import { LoadingSpinnerComponent } from '../../../shared/components/loading-spinner/loading-spinner.component';
import { ScorePickerComponent } from '../../../shared/components/score-picker/score-picker.component';
import { scoreColor } from '../../../shared/utils/score';
import { TranslationService } from '../../../core/services/translation.service';
import { ToastService } from '../../../core/services/toast.service';

const REVIEWS_PAGE_SIZE = 10;

@Component({
  selector: 'app-game-detail',
  imports: [
    ReactiveFormsModule,
    PageLayoutComponent,
    BackButtonComponent,
    ReviewCardComponent,
    PaginationComponent,
    LoadingSpinnerComponent,
    ScorePickerComponent,
  ],
  template: `
    <app-page-layout>
      <app-back-button fallback="/games" />
      @if (loading()) {
        <app-loading-spinner />
      } @else if (!game()) {
        <p class="text-center text-slate-400">{{ i18n.t('gameDetail.notFound') }}</p>
      } @else {
        @let g = game()!;
        <div class="grid items-start gap-8 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <div class="gh-panel overflow-hidden">
            @if (g.url?.headerImage) {
              <div class="aspect-[21/9] overflow-hidden">
                <img [src]="g.url!.headerImage" [alt]="g.name" class="h-full w-full object-cover" />
              </div>
            }
            <div class="p-6 md:p-8">
              <div class="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h1 class="gh-page-title">{{ g.name }}</h1>
                  @if (g.genres) {
                    <p class="mt-2 text-violet-400">{{ g.genres }}</p>
                  }
                </div>
                <div class="flex items-center gap-3">
                  @if (g.avgScore) {
                    <span
                      class="rounded-xl px-4 py-2 text-lg font-bold"
                      [style.color]="scoreColor(g.avgScore)"
                      [style.background-color]="scoreColor(g.avgScore, 0.15)"
                    >
                      {{ g.avgScore }}/10
                    </span>
                  }
                  <button
                    type="button"
                    (click)="toggleWishlist()"
                    class="gh-btn"
                    [class]="inWishlist() ? 'gh-btn-danger-soft' : 'gh-btn-primary'"
                  >
                    {{
                      inWishlist()
                        ? i18n.t('gameDetail.inWishlist')
                        : i18n.t('gameDetail.addToWishlist')
                    }}
                  </button>
                </div>
              </div>

              @if (g.aboutTheGame) {
                <p class="mt-6 text-slate-300 leading-relaxed">{{ g.aboutTheGame }}</p>
              }

              <dl class="mt-6 grid gap-4 sm:grid-cols-2">
                @if (g.developers) {
                  <div>
                    <dt class="gh-eyebrow">
                      {{ i18n.t('gameDetail.developers') }}
                    </dt>
                    <dd class="text-slate-300">{{ g.developers }}</dd>
                  </div>
                }
                @if (g.publishers) {
                  <div>
                    <dt class="gh-eyebrow">
                      {{ i18n.t('gameDetail.publisher') }}
                    </dt>
                    <dd class="text-slate-300">{{ g.publishers }}</dd>
                  </div>
                }
                @if (g.releaseDate) {
                  <div>
                    <dt class="gh-eyebrow">
                      {{ i18n.t('gameDetail.releaseDate') }}
                    </dt>
                    <dd class="text-slate-300">{{ g.releaseDate }}</dd>
                  </div>
                }
                @if (g.price != null) {
                  <div>
                    <dt class="gh-eyebrow">
                      {{ i18n.t('gameDetail.price') }}
                    </dt>
                    <dd class="text-slate-300">{{ g.price }} €</dd>
                  </div>
                }
              </dl>
            </div>
          </div>

          <div class="min-w-0 space-y-10">
            <section>
              <h2 class="gh-section-title mb-4">
                {{ i18n.t('gameDetail.writeReviewTitle') }}
              </h2>
              <form [formGroup]="reviewForm" (ngSubmit)="submitReview()" class="gh-card p-6">
                <label class="mb-4 block">
                  <span class="gh-label">{{ i18n.t('gameDetail.commentLabel') }}</span>
                  <textarea formControlName="comment" rows="3" class="gh-input"></textarea>
                </label>
                <div class="mb-5">
                  <span class="gh-label">{{ i18n.t('gameDetail.scoreLabel') }}</span>
                  <app-score-picker formControlName="userScore" />
                </div>
                <button
                  type="submit"
                  [disabled]="reviewForm.invalid || submittingReview()"
                  class="gh-btn gh-btn-primary px-6"
                >
                  {{ i18n.t('gameDetail.publishReview') }}
                </button>
              </form>
            </section>

            <section>
              @if (pinnedReview(); as pinned) {
                <!-- la recensione di una notifica puo' non essere tra le piu' votate: si mostra
                     comunque, sopra l'elenco, senza gonfiarne il conteggio -->
                <div class="mb-6">
                  <app-review-card
                    [review]="pinned"
                    [allowReplies]="true"
                    [replyCount]="replyCounts()[pinned.id] ?? 0"
                    [highlight]="true"
                    [openThread]="openThread"
                    (likeChange)="onLikeChange($event)"
                  />
                </div>
              }
              <h2 class="gh-section-title mb-4">
                {{ i18n.t('gameDetail.topReviewsTitle', { count: totalReviews() }) }}
              </h2>
              @if (reviews().length === 0) {
                <p class="text-slate-400">{{ i18n.t('gameDetail.noReviews') }}</p>
              } @else {
                <div class="space-y-4">
                  @for (review of reviews(); track review.id) {
                    <app-review-card
                      [review]="review"
                      [allowReplies]="true"
                      [replyCount]="replyCounts()[review.id] ?? 0"
                      [highlight]="review.id === focusReviewId"
                      [openThread]="review.id === focusReviewId && openThread"
                      (likeChange)="onLikeChange($event)"
                    />
                  }
                </div>
                @if (totalPages() > 1) {
                  <app-pagination
                    class="mt-6"
                    [page]="reviewPage()"
                    [totalPages]="totalPages()"
                    [disabled]="loadingReviews()"
                    (prev)="goToReviewPage(reviewPage() - 1)"
                    (next)="goToReviewPage(reviewPage() + 1)"
                  />
                }
              }
            </section>
          </div>
        </div>
      }
    </app-page-layout>
  `,
})
export class GameDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly gameService = inject(GameService);
  private readonly reviewService = inject(ReviewService);
  private readonly userService = inject(UserService);
  private readonly auth = inject(AuthService);
  private readonly fb = inject(FormBuilder);
  private readonly toast = inject(ToastService);
  readonly i18n = inject(TranslationService);

  readonly loading = signal(true);
  readonly game = signal<Game | null>(null);
  readonly reviews = signal<Review[]>([]);
  readonly reviewPage = signal(0);
  readonly totalPages = signal(0);
  readonly totalReviews = signal(0);
  readonly loadingReviews = signal(false);
  readonly inWishlist = signal(false);
  readonly submittingReview = signal(false);
  // risposte per recensione, caricate in blocco: le card mostrano "N risposte" senza aprire il thread
  readonly replyCounts = signal<Record<string, number>>({});
  // recensione indicata da una notifica che non e' tra quelle caricate (solo le piu' votate lo sono)
  readonly pinnedReview = signal<Review | null>(null);
  readonly scoreColor = scoreColor;

  readonly reviewForm = this.fb.nonNullable.group({
    comment: ['', Validators.required],
    userScore: [8, [Validators.required, Validators.min(1), Validators.max(10)]],
  });

  private gameName = '';
  // ?review=<id>&thread=1: dove porta una notifica (evidenzia la recensione, per le risposte
  // apre anche il thread)
  focusReviewId: string | null = null;
  openThread = false;

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      this.gameName = decodeURIComponent(params.get('name') ?? '');
      const query = this.route.snapshot.queryParamMap;
      this.focusReviewId = query.get('review');
      this.openThread = query.get('thread') === '1';
      this.pinnedReview.set(null);
      this.loadGame();
    });
  }

  toggleWishlist(): void {
    const username = this.auth.getUsername();
    if (!username) return;

    if (this.inWishlist()) {
      this.userService.removeFromWishlist(username, this.gameName).subscribe({
        next: () => this.inWishlist.set(false),
      });
    } else {
      this.userService.addToWishlist(username, this.gameName).subscribe({
        next: () => this.inWishlist.set(true),
      });
    }
  }

  submitReview(): void {
    const username = this.auth.getUsername();
    if (!username || this.reviewForm.invalid) return;

    this.submittingReview.set(true);
    this.reviewService
      .create({
        title: this.gameName,
        username,
        ...this.reviewForm.getRawValue(),
      })
      .subscribe({
        next: () => {
          this.submittingReview.set(false);
          this.toast.success(this.i18n.t('gameDetail.reviewPublished'));
          this.reviewForm.reset({ comment: '', userScore: 8 });
          this.loadReviews(0);
        },
        error: () => {
          this.submittingReview.set(false);
          this.toast.error(this.i18n.t('gameDetail.reviewError'));
        },
      });
  }

  onLikeChange({ reviewId, delta }: LikeChange): void {
    const bump = (r: Review) => (r.id === reviewId ? { ...r, likeCount: r.likeCount + delta } : r);
    this.reviews.update((list) => list.map(bump));
    this.pinnedReview.update((r) => (r ? bump(r) : r));
  }

  private loadGame(): void {
    this.loading.set(true);

    this.gameService.searchFilter({ name: this.gameName }, 0, 1).subscribe({
      next: (page) => {
        const game = page.content[0] ?? null;
        this.game.set(game);
        this.loading.set(false);
        // le recensioni vengono dalla collection (paginate, solo quelle vere): l'elenco embedded
        // nel gioco contiene un segnaposto vuoto per i giochi senza recensioni
        if (game) this.loadReviews(0, true);
      },
      error: () => this.loading.set(false),
    });

    const username = this.auth.getUsername();
    if (username) {
      this.userService.getWishlist(username).subscribe({
        next: (wishlist) => this.inWishlist.set(wishlist.some((g) => g.name === this.gameName)),
      });
    }
  }

  goToReviewPage(page: number): void {
    if (page < 0 || page >= this.totalPages()) return;
    this.loadReviews(page);
  }

  private loadReviews(page = this.reviewPage(), pinFocused = false): void {
    this.loadingReviews.set(true);
    this.reviewService.getGameReviews(this.gameName, page, REVIEWS_PAGE_SIZE).subscribe({
      next: (result) => {
        this.reviews.set(result.content);
        this.reviewPage.set(result.number);
        this.totalPages.set(result.totalPages);
        this.totalReviews.set(result.totalElements);
        this.loadingReviews.set(false);
        if (pinFocused) this.pinFocusedReview();
        this.loadReplyCounts();
      },
      error: () => this.loadingReviews.set(false),
    });
  }

  // la recensione di una notifica va mostrata anche se non e' tra quelle caricate col gioco
  private pinFocusedReview(): void {
    const id = this.focusReviewId;
    if (!id || this.reviews().some((r) => r.id === id)) return;

    this.reviewService.getReview(id).subscribe({
      next: (review) => {
        // solo se e' davvero una recensione di questo gioco: l'id arriva da un parametro d'URL
        if (review.title !== this.gameName) return;
        this.pinnedReview.set(review);
        this.loadReplyCounts();
      },
      error: () => this.toast.info(this.i18n.t('gameDetail.reviewGone')),
    });
  }

  private loadReplyCounts(): void {
    const pinned = this.pinnedReview();
    const ids = [...this.reviews().map((r) => r.id), ...(pinned ? [pinned.id] : [])];
    this.reviewService.getReplyCounts(ids).subscribe({
      next: (counts) => this.replyCounts.set(counts),
      // i conteggi sono un di piu': senza, le card mostrano "Rispondi" e il thread resta apribile
      error: () => this.replyCounts.set({}),
    });
  }
}
