// Contenuti della V4 (sala giochi). Regole (PLAN.md): MAI nominare i clienti dei progetti
// di lavoro; niente numeri/risultati, livello di inglese, voto di laurea, foto.

export type SectionId = 'start' | 'profilo' | 'progetti' | 'curriculum' | 'bonus' | 'contatti';

export type Page = {
  /** etichetta breve in pixel font, sopra il titolo della didascalia */
  kicker: string;
  title: string;
  body: string;
  tags?: string[];
  /** come si gioca la schermata, se è un giochino */
  howto?: string;
  /** etichetta del pulsante A in questa pagina */
  actionLabel?: string;
};

export type Section = {
  id: SectionId;
  /** nome della "schermata di gioco" */
  game: string;
  label: string;
  accent: string;
  pages: Page[];
  /** cosa fa il pulsante A in questa sezione */
  action?: { label: string; href?: string };
};

export const EMAIL = 'pigisfre@gmail.com';
export const GITHUB = 'https://github.com/pigisfre';

export const SECTIONS: Section[] = [
  {
    id: 'start',
    game: 'Gettone',
    label: 'Inizio',
    accent: '#ff3fa4',
    pages: [
      {
        kicker: 'Full Stack Game',
        title: 'Inserisci il gettone.',
        body: 'Scorri, usa le frecce o il joystick per iniziare.',
      },
    ],
    action: { label: 'Gioca' },
  },
  {
    id: 'profilo',
    game: 'Crea il giocatore',
    label: 'Profilo',
    accent: '#ff7a3d',
    pages: [
      {
        kicker: 'Crea il giocatore',
        title: 'Classe: Full Stack.',
        body: 'Sviluppo applicazioni web, dalle interfacce ai servizi che le fanno funzionare. Base a Modugno, vicino Bari.',
      },
      {
        kicker: 'Storia del giocatore · Oggi',
        title: 'Deloitte.',
        body: 'Full Stack Developer su piattaforme enterprise a microservizi: backend Java e Spring Boot, interfacce React e Angular, integrazione di dispositivi, servizi e dati.',
      },
      {
        kicker: 'Storia del giocatore · Prima',
        title: 'Capgemini Engineering.',
        body: 'Frontend per i settori automotive e industriale: interfacce responsive, visualizzazione dati, prestazioni. In team Agile internazionali.',
        tags: ['React / Angular', 'Java / Spring Boot', 'Agile / Scrum'],
      },
    ],
  },
  {
    id: 'progetti',
    game: 'Le missioni',
    label: 'Progetti',
    accent: '#3fd0ff',
    pages: [
      {
        kicker: 'Le missioni',
        title: 'Tre progetti, tre giochi.',
        body: 'Interfacce, servizi e dati collegati a esigenze operative concrete. Ogni missione racconta un progetto e si gioca: avanza per provarle.',
      },
      {
        kicker: 'Missione 1 · Kiosk',
        title: 'Dal touch alla gestione.',
        body: 'Totem interattivo e dashboard web di gestione. Sviluppo full stack: dall’interfaccia touch del totem agli strumenti web e ai servizi backend.',
        tags: ['Java / Spring Boot', 'React', 'TypeScript', 'PostgreSQL'],
        howto: 'Tocca il pulsante acceso del totem, o premi A quando il cursore è sopra.',
        actionLabel: 'Gioca',
      },
      {
        kicker: 'Missione 2 · Enterprise',
        title: 'Complessità sotto controllo.',
        body: 'Evoluzione di una piattaforma enterprise a microservizi e micro-frontend: API REST, componenti Angular e tooling sicuro per la gestione dei dati.',
        tags: ['Spring Boot', 'Angular / single-spa', 'Oracle / SQL', 'Liquibase'],
        howto: 'Premi A quando la linea è nella zona verde: ogni colpo rilascia un servizio.',
        actionLabel: 'Gioca',
      },
      {
        kicker: 'Missione 3 · Equipaggiamento',
        title: 'Gli strumenti del mestiere.',
        body: 'React, Angular e TypeScript. Java e Spring Boot. PostgreSQL, Oracle e MongoDB. Docker e Kubernetes. Claude Code a supporto dello sviluppo.',
        tags: ['React', 'Angular', 'TypeScript', 'Java', 'Spring Boot', 'Docker'],
        howto: 'Premi A per far cadere il blocco: impila dati, backend, API, frontend e deploy.',
        actionLabel: 'Gioca',
      },
    ],
  },
  {
    id: 'curriculum',
    game: 'Record',
    label: 'Curriculum',
    accent: '#ffc247',
    pages: [
      {
        kicker: 'Record',
        title: 'La tabella dei record.',
        body: 'Il curriculum, come la classifica di un cabinato: esperienze, competenze e formazione. Premi A per aprirlo completo, stamparlo o salvarlo in PDF.',
      },
      {
        kicker: 'Record · Esperienze',
        title: 'Tre tappe, una direzione.',
        body: 'Dallo stage full stack in Capgemini Engineering allo sviluppo frontend per automotive e industria, fino alle piattaforme enterprise in Deloitte.',
      },
      {
        kicker: 'Record · Competenze',
        title: 'Frontend, backend, delivery.',
        body: 'React, Angular e TypeScript; Java 21, Spring Boot e microservizi; PostgreSQL, Oracle e MongoDB; Docker e Kubernetes; sviluppo assistito da AI.',
      },
      {
        kicker: 'Record · Formazione',
        title: 'Informatica, a Bari.',
        body: 'Laurea in Informatica e Tecnologie per la Produzione del Software all’Università degli Studi di Bari.',
      },
    ],
    action: { label: 'Apri il CV' },
  },
  {
    id: 'bonus',
    game: 'Gioco bonus · Le mie passioni',
    label: 'Hobby',
    accent: '#9b7bff',
    pages: [
      {
        kicker: 'Gioco bonus',
        title: 'Le mie passioni, a coppie.',
        body: 'Fuori dal codice ci sono musica, anime, sport, cinema e serie TV. Sono le mie passioni, e sono le carte di questo Memory: trova le coppie.',
        howto: 'Tocca le carte sullo schermo, oppure usa le frecce e il pulsante A.',
        tags: ['Musica', 'Anime', 'Sport', 'Cinema & serie'],
      },
    ],
    action: { label: 'Gira la carta' },
  },
  {
    id: 'contatti',
    game: 'Contatti',
    label: 'Contatti',
    accent: '#3ddc97',
    pages: [
      {
        kicker: 'Contatti',
        title: 'Giochiamo in due?',
        body: 'Per un progetto, un’opportunità o semplicemente per conoscerci: il secondo posto al cabinato è libero. Modugno (BA) · Bari.',
      },
    ],
    action: { label: 'Scrivimi', href: `mailto:${EMAIL}` },
  },
];

/** Il curriculum completo (dalla versione classica, senza livelli di lingua né voti). */
export const CV = {
  name: 'Pierluigi Sfregola',
  role: 'Full Stack Developer · Java / Spring Boot · React / Angular',
  summary:
    'Sviluppo di applicazioni web nei settori automotive, industriale ed enterprise. Esperienza su frontend responsive, API REST, microservizi e micro-frontend, integrazione di sistemi e gestione dati. Collaborazione in team Agile internazionali.',
  where: 'Modugno (BA) · Bari',
  jobs: [
    {
      when: 'Attualmente',
      org: 'Deloitte',
      role: 'Full Stack Developer',
      text: 'Progettazione e sviluppo di applicazioni enterprise a microservizi, dal backend Java e Spring Boot alle interfacce React e Angular. Integrazione di dispositivi e servizi, gestione dati e tooling interno.',
      tags: [] as string[],
    },
    {
      when: '07/2023 — 09/2025',
      org: 'Capgemini Engineering',
      role: 'Associate Product Software Engineer',
      text: 'Sviluppo frontend per aziende dei settori automotive e industriale: interfacce responsive, visualizzazione dati, misure di sicurezza, ottimizzazione delle prestazioni, testing e debugging. Collaborazione con backend e UX in team Agile internazionali.',
      tags: ['React.js', 'Angular', 'Visual Studio', 'GitHub', 'SourceTree', 'Bitbucket', 'Jira'],
    },
    {
      when: '02/2023 — 07/2023',
      org: 'Capgemini Engineering',
      role: 'Full Stack Developer · Stage',
      text: 'Sviluppo di una web application automotive con Java Spring Boot, Angular e MongoDB. Attività su backend, frontend, API REST, interfacce responsive e database NoSQL, in un team Agile con metodologia Scrum.',
      tags: ['Java / Spring Boot', 'Angular', 'MongoDB', 'IntelliJ', 'GitHub', 'Jira'],
    },
  ],
  projects: [
    {
      title: 'Kiosk e dashboard di gestione',
      text: 'Sviluppo full stack di una piattaforma con totem touch Kiosk e dashboard web di gestione. Realizzazione dell’interfaccia del Kiosk, della dashboard e dei servizi backend, con Java / Spring Boot e React / TypeScript.',
    },
    {
      title: 'Piattaforma enterprise e gestione dati',
      text: 'Sviluppo API REST Spring Boot e componenti Angular / single-spa, debugging su più moduli e uso di Claude Code a supporto dello sviluppo. Tooling CLI per bonifica dati in collaudo con dry-run, controlli e logging. Oracle, SQL e Liquibase per operazioni atomiche e idempotenti, con separazione degli ambienti e salvaguardie “all-or-nothing”.',
    },
  ],
  skills: [
    { title: 'Frontend', text: 'React.js e React 19, Angular, TypeScript, JavaScript, Electron, single-spa, MUI e Vite. Interfacce responsive, visualizzazione dati, integrazione API, prestazioni, testing e debugging.' },
    { title: 'Backend & dati', text: 'Java 21, Spring Boot, API REST e architetture a microservizi. PostgreSQL, Oracle, MongoDB, SQL, NoSQL e Liquibase; integrità referenziale, operazioni atomiche e script idempotenti.' },
    { title: 'Delivery & strumenti', text: 'Docker, Kubernetes / GKE, SBOM CycloneDX. Versioning con Git, GitHub, GitLab, Bitbucket e SourceTree; Jira, IntelliJ e Visual Studio. Collaborazione Agile e Scrum con team internazionali.' },
    { title: 'Sviluppo assistito da AI', text: 'Claude Code a supporto di analisi, implementazione, refactoring, debugging e verifica del codice.' },
  ],
  education: { when: '06/2023', title: 'Laurea in Informatica e Tecnologie per la Produzione del Software', org: 'Università degli Studi di Bari' },
  soft: ['Comunicazione efficace', 'Problem solving', 'Adattabilità', 'Collaborazione', 'Gestione dei conflitti'],
  languages: ['Italiano', 'Inglese'],
  gdpr: 'Autorizzo il trattamento dei dati personali contenuti nel curriculum ai sensi del Reg. UE 2016/679 (GDPR) e del D.Lgs. 196/2003.',
};
