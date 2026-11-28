export interface Review {
  id: string;
  title: string;
  userScore: number;
  comment: string;
  username: string;
  likeCount: number;
}

export interface ReviewCreate {
  title: string;
  username: string;
  comment: string;
  userScore: number;
}

/**
 * Risposta a una recensione, su due livelli: `parentReplyId` assente = risponde alla recensione,
 * presente = sta sotto una risposta di primo livello. Rispondere a una di secondo livello non
 * crea un terzo livello: finisce sotto lo stesso genitore e `replyToUsername` dice a chi.
 */
export interface ReviewReply {
  id: string;
  reviewId: string;
  username: string;
  comment: string;
  createdAt: string;
  parentReplyId?: string | null;
  /** a chi si rivolge (@menzione); assente se risponde direttamente alla recensione */
  replyToUsername?: string | null;
  /** cancellata dall'autore: resta come segnaposto per non spezzare il thread */
  deleted: boolean;
  /** ultima modifica del testo: se presente va mostrato "(modificata)" */
  editedAt?: string | null;
  likeCount: number;
}

/** Username che il backend mette al posto di un account cancellato. */
export const DELETED_USERNAME = '[deleted]';

/** Dopo quanto tempo una risposta non si puo' piu' modificare (il server e' l'autorita'). */
export const REPLY_EDIT_WINDOW_MS = 15 * 60 * 1000;
