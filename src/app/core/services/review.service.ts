import { Injectable, inject, signal } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map, of, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Page } from '../models/game.model';
import { Review, ReviewCreate, ReviewReply } from '../models/review.model';

@Injectable({ providedIn: 'root' })
export class ReviewService {
  private readonly http = inject(HttpClient);
  private readonly likedReviewIds = signal<ReadonlySet<string>>(new Set());
  private likedLoadedFor: string | null = null;
  private readonly likedReplyIds = signal<ReadonlySet<string>>(new Set());
  private likedRepliesLoadedFor: string | null = null;

  create(review: ReviewCreate): Observable<string> {
    return this.http.post(`${environment.apiUrl}/review/gameSelected/create`, review, {
      responseType: 'text',
    });
  }

  /** Recensioni vere di un gioco (le piu' votate prima), paginate. */
  getGameReviews(title: string, page = 0, size = 10): Observable<Page<Review>> {
    const params = new HttpParams()
      .set('title', title)
      .set('page', page.toString())
      .set('size', size.toString());
    return this.http.get<Page<Review>>(`${environment.apiUrl}/review/game`, { params });
  }

  /** Una singola recensione: la pagina del gioco ne carica solo le piu' votate. */
  getReview(id: string): Observable<Review> {
    return this.http.get<Review>(`${environment.apiUrl}/review/${encodeURIComponent(id)}`);
  }

  // l'autore della risposta e' quello del token: qui non si manda nessuno username.
  // `replyToId` (una risposta di qualsiasi livello) la mette in thread sotto quella risposta.
  createReply(reviewId: string, comment: string, replyToId?: string): Observable<ReviewReply> {
    return this.http.post<ReviewReply>(`${environment.apiUrl}/review/reply`, {
      reviewId,
      comment,
      ...(replyToId ? { replyToId } : {}),
    });
  }

  /** Risposte di primo livello di una recensione, dalla piu' vecchia. */
  getReplies(reviewId: string): Observable<ReviewReply[]> {
    return this.http.get<ReviewReply[]>(`${environment.apiUrl}/review/replies`, {
      params: new HttpParams().set('reviewId', reviewId),
    });
  }

  /** Numero di risposte per recensione, in una sola chiamata; gli id senza risposte mancano. */
  getReplyCounts(reviewIds: string[]): Observable<Record<string, number>> {
    if (reviewIds.length === 0) return of({});
    let params = new HttpParams();
    for (const id of reviewIds) params = params.append('ids', id);
    return this.http.get<Record<string, number>>(`${environment.apiUrl}/review/replies/counts`, {
      params,
    });
  }

  /** Risposte di secondo livello sotto una risposta di primo livello, dalla piu' vecchia. */
  getChildReplies(replyId: string): Observable<ReviewReply[]> {
    return this.http.get<ReviewReply[]>(`${environment.apiUrl}/review/replies/children`, {
      params: new HttpParams().set('replyId', replyId),
    });
  }

  /** Numero di risposte di secondo livello per ogni risposta; gli id senza figli mancano. */
  getChildReplyCounts(replyIds: string[]): Observable<Record<string, number>> {
    if (replyIds.length === 0) return of({});
    let params = new HttpParams();
    for (const id of replyIds) params = params.append('ids', id);
    return this.http.get<Record<string, number>>(
      `${environment.apiUrl}/review/replies/children/counts`,
      { params },
    );
  }

  /** Solo l'autore, entro 15 minuti e mai su una risposta cancellata (il server decide). */
  editReply(replyId: string, comment: string): Observable<ReviewReply> {
    return this.http.put<ReviewReply>(
      `${environment.apiUrl}/review/reply/${encodeURIComponent(replyId)}`,
      { comment },
    );
  }

  /** Cancellazione logica: la risposta resta come segnaposto e le risposte sotto restano. */
  deleteReply(replyId: string): Observable<string> {
    return this.http.delete(`${environment.apiUrl}/review/reply/${encodeURIComponent(replyId)}`, {
      responseType: 'text',
    });
  }

  hasLikedReply(replyId: string): boolean {
    return this.likedReplyIds().has(replyId);
  }

  // come loadLikedReviews: una volta per utente, cosi i cuori restano pieni dopo un reload
  loadLikedReplies(username: string): void {
    if (this.likedRepliesLoadedFor === username) return;

    this.likedRepliesLoadedFor = username;
    this.likedReplyIds.set(new Set());
    this.http.get<string[]>(`${environment.apiUrl}/review/replies/liked`).subscribe({
      next: (ids) => this.likedReplyIds.set(new Set(ids)),
      error: () => (this.likedRepliesLoadedFor = null),
    });
  }

  /** La risposta aggiornata (likeCount nuovo); un like gia' presente non si conta due volte. */
  likeReply(replyId: string): Observable<ReviewReply> {
    return this.http
      .post<ReviewReply>(
        `${environment.apiUrl}/review/reply/${encodeURIComponent(replyId)}/like`,
        null,
      )
      .pipe(tap(() => this.markReplyLiked(replyId, true)));
  }

  unlikeReply(replyId: string): Observable<ReviewReply> {
    return this.http
      .delete<ReviewReply>(`${environment.apiUrl}/review/reply/${encodeURIComponent(replyId)}/like`)
      .pipe(tap(() => this.markReplyLiked(replyId, false)));
  }

  hasLiked(reviewId: string): boolean {
    return this.likedReviewIds().has(reviewId);
  }

  // Fetches the reviews the user already liked, once per user, so the hearts
  // stay filled after a reload instead of letting them like the same review twice.
  loadLikedReviews(username: string): void {
    if (this.likedLoadedFor === username) return;

    this.likedLoadedFor = username;
    this.likedReviewIds.set(new Set());
    this.http
      .get<string[]>(`${environment.apiUrl}/user/reviewSelected/likedReviews`, {
        params: new HttpParams().set('username', username),
      })
      .subscribe({
        next: (ids) => this.likedReviewIds.set(new Set(ids)),
        error: () => (this.likedLoadedFor = null),
      });
  }

  // Resolves to true only when the backend actually registered a new like:
  // the LIKE relationship is merged, so repeated calls never bump likeCount.
  likeReview(username: string, reviewId: string): Observable<boolean> {
    return this.http
      .post(`${environment.apiUrl}/user/reviewSelected/addLikeReview`, null, {
        params: this.likeParams(username, reviewId),
        responseType: 'text',
      })
      .pipe(
        map((result) => result.trim() === 'added like'),
        tap((applied) => {
          if (applied) this.markLiked(reviewId, true);
        }),
      );
  }

  // Resolves to true only when a like was actually removed.
  unlikeReview(username: string, reviewId: string): Observable<boolean> {
    return this.http
      .post(`${environment.apiUrl}/user/reviewSelected/removeLikeReview`, null, {
        params: this.likeParams(username, reviewId),
        responseType: 'text',
      })
      .pipe(
        map((result) => result.trim() === 'removed like'),
        tap((applied) => {
          if (applied) this.markLiked(reviewId, false);
        }),
      );
  }

  private likeParams(username: string, reviewId: string): HttpParams {
    return new HttpParams().set('username', username).set('id', reviewId);
  }

  private markReplyLiked(replyId: string, liked: boolean): void {
    this.likedReplyIds.update((ids) => {
      const updated = new Set(ids);
      if (liked) {
        updated.add(replyId);
      } else {
        updated.delete(replyId);
      }
      return updated;
    });
  }

  private markLiked(reviewId: string, liked: boolean): void {
    this.likedReviewIds.update((ids) => {
      const updated = new Set(ids);
      if (liked) {
        updated.add(reviewId);
      } else {
        updated.delete(reviewId);
      }
      return updated;
    });
  }
}
