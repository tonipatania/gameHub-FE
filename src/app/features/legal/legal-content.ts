import { LangCode } from '../../core/services/translation.service';

export interface LegalSection {
  heading: string;
  paragraphs?: string[];
  items?: string[];
}

export interface LegalDoc {
  title: string;
  intro: string;
  sections: LegalSection[];
}

export type LegalDocId = 'privacy' | 'terms';

// Segnaposto sostituiti dalla pagina con i valori di legal.config.ts
export const CONTROLLER = '{controller}';
export const CONTACT = '{contact}';

const privacyIt: LegalDoc = {
  title: 'Privacy Policy',
  intro:
    'Questa informativa spiega quali dati personali tratta GameHub, perché, per quanto tempo e quali diritti hai (Regolamento UE 2016/679, "GDPR"). GameHub è un social network per videogiochi: puoi recensire giochi, seguire altri utenti e tenere una wishlist.',
  sections: [
    {
      heading: 'Chi è il titolare del trattamento',
      paragraphs: [
        `Il titolare del trattamento è ${CONTROLLER}. GameHub è un progetto senza scopo di lucro: non vendiamo dati, non facciamo pubblicità e non profiliamo gli utenti a fini commerciali.`,
        `${CONTACT}`,
      ],
    },
    {
      heading: 'Quali dati raccogliamo',
      items: [
        "Dati dell'account: nome, cognome, username, indirizzo email e password. La password non viene mai salvata in chiaro, ma solo come hash con algoritmo BCrypt.",
        'Contenuti che crei: recensioni e punteggi, risposte alle recensioni, like, utenti che segui, giochi in wishlist.',
        "Dati generati dall'uso: notifiche (nuovi follower, like e risposte alle tue recensioni) e la cronologia delle azioni mostrate nel feed della Home.",
        'Dati tecnici e di sicurezza: indirizzo IP e orario delle richieste, usati per limitare i tentativi di accesso ripetuti e presenti nei log del server.',
      ],
    },
    {
      heading: 'Perché li trattiamo e su quale base giuridica',
      items: [
        'Fornire il servizio (registrazione, accesso, recensioni, funzioni social, suggerimenti di utenti e giochi calcolati automaticamente dalle tue relazioni): esecuzione del contratto, art. 6.1.b GDPR.',
        "Inviarti le email di servizio, cioè conferma dell'account e reimpostazione della password: esecuzione del contratto. Non inviamo email promozionali.",
        'Proteggere il servizio da abusi e accessi non autorizzati (limite ai tentativi di login, revoca dei token): legittimo interesse, art. 6.1.f GDPR.',
        'I suggerimenti non producono effetti giuridici né decisioni che ti riguardano in modo significativo.',
      ],
    },
    {
      heading: 'Cosa vedono gli altri utenti',
      paragraphs: [
        'Solo gli utenti registrati possono vedere il tuo username, le tue recensioni e risposte, la tua wishlist e chi segui o ti segue. Nome, cognome, email e password non sono mai mostrati agli altri utenti.',
      ],
    },
    {
      heading: 'Cookie e archiviazione nel browser',
      paragraphs: [
        'GameHub non usa cookie di tracciamento né strumenti di analisi o pubblicità. Salviamo nel browser solo ciò che serve al funzionamento: nel sessionStorage il tuo username e il token di accesso (si cancellano alla chiusura della scheda), nel localStorage la lingua scelta. Trattandosi di dati strettamente tecnici non serve un banner di consenso.',
      ],
    },
    {
      heading: 'Con chi condividiamo i dati',
      paragraphs: [
        'Per far funzionare il servizio ci affidiamo a fornitori che trattano i dati per nostro conto:',
      ],
      items: [
        'Vercel: hosting del sito web.',
        'Render: hosting del server applicativo.',
        'MongoDB Atlas e Neo4j Aura: database in cui sono salvati account, contenuti e relazioni.',
        'Upstash: archivio temporaneo (Redis) per gli identificativi dei token revocati e per la cache dei suggerimenti.',
        'Brevo: invio delle email di servizio.',
        'Alcuni di questi fornitori possono trattare dati fuori dallo Spazio Economico Europeo: in tal caso il trasferimento avviene con le garanzie previste dal GDPR (ad esempio le clausole contrattuali standard).',
      ],
    },
    {
      heading: 'Per quanto tempo conserviamo i dati',
      items: [
        "I dati dell'account e i contenuti restano finché non elimini l'account.",
        'Le notifiche si cancellano automaticamente dopo 90 giorni.',
        'Il link di conferma email vale 24 ore e quello di reimpostazione password 1 ora; i token di accesso scadono dopo 24 ore.',
        'I log tecnici vengono conservati per il tempo strettamente necessario alla sicurezza, secondo le regole del fornitore di hosting.',
      ],
    },
    {
      heading: 'I tuoi diritti',
      paragraphs: [
        'Hai il diritto di accedere ai tuoi dati, rettificarli, cancellarli, limitarne il trattamento, opporti al trattamento e riceverli in un formato portabile. Puoi anche proporre reclamo al Garante per la protezione dei dati personali (www.garanteprivacy.it).',
        'Puoi eliminare in autonomia il tuo account da Impostazioni → Elimina account: vengono cancellati subito account, recensioni, risposte, like dati e ricevuti, follow, wishlist, notifiche e attività. Le copie di backup dei fornitori possono restare per un periodo limitato secondo le loro politiche.',
        `${CONTACT}`,
      ],
    },
    {
      heading: 'Minori',
      paragraphs: [
        'GameHub non è destinato a chi ha meno di 14 anni. Se scopriamo che un account appartiene a un minore di questa età lo eliminiamo.',
      ],
    },
    {
      heading: 'Sicurezza',
      paragraphs: [
        'Le comunicazioni avvengono in HTTPS, le password sono salvate con hash BCrypt, i tentativi di accesso ripetuti sono limitati e i token si possono revocare al logout. Nessun sistema è sicuro al 100%: se subissimo una violazione dei dati che ti riguarda ti informeremo come previsto dalla legge.',
      ],
    },
    {
      heading: 'Modifiche a questa informativa',
      paragraphs: [
        "Potremmo aggiornare questa informativa: la data dell'ultimo aggiornamento è indicata in alto. Per modifiche rilevanti ti avviseremo nell'app.",
      ],
    },
  ],
};

const privacyEn: LegalDoc = {
  title: 'Privacy Policy',
  intro:
    'This notice explains which personal data GameHub processes, why, for how long and which rights you have (EU Regulation 2016/679, "GDPR"). GameHub is a social network for video games: you can review games, follow other users and keep a wishlist.',
  sections: [
    {
      heading: 'Who is the data controller',
      paragraphs: [
        `The data controller is ${CONTROLLER}. GameHub is a non-profit project: we do not sell data, run ads or profile users for commercial purposes.`,
        `${CONTACT}`,
      ],
    },
    {
      heading: 'What data we collect',
      items: [
        'Account data: first name, last name, username, email address and password. The password is never stored in plain text, only as a BCrypt hash.',
        'Content you create: reviews and scores, replies to reviews, likes, the users you follow, games in your wishlist.',
        'Data generated by use: notifications (new followers, likes and replies to your reviews) and the history of actions shown in the Home feed.',
        'Technical and security data: IP address and request time, used to limit repeated login attempts and present in server logs.',
      ],
    },
    {
      heading: 'Why we process it and on what legal basis',
      items: [
        'Providing the service (sign-up, login, reviews, social features, user and game suggestions computed automatically from your relationships): performance of a contract, Art. 6.1.b GDPR.',
        'Sending you service emails, i.e. account confirmation and password reset: performance of a contract. We do not send promotional emails.',
        'Protecting the service from abuse and unauthorised access (login attempt limits, token revocation): legitimate interest, Art. 6.1.f GDPR.',
        'Suggestions do not produce legal effects or decisions that significantly affect you.',
      ],
    },
    {
      heading: 'What other users can see',
      paragraphs: [
        'Only registered users can see your username, your reviews and replies, your wishlist and who you follow or is following you. First name, last name, email and password are never shown to other users.',
      ],
    },
    {
      heading: 'Cookies and browser storage',
      paragraphs: [
        'GameHub does not use tracking cookies, analytics or advertising tools. We only store in your browser what is needed to operate: your username and access token in sessionStorage (cleared when you close the tab) and your chosen language in localStorage. Since this is strictly technical data, no consent banner is required.',
      ],
    },
    {
      heading: 'Who we share data with',
      paragraphs: ['To run the service we rely on providers that process data on our behalf:'],
      items: [
        'Vercel: hosting of the website.',
        'Render: hosting of the application server.',
        'MongoDB Atlas and Neo4j Aura: databases storing accounts, content and relationships.',
        'Upstash: temporary store (Redis) for revoked token identifiers and the suggestions cache.',
        'Brevo: delivery of service emails.',
        'Some of these providers may process data outside the European Economic Area: in that case the transfer relies on the safeguards required by the GDPR (for example standard contractual clauses).',
      ],
    },
    {
      heading: 'How long we keep data',
      items: [
        'Account data and content are kept until you delete your account.',
        'Notifications are deleted automatically after 90 days.',
        'The email confirmation link is valid for 24 hours and the password reset link for 1 hour; access tokens expire after 24 hours.',
        'Technical logs are kept only as long as strictly needed for security, following the hosting provider’s rules.',
      ],
    },
    {
      heading: 'Your rights',
      paragraphs: [
        'You have the right to access, rectify and erase your data, restrict or object to its processing, and receive it in a portable format. You may also lodge a complaint with your data protection authority (in Italy, the Garante: www.garanteprivacy.it).',
        'You can delete your account yourself from Settings → Delete account: your account, reviews, replies, likes given and received, follows, wishlist, notifications and activity are erased immediately. Provider backup copies may remain for a limited period under their own policies.',
        `${CONTACT}`,
      ],
    },
    {
      heading: 'Children',
      paragraphs: [
        'GameHub is not intended for anyone under 14. If we find that an account belongs to someone under that age we delete it.',
      ],
    },
    {
      heading: 'Security',
      paragraphs: [
        'Communications use HTTPS, passwords are stored as BCrypt hashes, repeated login attempts are limited and tokens can be revoked at logout. No system is 100% secure: if a data breach affecting you occurs, we will inform you as required by law.',
      ],
    },
    {
      heading: 'Changes to this notice',
      paragraphs: [
        'We may update this notice: the date of the last update is shown at the top. For significant changes we will notify you in the app.',
      ],
    },
  ],
};

const termsIt: LegalDoc = {
  title: 'Termini di servizio',
  intro: "Usando GameHub accetti questi termini. Se non sei d'accordo, non usare il servizio.",
  sections: [
    {
      heading: 'Il servizio',
      paragraphs: [
        `GameHub è un progetto gestito da ${CONTROLLER}, offerto gratuitamente così com'è. Può essere lento, subire interruzioni o cambiare senza preavviso, e non garantiamo che sia sempre disponibile o privo di errori.`,
      ],
    },
    {
      heading: 'Il tuo account',
      items: [
        'Devi avere almeno 14 anni e fornire dati veritieri, in particolare un indirizzo email che ti appartiene.',
        'Sei responsabile della riservatezza della tua password e di ciò che avviene con il tuo account.',
        "Puoi eliminare il tuo account in qualsiasi momento da Impostazioni. L'eliminazione è definitiva.",
      ],
    },
    {
      heading: 'I contenuti che pubblichi',
      items: [
        "Recensioni e risposte restano tue, ma ci concedi il diritto non esclusivo e gratuito di mostrarle agli altri utenti nel servizio finché non le elimini o non elimini l'account.",
        "Sei l'unico responsabile di ciò che scrivi. Non puoi pubblicare contenuti illegali, offensivi, discriminatori, che violano diritti altrui, spam o contenuti pubblicitari.",
        'Possiamo rimuovere contenuti che violano questi termini e sospendere o eliminare gli account che li violano ripetutamente.',
      ],
    },
    {
      heading: 'Uso corretto',
      items: [
        'Non tentare di accedere ad account altrui, aggirare i limiti di sicurezza o sovraccaricare il servizio.',
        'Non usare sistemi automatici per raccogliere dati dal servizio o creare account in massa.',
      ],
    },
    {
      heading: 'Giochi e marchi',
      paragraphs: [
        'Nomi, immagini e informazioni sui videogiochi appartengono ai rispettivi titolari. GameHub non è affiliato né approvato da alcuno di essi.',
      ],
    },
    {
      heading: 'Limitazione di responsabilità',
      paragraphs: [
        "Nei limiti consentiti dalla legge, GameHub non risponde di danni derivanti dall'uso o dall'impossibilità di usare il servizio, né dei contenuti pubblicati dagli utenti. Restano salvi i diritti che la legge ti riconosce come consumatore.",
      ],
    },
    {
      heading: 'Privacy',
      paragraphs: [
        'Il trattamento dei tuoi dati personali è descritto nella Privacy Policy, che fa parte di questi termini.',
      ],
    },
    {
      heading: 'Modifiche e legge applicabile',
      paragraphs: [
        "Possiamo modificare questi termini: per modifiche rilevanti ti avviseremo nell'app, e continuando a usare il servizio accetti la nuova versione. Si applica la legge italiana.",
      ],
    },
  ],
};

const termsEn: LegalDoc = {
  title: 'Terms of Service',
  intro: 'By using GameHub you accept these terms. If you do not agree, do not use the service.',
  sections: [
    {
      heading: 'The service',
      paragraphs: [
        `GameHub is a project run by ${CONTROLLER}, offered free of charge and as is. It may be slow, go down or change without notice, and we do not guarantee it is always available or error-free.`,
      ],
    },
    {
      heading: 'Your account',
      items: [
        'You must be at least 14 and provide truthful information, in particular an email address that belongs to you.',
        'You are responsible for keeping your password confidential and for everything that happens with your account.',
        'You can delete your account at any time from Settings. Deletion is permanent.',
      ],
    },
    {
      heading: 'Content you post',
      items: [
        'Reviews and replies remain yours, but you grant us a non-exclusive, free right to show them to other users within the service until you delete them or delete your account.',
        'You alone are responsible for what you write. You may not post illegal, offensive or discriminatory content, content that infringes others’ rights, spam or advertising.',
        'We may remove content that breaks these terms and suspend or delete accounts that repeatedly do so.',
      ],
    },
    {
      heading: 'Fair use',
      items: [
        'Do not try to access other people’s accounts, bypass security limits or overload the service.',
        'Do not use automated tools to collect data from the service or to create accounts in bulk.',
      ],
    },
    {
      heading: 'Games and trademarks',
      paragraphs: [
        'Names, images and information about video games belong to their respective owners. GameHub is not affiliated with or endorsed by any of them.',
      ],
    },
    {
      heading: 'Limitation of liability',
      paragraphs: [
        'To the extent permitted by law, GameHub is not liable for damages arising from use of, or inability to use, the service, nor for content posted by users. Your statutory consumer rights are not affected.',
      ],
    },
    {
      heading: 'Privacy',
      paragraphs: [
        'How your personal data is processed is described in the Privacy Policy, which is part of these terms.',
      ],
    },
    {
      heading: 'Changes and governing law',
      paragraphs: [
        'We may change these terms: for significant changes we will notify you in the app, and by continuing to use the service you accept the new version. Italian law applies.',
      ],
    },
  ],
};

export const LEGAL_DOCS: Record<LegalDocId, Record<LangCode, LegalDoc>> = {
  privacy: { it: privacyIt, en: privacyEn },
  terms: { it: termsIt, en: termsEn },
};
