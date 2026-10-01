import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { BackendWarmupService, IDLE_REWARM_MS, SLOW_RESPONSE_MS } from './backend-warmup.service';
import { environment } from '../../../environments/environment';

describe('BackendWarmupService', () => {
  let service: BackendWarmupService;
  let httpMock: HttpTestingController;
  const healthUrl = `${environment.apiUrl}/actuator/health`;

  beforeEach(() => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(BackendWarmupService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    vi.useRealTimers();
  });

  function setVisibility(state: 'visible' | 'hidden') {
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue(state);
    document.dispatchEvent(new Event('visibilitychange'));
  }

  it('pings the health endpoint on start', () => {
    service.start();
    const req = httpMock.expectOne(healthUrl);
    expect(req.request.method).toBe('GET');
    req.flush('{"status":"UP"}');
    expect(service.waking()).toBe(false);
  });

  it('flags the backend as waking up when it is slow, and clears the flag when it answers', () => {
    service.start();
    const req = httpMock.expectOne(healthUrl);
    expect(service.waking()).toBe(false);

    vi.advanceTimersByTime(SLOW_RESPONSE_MS);
    expect(service.waking()).toBe(true);

    req.flush('{"status":"UP"}');
    expect(service.waking()).toBe(false);
  });

  it('does not flag a fast answer as waking up', () => {
    service.start();
    httpMock.expectOne(healthUrl).flush('ok');

    vi.advanceTimersByTime(SLOW_RESPONSE_MS * 2);

    expect(service.waking()).toBe(false);
  });

  it('treats an HTTP error (e.g. 503 with a database down) as "awake"', () => {
    service.start();
    vi.advanceTimersByTime(SLOW_RESPONSE_MS);

    httpMock.expectOne(healthUrl).flush('down', { status: 503, statusText: 'Unavailable' });

    expect(service.waking()).toBe(false);
  });

  it('re-wakes the backend when the tab becomes visible after a long idle time', () => {
    service.start();
    httpMock.expectOne(healthUrl).flush('ok');

    vi.advanceTimersByTime(IDLE_REWARM_MS + 1);
    setVisibility('visible');

    httpMock.expectOne(healthUrl).flush('ok');
  });

  it('does not ping again when the tab becomes visible soon after the last ping', () => {
    service.start();
    httpMock.expectOne(healthUrl).flush('ok');

    vi.advanceTimersByTime(60_000);
    setVisibility('visible');

    httpMock.expectNone(healthUrl);
  });
});
