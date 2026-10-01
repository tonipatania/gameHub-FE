import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Injectable, PLATFORM_ID, inject, signal } from '@angular/core';
import { environment } from '../../../environments/environment';

/** Oltre questa attesa il backend viene considerato "in avvio" e l'utente viene avvisato. */
export const SLOW_RESPONSE_MS = 3_000;
/** Il free tier di Render mette il servizio in sleep dopo ~15 min: si risveglia prima. */
export const IDLE_REWARM_MS = 10 * 60_000;

/**
 * Risveglia il backend appena l'app si apre. Sul free tier di Render il servizio si spegne dopo
 * ~15 minuti senza traffico e la prima richiesta puo' impiegare decine di secondi (cold start):
 * mandando subito un ping a /actuator/health, mentre l'utente legge la pagina di login o compila
 * il form, l'avvio avviene in parallelo invece che dopo il click su "Entra". Il ping tocca anche
 * i database (l'health check li include), quindi tiene attivi pure quelli che vanno in pausa.
 * Non sostituisce un monitor esterno che tenga il servizio sveglio (vedi DEPLOY.md): copre solo
 * il primo utente dopo un periodo di inattivita'.
 */
@Injectable({ providedIn: 'root' })
export class BackendWarmupService {
  private readonly http = inject(HttpClient);
  private readonly document = inject(DOCUMENT);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  /** true se il backend sta impiegando piu' di SLOW_RESPONSE_MS a rispondere (cold start) */
  readonly waking = signal(false);

  private inFlight = false;
  private lastPingAt = 0;

  start(): void {
    if (!this.isBrowser) return;

    this.ping();
    // una scheda lasciata aperta a lungo trova il backend addormentato: al ritorno lo si sveglia
    this.document.addEventListener('visibilitychange', () => {
      if (
        this.document.visibilityState === 'visible' &&
        Date.now() - this.lastPingAt > IDLE_REWARM_MS
      ) {
        this.ping();
      }
    });
  }

  private ping(): void {
    if (this.inFlight) return;
    this.inFlight = true;
    const slowTimer = setTimeout(() => this.waking.set(true), SLOW_RESPONSE_MS);

    // qualunque risposta HTTP, anche un errore (es. 503 se un database e' giu'), vuol dire che il
    // server e' sveglio: l'esito dell'health check non interessa, solo che si sia avviato
    this.http.get(`${environment.apiUrl}/actuator/health`, { responseType: 'text' }).subscribe({
      next: () => this.done(slowTimer),
      error: () => this.done(slowTimer),
    });
  }

  private done(slowTimer: ReturnType<typeof setTimeout>): void {
    clearTimeout(slowTimer);
    this.inFlight = false;
    this.lastPingAt = Date.now();
    this.waking.set(false);
  }
}
