// Contenuti della V3. Regole (PLAN.md): MAI nominare i clienti dei progetti di lavoro;
// niente numeri/risultati, livello di inglese, voto di laurea.

export type Step = {
  kicker: string;
  title: [string, string];
  body: string;
  tags?: string[];
};

export type ChapterId = 'persona' | 'progetti' | 'contatti' | 'fuori-schermo' | 'curriculum' | 'memory';

export type Chapter = {
  id: ChapterId;
  n: string;
  label: string;
  /** ancora della sezione nel sito classico (v1), usata finché la V3 non ha il suo pannello */
  legacy: string;
  /** l'oggetto 3D definitivo non è ancora pronto */
  pending?: string;
  /** scritta gigante dietro l'oggetto, nell'ultimo passo del capitolo */
  manifesto: string;
  /** colore della pedana nella giostra iniziale */
  accent: string;
  steps: Step[];
};

export const CHAPTERS: Chapter[] = [
  {
    id: 'persona',
    n: '01',
    label: 'La persona',
    legacy: 'profilo',
    manifesto: 'FULL STACK',
    accent: '#ff7a3d',
    steps: [
      {
        kicker: '01 / La persona',
        title: ['Dall’interfaccia', 'al sistema.'],
        body: 'Sviluppo applicazioni web, dal frontend ai servizi che le fanno funzionare.',
      },
      {
        kicker: 'Oggi',
        title: ['Deloitte.', 'Full Stack Developer.'],
        body: 'Piattaforme enterprise a microservizi: backend Java e Spring Boot, interfacce React e Angular, integrazione di dispositivi, servizi e dati.',
      },
      {
        kicker: 'Il percorso',
        title: ['Capgemini', 'Engineering.'],
        body: 'Frontend per i settori automotive e industriale: interfacce responsive, visualizzazione dati, prestazioni. In team Agile internazionali.',
        tags: ['React / Angular', 'Java / Spring Boot', 'Agile / Scrum'],
      },
    ],
  },
  {
    id: 'progetti',
    n: '02',
    label: 'Progetti',
    legacy: 'lavoro',
    manifesto: 'OLTRE IL CODICE',
    accent: '#3fd0ff',
    steps: [
      {
        kicker: '02 / Progetti',
        title: ['Progetti.', 'In evidenza.'],
        body: 'Interfacce, servizi e dati collegati a esigenze operative concrete.',
      },
      {
        kicker: 'Progetto 01 / Kiosk',
        title: ['Kiosk.', 'Dal touch alla gestione.'],
        body: 'Totem interattivo e dashboard web di gestione. Sviluppo full stack: dall’interfaccia touch del totem agli strumenti web e ai servizi backend.',
        tags: ['Java / Spring Boot', 'React', 'TypeScript', 'PostgreSQL'],
      },
      {
        kicker: 'Progetto 02 / Enterprise',
        title: ['Complessità.', 'Sotto controllo.'],
        body: 'Evoluzione di una piattaforma enterprise a microservizi e micro-frontend: API REST, componenti Angular e tooling sicuro per la gestione dei dati.',
        tags: ['Spring Boot', 'Angular / single-spa', 'Oracle / SQL', 'Liquibase'],
      },
      {
        kicker: 'Lo stack',
        title: ['Dal frontend', 'ai dati.'],
        body: 'React, Angular e TypeScript. Java e Spring Boot. PostgreSQL, Oracle e MongoDB. Docker e Kubernetes. Claude Code a supporto dello sviluppo.',
      },
    ],
  },
  {
    id: 'contatti',
    n: '03',
    label: 'Contatti',
    legacy: 'contatti',
    manifesto: 'PARLIAMONE',
    accent: '#3ddc97',
    pending: 'Biglietto da visita in arrivo',
    steps: [
      {
        kicker: '03 / Contatti',
        title: ['Iniziamo una', 'conversazione.'],
        body: 'Per parlare di un progetto, di un’opportunità o semplicemente conoscerci. Modugno (BA) · Bari.',
      },
    ],
  },
  {
    id: 'fuori-schermo',
    n: '04',
    label: 'Fuori schermo',
    legacy: 'fuori-schermo',
    manifesto: 'VOLUME SU',
    accent: '#ff4fa3',
    pending: 'Oggetti degli hobby in arrivo',
    steps: [
      {
        kicker: '04 / Fuori schermo',
        title: ['Dopo il logout,', 'cambia la playlist.'],
        body: 'Musica, anime, sport, cinema e serie TV. La parte senza Jira.',
        tags: ['Musica', 'Anime', 'Sport', 'Cinema & serie'],
      },
    ],
  },
  {
    id: 'curriculum',
    n: '05',
    label: 'Curriculum',
    legacy: 'curriculum',
    manifesto: 'IN CHIARO',
    accent: '#ffc247',
    pending: 'Foglio del CV in arrivo',
    steps: [
      {
        kicker: '05 / Curriculum',
        title: ['Il profilo.', 'In chiaro.'],
        body: 'Esperienze, progetti, competenze e formazione in una pagina, pronta da stampare o salvare in PDF.',
      },
    ],
  },
  {
    id: 'memory',
    n: '06',
    label: 'Memory',
    legacy: 'memory',
    manifesto: 'TROVA IL MATCH',
    accent: '#9b7bff',
    pending: 'Carte in arrivo',
    steps: [
      {
        kicker: '06 / Memory',
        title: ['Trova', 'il match.'],
        body: 'Otto carte, quattro passioni. Una piccola pausa, senza timer.',
      },
    ],
  },
];

export const ORDER: ChapterId[] = CHAPTERS.map((c) => c.id);
