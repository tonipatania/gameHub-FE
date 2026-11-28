import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { ReviewRepliesComponent } from './review-replies.component';
import { ReviewReply } from '../../../core/models/review.model';
import { AuthService } from '../../../core/services/auth.service';
import { ReviewService } from '../../../core/services/review.service';
import { ToastService } from '../../../core/services/toast.service';
import { TranslationService } from '../../../core/services/translation.service';
import { environment } from '../../../../environments/environment';

const reply = (id: string, username: string, extra: Partial<ReviewReply> = {}): ReviewReply => ({
  id,
  reviewId: 'r1',
  username,
  comment: `text of ${id}`,
  createdAt: new Date().toISOString(),
  deleted: false,
  likeCount: 0,
  ...extra,
});

const child = (id: string, username: string, parent: string, to: string) =>
  reply(id, username, { parentReplyId: parent, replyToUsername: to });

describe('ReviewRepliesComponent', () => {
  let httpMock: HttpTestingController;
  let i18n: TranslationService;

  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
    sessionStorage.setItem('gamehub_user', 'toni');
    TestBed.configureTestingModule({
      imports: [ReviewRepliesComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    httpMock = TestBed.inject(HttpTestingController);
    i18n = TestBed.inject(TranslationService);
  });

  afterEach(() => {
    httpMock.verify();
    sessionStorage.clear();
    localStorage.clear();
  });

  /** Monta il thread e risponde alle chiamate iniziali: risposte, conteggi dei figli, like miei. */
  function create(
    canReply = true,
    replies: ReviewReply[] = [],
    childCounts: Record<string, number> = {},
  ) {
    const fixture = TestBed.createComponent(ReviewRepliesComponent);
    fixture.componentRef.setInput('reviewId', 'r1');
    fixture.componentRef.setInput('canReply', canReply);
    fixture.detectChanges();
    // i like gia' messi si caricano una volta per utente: dal secondo thread in poi non c'e' la chiamata
    httpMock.match(`${environment.apiUrl}/review/replies/liked`).forEach((r) => r.flush([]));
    const req = httpMock.expectOne((r) => r.url === `${environment.apiUrl}/review/replies`);
    expect(req.request.params.get('reviewId')).toBe('r1');
    req.flush(replies);
    if (replies.length > 0) {
      const counts = httpMock.expectOne(
        (r) => r.url === `${environment.apiUrl}/review/replies/children/counts`,
      );
      expect(counts.request.params.getAll('ids')).toEqual(replies.map((r) => r.id));
      counts.flush(childCounts);
    }
    fixture.detectChanges();
    return fixture;
  }

  const text = (f: { nativeElement: unknown }) =>
    (f.nativeElement as HTMLElement).textContent ?? '';

  function expandChildren(
    fixture: ReturnType<typeof create>,
    parentId: string,
    children: ReviewReply[],
  ) {
    fixture.componentInstance.toggle(parentId);
    const req = httpMock.expectOne(
      (r) => r.url === `${environment.apiUrl}/review/replies/children`,
    );
    expect(req.request.params.get('replyId')).toBe(parentId);
    req.flush(children);
    fixture.detectChanges();
  }

  it('loads and renders the top-level replies in the order received', () => {
    const fixture = create(true, [reply('p1', 'anna'), reply('p2', 'bob')]);

    expect(text(fixture).indexOf('text of p1')).toBeGreaterThan(-1);
    expect(text(fixture).indexOf('text of p1')).toBeLessThan(text(fixture).indexOf('text of p2'));
  });

  it('says so when nobody has replied yet', () => {
    expect(text(create())).toContain(i18n.t('replies.empty'));
  });

  it('shows the review-level box only when replying is allowed', () => {
    expect((create(true).nativeElement as HTMLElement).querySelector('textarea')).toBeTruthy();
    expect((create(false).nativeElement as HTMLElement).querySelector('textarea')).toBeNull();
  });

  it('keeps the children collapsed, showing how many there are', () => {
    const fixture = create(true, [reply('p1', 'anna')], { p1: 2 });

    expect(text(fixture)).toContain(i18n.t('replies.showMany', { count: 2 }));
    expect(fixture.componentInstance.total()).toBe(3);
  });

  it('expanding loads the children once, nested and in order; collapsing needs no request', () => {
    const fixture = create(true, [reply('p1', 'anna')], { p1: 2 });

    expandChildren(fixture, 'p1', [
      child('c1', 'bob', 'p1', 'anna'),
      child('c2', 'cleo', 'p1', 'bob'),
    ]);
    expect(text(fixture).indexOf('text of c1')).toBeLessThan(text(fixture).indexOf('text of c2'));
    expect(text(fixture)).toContain('@anna');

    fixture.componentInstance.toggle('p1');
    expect(fixture.componentInstance.expanded().has('p1')).toBe(false);
    fixture.componentInstance.toggle('p1');
    expect(fixture.componentInstance.expanded().has('p1')).toBe(true);
    httpMock.expectNone((r) => r.url === `${environment.apiUrl}/review/replies/children`);
  });

  it('posts a trimmed top-level reply, appends it and reports the new total', () => {
    const fixture = create(true, [reply('p1', 'anna')], { p1: 2 });
    const emitted: number[] = [];
    fixture.componentInstance.countChange.subscribe((n) => emitted.push(n));

    fixture.componentInstance.control.setValue('  Agreed!  ');
    fixture.componentInstance.submit();

    const req = httpMock.expectOne(`${environment.apiUrl}/review/reply`);
    expect(req.request.body).toEqual({ reviewId: 'r1', comment: 'Agreed!' });
    req.flush(reply('p9', 'toni', { comment: 'Agreed!' }));

    expect(fixture.componentInstance.replies().map((r) => r.id)).toEqual(['p1', 'p9']);
    expect(fixture.componentInstance.control.value).toBe('');
    expect(fixture.componentInstance.submitting()).toBe(false);
    // 2 di primo livello + 2 figli: il totale conta tutti i livelli
    expect(emitted).toEqual([4]);
  });

  it('replying to a top-level reply nests the new reply under it', () => {
    const fixture = create(true, [reply('p1', 'anna')], { p1: 1 });
    const emitted: number[] = [];
    fixture.componentInstance.countChange.subscribe((n) => emitted.push(n));

    fixture.componentInstance.requestReply(fixture.componentInstance.replies()[0]);
    // c'e' gia' un figlio: va caricato per mostrare la risposta nel suo contesto
    httpMock
      .expectOne((r) => r.url === `${environment.apiUrl}/review/replies/children`)
      .flush([child('c1', 'bob', 'p1', 'anna')]);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelectorAll('textarea').length).toBe(2);

    fixture.componentInstance.nestedControl.setValue('  Sure  ');
    fixture.componentInstance.submitNested();
    const req = httpMock.expectOne(`${environment.apiUrl}/review/reply`);
    expect(req.request.body).toEqual({ reviewId: 'r1', comment: 'Sure', replyToId: 'p1' });
    req.flush(child('c2', 'toni', 'p1', 'anna'));

    expect(fixture.componentInstance.children()['p1'].map((r) => r.id)).toEqual(['c1', 'c2']);
    expect(fixture.componentInstance.childCounts()['p1']).toBe(2);
    expect(fixture.componentInstance.replyTarget()).toBeNull();
    expect(emitted).toEqual([3]);
  });

  it('replying to a nested reply sends that reply as the target and stays under the same parent', () => {
    const fixture = create(true, [reply('p1', 'anna')], { p1: 1 });
    expandChildren(fixture, 'p1', [child('c1', 'bob', 'p1', 'anna')]);

    fixture.componentInstance.requestReply(fixture.componentInstance.children()['p1'][0]);
    fixture.componentInstance.nestedControl.setValue('Me too');
    fixture.componentInstance.submitNested();
    const req = httpMock.expectOne(`${environment.apiUrl}/review/reply`);
    expect(req.request.body).toEqual({ reviewId: 'r1', comment: 'Me too', replyToId: 'c1' });
    req.flush(child('c2', 'toni', 'p1', 'bob'));

    expect(fixture.componentInstance.children()['p1'].map((r) => r.id)).toEqual(['c1', 'c2']);
    expect(fixture.componentInstance.replies().map((r) => r.id)).toEqual(['p1']);
  });

  it('the first reply under a reply with no children creates and shows the thread', () => {
    const fixture = create(true, [reply('p1', 'anna')]);

    fixture.componentInstance.requestReply(fixture.componentInstance.replies()[0]);
    httpMock.expectNone((r) => r.url === `${environment.apiUrl}/review/replies/children`);
    fixture.componentInstance.nestedControl.setValue('First!');
    fixture.componentInstance.submitNested();
    httpMock
      .expectOne(`${environment.apiUrl}/review/reply`)
      .flush(child('c1', 'toni', 'p1', 'anna'));

    expect(fixture.componentInstance.children()['p1'].map((r) => r.id)).toEqual(['c1']);
    expect(fixture.componentInstance.expanded().has('p1')).toBe(true);
    expect(fixture.componentInstance.total()).toBe(2);
  });

  it('the review author has no review-level box but can still answer the replies', () => {
    const fixture = create(false, [reply('p1', 'anna')]);

    expect((fixture.nativeElement as HTMLElement).querySelector('textarea')).toBeNull();
    const labels = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('button'),
    ).map((b) => b.textContent ?? '');
    expect(labels.some((l) => l.includes(i18n.t('replies.reply')))).toBe(true);
  });

  it('a like, edit or delete coming from a row replaces that reply, at either level', () => {
    const fixture = create(true, [reply('p1', 'anna')], { p1: 1 });
    expandChildren(fixture, 'p1', [child('c1', 'bob', 'p1', 'anna')]);

    fixture.componentInstance.onUpdated({ ...reply('p1', 'anna'), likeCount: 5 });
    fixture.componentInstance.onUpdated({ ...child('c1', 'bob', 'p1', 'anna'), deleted: true });

    expect(fixture.componentInstance.replies()[0].likeCount).toBe(5);
    expect(fixture.componentInstance.children()['p1'][0].deleted).toBe(true);
    // la riga resta: il totale non cambia
    expect(fixture.componentInstance.total()).toBe(2);
  });

  it('loads the replies the user already liked so the hearts stay filled', () => {
    const fixture = TestBed.createComponent(ReviewRepliesComponent);
    fixture.componentRef.setInput('reviewId', 'r1');
    fixture.detectChanges();

    httpMock.expectOne(`${environment.apiUrl}/review/replies/liked`).flush(['p1']);
    httpMock.expectOne((r) => r.url === `${environment.apiUrl}/review/replies`).flush([]);
    expect(TestBed.inject(ReviewService).hasLikedReply('p1')).toBe(true);
  });

  it('does not ask for the liked replies when logged out', () => {
    TestBed.inject(AuthService).currentUser.set(null);
    const fixture = TestBed.createComponent(ReviewRepliesComponent);
    fixture.componentRef.setInput('reviewId', 'r1');
    fixture.detectChanges();

    httpMock.expectNone(`${environment.apiUrl}/review/replies/liked`);
    httpMock.expectOne((r) => r.url === `${environment.apiUrl}/review/replies`).flush([]);
  });

  it('submitting the form posts the reply without a native form submit (no page reload)', () => {
    const fixture = create();
    fixture.componentInstance.control.setValue('Agreed!');
    fixture.detectChanges();

    const form = (fixture.nativeElement as HTMLElement).querySelector('form')!;
    const event = new Event('submit', { cancelable: true });
    form.dispatchEvent(event);

    expect(event.defaultPrevented).toBe(true);
    httpMock.expectOne(`${environment.apiUrl}/review/reply`).flush(reply('p9', 'toni'));
  });

  it('does not post an empty, whitespace-only or too long reply', () => {
    const fixture = create(true, [reply('p1', 'anna')]);

    fixture.componentInstance.control.setValue('   ');
    fixture.componentInstance.submit();
    fixture.componentInstance.control.setValue('x'.repeat(501));
    fixture.componentInstance.submit();
    fixture.componentInstance.requestReply(fixture.componentInstance.replies()[0]);
    fixture.componentInstance.nestedControl.setValue('  ');
    fixture.componentInstance.submitNested();

    httpMock.expectNone(`${environment.apiUrl}/review/reply`);
  });

  it('shows an error toast and keeps the text when posting fails', () => {
    const fixture = create();
    const toastError = vi.spyOn(TestBed.inject(ToastService), 'error');

    fixture.componentInstance.control.setValue('Agreed!');
    fixture.componentInstance.submit();
    httpMock
      .expectOne(`${environment.apiUrl}/review/reply`)
      .flush('nope', { status: 409, statusText: 'Conflict' });

    expect(toastError).toHaveBeenCalled();
    expect(fixture.componentInstance.control.value).toBe('Agreed!');
    expect(fixture.componentInstance.submitting()).toBe(false);
  });
});
