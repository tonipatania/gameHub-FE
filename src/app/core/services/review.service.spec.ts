import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ReviewService } from './review.service';
import { environment } from '../../../environments/environment';

describe('ReviewService', () => {
  let service: ReviewService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ReviewService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('create posts the review and expects a text response', () => {
    const review = { title: 'Portal 2', username: 'toni', comment: 'great', userScore: 9 };
    service.create(review).subscribe();

    const req = httpMock.expectOne(`${environment.apiUrl}/review/gameSelected/create`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(review);
    req.flush('created');
  });

  it('getReview fetches a single review by id', () => {
    service.getReview('r 1').subscribe((review) => expect(review.id).toBe('r 1'));

    const req = httpMock.expectOne(`${environment.apiUrl}/review/r%201`);
    expect(req.request.method).toBe('GET');
    req.flush({ id: 'r 1' });
  });

  it('hasLiked is false before any liked reviews are loaded', () => {
    expect(service.hasLiked('r1')).toBe(false);
  });

  it('loadLikedReviews populates the liked set and is a no-op the second time for the same user', () => {
    service.loadLikedReviews('toni');
    httpMock
      .expectOne((r) => r.url === `${environment.apiUrl}/user/reviewSelected/likedReviews`)
      .flush(['r1', 'r2']);

    expect(service.hasLiked('r1')).toBe(true);
    expect(service.hasLiked('r3')).toBe(false);

    // second call for the same user must not trigger another request
    service.loadLikedReviews('toni');
    httpMock.expectNone((r) => r.url === `${environment.apiUrl}/user/reviewSelected/likedReviews`);
  });

  it('loadLikedReviews retries on a later call after a failed request', () => {
    service.loadLikedReviews('toni');
    httpMock
      .expectOne((r) => r.url === `${environment.apiUrl}/user/reviewSelected/likedReviews`)
      .flush('error', { status: 500, statusText: 'Server Error' });

    service.loadLikedReviews('toni');
    httpMock
      .expectOne((r) => r.url === `${environment.apiUrl}/user/reviewSelected/likedReviews`)
      .flush(['r1']);

    expect(service.hasLiked('r1')).toBe(true);
  });

  it('likeReview resolves true and marks the review as liked when the backend confirms', () => {
    let result: boolean | undefined;
    service.likeReview('toni', 'r1').subscribe((r) => (result = r));

    const req = httpMock.expectOne(
      (r) => r.url === `${environment.apiUrl}/user/reviewSelected/addLikeReview`,
    );
    expect(req.request.params.get('username')).toBe('toni');
    expect(req.request.params.get('id')).toBe('r1');
    req.flush('added like');

    expect(result).toBe(true);
    expect(service.hasLiked('r1')).toBe(true);
  });

  it('likeReview resolves false and does not mark liked when the backend reports a no-op', () => {
    let result: boolean | undefined;
    service.likeReview('toni', 'r1').subscribe((r) => (result = r));

    httpMock
      .expectOne((r) => r.url === `${environment.apiUrl}/user/reviewSelected/addLikeReview`)
      .flush('already liked');

    expect(result).toBe(false);
    expect(service.hasLiked('r1')).toBe(false);
  });

  it('unlikeReview resolves true and clears the liked flag when the backend confirms', () => {
    // seed liked state first
    service.likeReview('toni', 'r1').subscribe();
    httpMock
      .expectOne((r) => r.url === `${environment.apiUrl}/user/reviewSelected/addLikeReview`)
      .flush('added like');
    expect(service.hasLiked('r1')).toBe(true);

    let result: boolean | undefined;
    service.unlikeReview('toni', 'r1').subscribe((r) => (result = r));
    httpMock
      .expectOne((r) => r.url === `${environment.apiUrl}/user/reviewSelected/removeLikeReview`)
      .flush('removed like');

    expect(result).toBe(true);
    expect(service.hasLiked('r1')).toBe(false);
  });

  it('unlikeReview resolves false and keeps the liked flag when the backend reports a no-op', () => {
    // seed liked state first
    service.likeReview('toni', 'r1').subscribe();
    httpMock
      .expectOne((r) => r.url === `${environment.apiUrl}/user/reviewSelected/addLikeReview`)
      .flush('added like');
    expect(service.hasLiked('r1')).toBe(true);

    let result: boolean | undefined;
    service.unlikeReview('toni', 'r1').subscribe((r) => (result = r));
    httpMock
      .expectOne((r) => r.url === `${environment.apiUrl}/user/reviewSelected/removeLikeReview`)
      .flush('not liked');

    expect(result).toBe(false);
    expect(service.hasLiked('r1')).toBe(true);
  });

  it('createReply posts reviewId and comment without any username', () => {
    let result: unknown;
    service.createReply('r1', 'Concordo').subscribe((r) => (result = r));

    const req = httpMock.expectOne(`${environment.apiUrl}/review/reply`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ reviewId: 'r1', comment: 'Concordo' });
    req.flush({ id: 'p1', reviewId: 'r1', username: 'toni', comment: 'Concordo', createdAt: 'x' });

    expect(result).toMatchObject({ id: 'p1', username: 'toni' });
  });

  it('getReplies requests the thread of one review', () => {
    service.getReplies('r1').subscribe();

    const req = httpMock.expectOne((r) => r.url === `${environment.apiUrl}/review/replies`);
    expect(req.request.params.get('reviewId')).toBe('r1');
    req.flush([]);
  });

  it('getReplyCounts batches every id in one call and skips the call for an empty list', () => {
    let empty: unknown;
    service.getReplyCounts([]).subscribe((r) => (empty = r));
    httpMock.expectNone(() => true);
    expect(empty).toEqual({});

    let counts: unknown;
    service.getReplyCounts(['r1', 'r2']).subscribe((r) => (counts = r));
    const req = httpMock.expectOne((r) => r.url === `${environment.apiUrl}/review/replies/counts`);
    expect(req.request.params.getAll('ids')).toEqual(['r1', 'r2']);
    req.flush({ r1: 3 });
    expect(counts).toEqual({ r1: 3 });
  });

  it('deleteReply sends a DELETE for the reply id', () => {
    service.deleteReply('p1').subscribe();

    const req = httpMock.expectOne(`${environment.apiUrl}/review/reply/p1`);
    expect(req.request.method).toBe('DELETE');
    req.flush('reply deleted');
  });

  it('createReply with replyToId nests the reply under another reply', () => {
    service.createReply('r1', 'Agreed', 'p1').subscribe();

    const req = httpMock.expectOne(`${environment.apiUrl}/review/reply`);
    expect(req.request.body).toEqual({ reviewId: 'r1', comment: 'Agreed', replyToId: 'p1' });
    req.flush({});
  });

  it('getChildReplies asks for the replies under one reply', () => {
    service.getChildReplies('p1').subscribe();

    const req = httpMock.expectOne(
      (r) => r.url === `${environment.apiUrl}/review/replies/children`,
    );
    expect(req.request.params.get('replyId')).toBe('p1');
    req.flush([]);
  });

  it('getChildReplyCounts batches the ids and skips the call for an empty list', () => {
    let empty: Record<string, number> | undefined;
    service.getChildReplyCounts([]).subscribe((c) => (empty = c));
    httpMock.expectNone((r) => r.url.includes('/replies/children/counts'));
    expect(empty).toEqual({});

    service.getChildReplyCounts(['p1', 'p2']).subscribe();
    const req = httpMock.expectOne(
      (r) => r.url === `${environment.apiUrl}/review/replies/children/counts`,
    );
    expect(req.request.params.getAll('ids')).toEqual(['p1', 'p2']);
    req.flush({ p1: 2 });
  });

  it('editReply sends the new text with a PUT and returns the updated reply', () => {
    let result: unknown;
    service.editReply('p1', 'Fixed').subscribe((r) => (result = r));

    const req = httpMock.expectOne(`${environment.apiUrl}/review/reply/p1`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ comment: 'Fixed' });
    req.flush({ id: 'p1', comment: 'Fixed' });
    expect(result).toEqual({ id: 'p1', comment: 'Fixed' });
  });

  it('likeReply POSTs the like, returns the updated reply and marks it as liked', () => {
    expect(service.hasLikedReply('p1')).toBe(false);
    let likeCount = 0;
    service.likeReply('p1').subscribe((r) => (likeCount = r.likeCount));

    const req = httpMock.expectOne(`${environment.apiUrl}/review/reply/p1/like`);
    expect(req.request.method).toBe('POST');
    req.flush({ id: 'p1', likeCount: 1 });

    expect(likeCount).toBe(1);
    expect(service.hasLikedReply('p1')).toBe(true);
  });

  it('unlikeReply DELETEs the like and clears the liked flag', () => {
    service.likeReply('p1').subscribe();
    httpMock.expectOne(`${environment.apiUrl}/review/reply/p1/like`).flush({ likeCount: 1 });

    service.unlikeReply('p1').subscribe();
    const req = httpMock.expectOne(`${environment.apiUrl}/review/reply/p1/like`);
    expect(req.request.method).toBe('DELETE');
    req.flush({ id: 'p1', likeCount: 0 });

    expect(service.hasLikedReply('p1')).toBe(false);
  });

  it('a refused like (own reply, deleted reply) leaves the liked flag untouched', () => {
    service.likeReply('p1').subscribe({ error: () => undefined });

    httpMock
      .expectOne(`${environment.apiUrl}/review/reply/p1/like`)
      .flush('nope', { status: 403, statusText: 'Forbidden' });

    expect(service.hasLikedReply('p1')).toBe(false);
  });

  it('loadLikedReplies fills the set once per user and retries after a failure', () => {
    service.loadLikedReplies('toni');
    httpMock
      .expectOne(`${environment.apiUrl}/review/replies/liked`)
      .flush('boom', { status: 500, statusText: 'Server Error' });

    service.loadLikedReplies('toni');
    httpMock.expectOne(`${environment.apiUrl}/review/replies/liked`).flush(['p1', 'p2']);
    expect(service.hasLikedReply('p2')).toBe(true);

    service.loadLikedReplies('toni');
    httpMock.expectNone(`${environment.apiUrl}/review/replies/liked`);
  });
});
