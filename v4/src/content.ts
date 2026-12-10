// Contenuti della V4 (sala giochi). Regole (PLAN.md): MAI nominare i clienti dei progetti
// di lavoro; niente numeri/risultati, livello di inglese, voto di laurea, foto.

export type SectionId = 'start' | 'profilo' | 'progetti' | 'curriculum' | 'bonus' | 'contatti';

export type Page = {
  /** etichetta breve in pixel font, sopra il titolo della didascalia */
  kicker: string;
  title: string;
  body: string;
  tags?: string[];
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
    game: 'PRESS START',
    label: 'Inizio',
    accent: '#ff3fa4',
    pages: [
      {
        kicker: 'Player 1',
        title: 'Pierluigi Sfregola',
        body: 'Full Stack Developer. Questo portfolio è un cabinato: scorri o usa il joystick per giocare le sezioni.',
      },
    ],
    action: { label: 'Gioca' },
  },
  {
    id: 'profilo',
    game: 'PLAYER SELECT',
    label: 'Profilo',
    accent: '#ff7a3d',
    pages: [
      {
        kicker: '01 / Profilo',
        title: 'Full stack, dal frontend ai dati.',
        body: 'Sviluppo applicazioni web, dalle interfacce ai servizi che le fanno funzionare. Base a Modugno, vicino Bari.',
      },
      {
        kicker: 'Stage attuale',
        title: 'Deloitte.',
        body: 'Full Stack Developer su piattaforme enterprise a microservizi: backend Java e Spring Boot, interfacce React e Angular, integrazione di dispositivi, servizi e dati.',
      },
      {
        kicker: 'Stage precedente',
        title: 'Capgemini Engineering.',
        body: 'Frontend per i settori automotive e industriale: interfacce responsive, visualizzazione dati, prestazioni. In team Agile internazionali.',
        tags: ['React / Angular', 'Java / Spring Boot', 'Agile / Scrum'],
      },
    ],
  },
  {
    id: 'progetti',
    game: 'LEVEL SELECT',
    label: 'Progetti',
    accent: '#3fd0ff',
    pages: [
      {
        kicker: '02 / Progetti',
        title: 'Scegli un livello.',
        body: 'Interfacce, servizi e dati collegati a esigenze operative concrete. Scorri per entrare in ogni livello.',
      },
      {
        kicker: 'Livello 1 / Kiosk',
        title: 'Dal touch alla gestione.',
        body: 'Totem interattivo e dashboard web di gestione. Sviluppo full stack: dall’interfaccia touch del totem agli strumenti web e ai servizi backend.',
        tags: ['Java / Spring Boot', 'React', 'TypeScript', 'PostgreSQL'],
      },
      {
        kicker: 'Livello 2 / Enterprise',
        title: 'Complessità sotto controllo.',
        body: 'Evoluzione di una piattaforma enterprise a microservizi e micro-frontend: API REST, componenti Angular e tooling sicuro per la gestione dei dati.',
        tags: ['Spring Boot', 'Angular / single-spa', 'Oracle / SQL', 'Liquibase'],
      },
      {
        kicker: 'Livello 3 / Lo stack',
        title: 'L’inventario.',
        body: 'React, Angular e TypeScript. Java e Spring Boot. PostgreSQL, Oracle e MongoDB. Docker e Kubernetes. Claude Code a supporto dello sviluppo.',
        tags: ['React', 'Angular', 'TypeScript', 'Java', 'Spring Boot', 'PostgreSQL', 'Oracle', 'MongoDB', 'Docker', 'Kubernetes'],
      },
    ],
  },
  {
    id: 'curriculum',
    game: 'SAVE FILE',
    label: 'Curriculum',
    accent: '#ffc247',
    pages: [
      {
        kicker: '03 / Curriculum',
        title: 'Il salvataggio completo.',
        body: 'Esperienze, progetti, competenze e formazione in una pagina, pronta da stampare o salvare in PDF.',
      },
    ],
    action: { label: 'Apri il CV', href: '../#curriculum' },
  },
  {
    id: 'bonus',
    game: 'BONUS STAGE',
    label: 'Fuori schermo',
    accent: '#9b7bff',
    pages: [
      {
        kicker: '04 / Fuori schermo',
        title: 'Dopo il logout, si gioca.',
        body: 'Musica, anime, sport, cinema e serie TV. Trova le coppie: tocca le carte sullo schermo, oppure frecce e pulsante A.',
        tags: ['Musica', 'Anime', 'Sport', 'Cinema & serie'],
      },
    ],
    action: { label: 'Gira la carta' },
  },
  {
    id: 'contatti',
    game: 'CONTINUE?',
    label: 'Contatti',
    accent: '#3ddc97',
    pages: [
      {
        kicker: '05 / Contatti',
        title: 'Continuiamo la partita?',
        body: 'Per parlare di un progetto, di un’opportunità o semplicemente conoscerci. Modugno (BA) · Bari.',
      },
    ],
    action: { label: 'Scrivimi', href: `mailto:${EMAIL}` },
  },
];
