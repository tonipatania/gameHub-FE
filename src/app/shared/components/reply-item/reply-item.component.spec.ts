import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { ReplyItemComponent } from './reply-item.component';
import { DELETED_USERNAME, ReviewReply } from '../../../core/models/review.model';
import { AuthService } from '../../../core/services/auth.service';
import { ReviewService } from '../../../core/services/review.service';
import { ToastService } from '../../../core/services/toast.service';
import { TranslationService } from '../../../core/services/translation.service';
import { environment } from '../../../../environments/environment';

const reply = (overrides: Partial<ReviewReply> = {}): ReviewReply => ({
  id: 'p1',
  reviewId: 'r1',
  username: 'anna',
  comment: 'Hello there',
  createdAt: new Date().toISOString(),
  deleted: false,
  likeCount: 0,
  ...overrides,
});

describe('ReplyItemComponent', () => {
  let httpMock: HttpTestingController;
  let i18n: TranslationService;

  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
    sessionStorage.setItem('gamehub_user', 'toni');
    TestBed.configureTestingModule({
      imports: [ReplyItemComponent],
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

  function create(r: ReviewReply, inputs: { canReply?: boolean; nested?: boolean } = {}) {
    const fixture = TestBed.createComponent(ReplyItemComponent);
    fixture.componentRef.setInput('reply', r);
    fixture.componentRef.setInput('canReply', inputs.canReply ?? true);
    fixture.componentRef.setInput('nested', inputs.nested ?? false);
    fixture.detectChanges();
    return fixture;
  }

  const text = (f: { nativeElement: unknown }) =>
    (f.nativeElement as HTMLElement).textContent ?? '';
  const button = (f: { nativeElement: unknown }, label: string) =>
    Array.from((f.nativeElement as HTMLElement).querySelectorAll('button')).find((b) =>
      (b.textContent ?? '').includes(label),
    );

  it('shows the text, the author and the like count', () => {
    const fixture = create(reply({ likeCount: 3 }));

    expect(text(fixture)).toContain('Hello there');
    expect(text(fixture)).toContain('anna');
    expect(text(fixture)).toContain('3');
  });

  it('marks an edited reply', () => {
    const fixture = create(reply({ editedAt: new Date().toISOString() }));
    expect(text(fixture)).toContain(i18n.t('replies.edited'));

    const plain = create(reply());
    expect(text(plain)).not.toContain(i18n.t('replies.edited'));
  });

  it('shows the mention only on nested replies', () => {
    const nested = create(reply({ parentReplyId: 'p0', replyToUsername: 'bob' }), {
      nested: true,
    });
    expect(text(nested)).toContain('@bob');

    const top = create(reply({ replyToUsername: 'bob' }));
    expect(text(top)).not.toContain('@bob');
  });

  it('renders a deleted reply as a placeholder with no text and no actions', () => {
    const fixture = create(reply({ deleted: true, comment: DELETED_USERNAME, username: 'toni' }));

    expect(text(fixture)).toContain(i18n.t('replies.deletedText'));
    expect(text(fixture)).not.toContain('Hello there');
    expect((fixture.nativeElement as HTMLElement).querySelectorAll('button').length).toBe(0);
  });

  it('shows a deleted account as such, without a profile link', () => {
    const fixture = create(
      reply({ username: DELETED_USERNAME, deleted: true, comment: DELETED_USERNAME }),
    );

    expect(text(fixture)).toContain(i18n.t('replies.deletedUser'));
    expect((fixture.nativeElement as HTMLElement).querySelector('a')).toBeNull();
  });

  it('likes: sends the like, shows the new count and emits the updated reply', () => {
    const fixture = create(reply());
    const emitted: ReviewReply[] = [];
    fixture.componentInstance.updated.subscribe((r) => emitted.push(r));

    fixture.componentInstance.toggleLike();
    const req = httpMock.expectOne(`${environment.apiUrl}/review/reply/p1/like`);
    expect(req.request.method).toBe('POST');
    req.flush(reply({ likeCount: 1 }));

    expect(emitted.map((r) => r.likeCount)).toEqual([1]);
    expect(TestBed.inject(ReviewService).hasLikedReply('p1')).toBe(true);
    expect(fixture.componentInstance.liking()).toBe(false);
  });

  it('unlikes a reply that is already liked', () => {
    const service = TestBed.inject(ReviewService);
    service.likeReply('p1').subscribe();
    httpMock.expectOne(`${environment.apiUrl}/review/reply/p1/like`).flush(reply({ likeCount: 1 }));
    const fixture = create(reply({ likeCount: 1 }));

    fixture.componentInstance.toggleLike();
    const req = httpMock.expectOne(`${environment.apiUrl}/review/reply/p1/like`);
    expect(req.request.method).toBe('DELETE');
    req.flush(reply({ likeCount: 0 }));

    expect(service.hasLikedReply('p1')).toBe(false);
  });

  it('cannot like your own reply, nor when logged out', () => {
    const own = create(reply({ username: 'toni' }));
    own.componentInstance.toggleLike();
    expect(own.componentInstance.canLike()).toBe(false);

    TestBed.inject(AuthService).currentUser.set(null);
    const anon = create(reply());
    anon.componentInstance.toggleLike();

    httpMock.expectNone(`${environment.apiUrl}/review/reply/p1/like`);
  });

  it('shows an error toast when the like is refused', () => {
    const fixture = create(reply());
    const toastError = vi.spyOn(TestBed.inject(ToastService), 'error');

    fixture.componentInstance.toggleLike();
    httpMock
      .expectOne(`${environment.apiUrl}/review/reply/p1/like`)
      .flush('deleted', { status: 409, statusText: 'Conflict' });

    expect(toastError).toHaveBeenCalled();
    expect(fixture.componentInstance.liking()).toBe(false);
  });

  it('asks the parent to open the reply box and hides the button when replying is not allowed', () => {
    const fixture = create(reply());
    const requested: ReviewReply[] = [];
    fixture.componentInstance.replyRequested.subscribe((r) => requested.push(r));

    button(fixture, i18n.t('replies.reply'))!.click();
    expect(requested.map((r) => r.id)).toEqual(['p1']);

    const denied = create(reply(), { canReply: false });
    expect(button(denied, i18n.t('replies.reply'))).toBeUndefined();
  });

  it('offers edit and delete only on your own live reply, and edit only inside the window', () => {
    const fresh = create(reply({ username: 'toni' }));
    expect(button(fresh, i18n.t('replies.edit'))).toBeTruthy();
    expect(button(fresh, i18n.t('replies.delete'))).toBeTruthy();

    const old = create(
      reply({ username: 'toni', createdAt: new Date(Date.now() - 16 * 60 * 1000).toISOString() }),
    );
    expect(button(old, i18n.t('replies.edit'))).toBeUndefined();
    expect(button(old, i18n.t('replies.delete'))).toBeTruthy();

    const someoneElse = create(reply());
    expect(button(someoneElse, i18n.t('replies.edit'))).toBeUndefined();
    expect(button(someoneElse, i18n.t('replies.delete'))).toBeUndefined();
  });

  it('edits in place: PUTs the trimmed text and emits the updated reply', () => {
    const fixture = create(reply({ username: 'toni' }));
    const emitted: ReviewReply[] = [];
    fixture.componentInstance.updated.subscribe((r) => emitted.push(r));

    fixture.componentInstance.startEdit();
    expect(fixture.componentInstance.editControl.value).toBe('Hello there');
    fixture.componentInstance.editControl.setValue('  Better  ');
    fixture.componentInstance.saveEdit();

    const req = httpMock.expectOne(`${environment.apiUrl}/review/reply/p1`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ comment: 'Better' });
    req.flush(reply({ username: 'toni', comment: 'Better', editedAt: new Date().toISOString() }));

    expect(emitted[0].comment).toBe('Better');
    expect(fixture.componentInstance.editing()).toBe(false);
  });

  it('does not send an empty edit, and cancelling leaves the text alone', () => {
    const fixture = create(reply({ username: 'toni' }));

    fixture.componentInstance.startEdit();
    fixture.componentInstance.editControl.setValue('   ');
    fixture.componentInstance.saveEdit();
    httpMock.expectNone(`${environment.apiUrl}/review/reply/p1`);

    fixture.componentInstance.cancelEdit();
    expect(fixture.componentInstance.editing()).toBe(false);
  });

  it('explains that the edit window expired when the server refuses with 403', () => {
    const fixture = create(reply({ username: 'toni' }));
    const toastError = vi.spyOn(TestBed.inject(ToastService), 'error');

    fixture.componentInstance.startEdit();
    fixture.componentInstance.editControl.setValue('Too late');
    fixture.componentInstance.saveEdit();
    httpMock
      .expectOne(`${environment.apiUrl}/review/reply/p1`)
      .flush('expired', { status: 403, statusText: 'Forbidden' });

    expect(toastError).toHaveBeenCalledWith(i18n.t('replies.editExpired'));
    expect(fixture.componentInstance.editing()).toBe(true);
  });

  it('deleting emits the reply as a deleted placeholder (the row is kept)', () => {
    const fixture = create(reply({ username: 'toni' }));
    const emitted: ReviewReply[] = [];
    fixture.componentInstance.updated.subscribe((r) => emitted.push(r));

    fixture.componentInstance.remove();
    const req = httpMock.expectOne(`${environment.apiUrl}/review/reply/p1`);
    expect(req.request.method).toBe('DELETE');
    req.flush('reply deleted');

    expect(emitted[0].deleted).toBe(true);
    expect(emitted[0].id).toBe('p1');
  });
});
