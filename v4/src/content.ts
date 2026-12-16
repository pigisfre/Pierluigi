// Contenuti della V4. Regole (PLAN.md): MAI nominare i clienti dei progetti di lavoro;
// niente numeri/risultati, livello di inglese, voto di laurea, foto.

export const EMAIL = 'pigisfre@gmail.com';
export const GITHUB = 'https://github.com/pigisfre';

export const PROFILE = {
  name: 'Pierluigi Sfregola',
  role: 'Full Stack Developer',
  stack: 'Java · Spring Boot · React · Angular',
  statement: 'Full Stack Developer',
  body: 'Sviluppo applicazioni web, dall’interfaccia ai servizi che la fanno funzionare.',
  facts: [
    { k: 'Settori', v: 'Enterprise, automotive, industria', icon: 'layers' as const },
    { k: 'Base', v: 'Modugno (BA), vicino Bari', icon: 'pin' as const },
  ],
  /** il percorso, dall'università a oggi; ogni tappa ha un disegnino in caratteri */
  path: [
    { when: 'Laurea · 2023', org: 'Università degli Studi di Bari', art: [' ______ ______ ', '/      V      \\', '| ~~~~ | ~~~~ |', '| ~~~~ | ~~~~ |', '\\______|______/'] },
    { when: '2023 — 2025', org: 'Capgemini Engineering', art: ['+-------------+', '| o o o       |', '|-------------|', '| [##] [====] |', '+-------------+'] },
    { when: 'Oggi', org: 'Deloitte', art: ['[ui]---[api]   ', '         |     ', '[db]---[svc]   ', '         |     ', '       [k8s]   '] },
  ],
};

export type Node = { label: string; sub?: string; tone?: 'accent' | 'dark' };

export type Project = {
  id: string;
  name: string;
  lead: string;
  body: string;
  role: string;
  tags: string[];
  /** schema di come funziona: livelli da sinistra a destra (dall'alto in basso su telefono) */
  diagram: { caption: string; layers: Node[][]; note?: string };
};

export const PROJECTS: Project[] = [
  {
    id: 'kiosk',
    name: 'Kiosk e dashboard di gestione',
    lead: 'Dal touch alla gestione, un solo prodotto',
    body: 'Una piattaforma fatta di un totem touch e di una dashboard web di gestione. Ho sviluppato l’interfaccia del totem, la dashboard e i servizi backend che li collegano.',
    role: 'Sviluppo full stack',
    tags: ['Java / Spring Boot', 'React', 'TypeScript', 'PostgreSQL'],
    diagram: {
      caption: 'Il totem e la dashboard parlano con gli stessi servizi, che custodiscono i dati.',
      layers: [
        [{ label: 'Totem touch', sub: 'React · TypeScript' }, { label: 'Dashboard web', sub: 'React · TypeScript' }],
        [{ label: 'Servizi backend', sub: 'Java · Spring Boot', tone: 'accent' }],
        [{ label: 'Dati', sub: 'PostgreSQL', tone: 'dark' }],
      ],
    },
  },
  {
    id: 'enterprise',
    name: 'Piattaforma enterprise',
    lead: 'Tanti moduli, un’esperienza coerente',
    body: 'L’evoluzione di una piattaforma a microservizi e micro-frontend: API REST in Spring Boot, componenti Angular dentro una shell single-spa, debugging su più moduli insieme.',
    role: 'Backend e frontend',
    tags: ['Spring Boot', 'Angular', 'single-spa', 'Oracle / SQL'],
    diagram: {
      caption: 'Una shell carica i micro-frontend; ognuno chiama le API dei propri microservizi.',
      layers: [
        [{ label: 'Shell', sub: 'single-spa' }],
        [{ label: 'Modulo A', sub: 'micro-frontend Angular' }, { label: 'Modulo B', sub: 'micro-frontend Angular' }],
        [{ label: 'API REST', sub: 'microservizi Spring Boot', tone: 'accent' }],
        [{ label: 'Dati', sub: 'Oracle · SQL', tone: 'dark' }],
      ],
    },
  },
  {
    id: 'dati',
    name: 'Tooling per la bonifica dei dati',
    lead: 'Cambiare i dati senza paura',
    body: 'Strumenti da riga di comando per bonificare dati in collaudo: prima una prova a vuoto, poi i controlli, poi l’esecuzione in un’unica operazione, con ambienti separati. Se qualcosa non torna, non cambia nulla.',
    role: 'Backend e dati',
    tags: ['CLI', 'Oracle / SQL', 'Liquibase'],
    diagram: {
      caption: 'Si va avanti solo se il passo prima è riuscito: tutto o niente.',
      layers: [
        [{ label: 'Prova a vuoto', sub: 'dry-run' }],
        [{ label: 'Controlli', sub: 'integrità dei dati' }],
        [{ label: 'Esecuzione', sub: 'operazione atomica', tone: 'accent' }],
        [{ label: 'Dati aggiornati', sub: 'Liquibase · SQL', tone: 'dark' }],
      ],
      note: 'Ogni passaggio resta nel log; se qualcosa fallisce, non cambia nulla.',
    },
  },
];

export const PASSIONS = {
  statement: 'Fuori dal codice',
  body: 'Anime, musica e palestra, poi cinema e serie TV: le cose che riempiono il resto della settimana.',
  // Solo titoli e nomi; le "copertine" sono disegni originali, niente immagini, loghi o personaggi.
  anime: ['Cowboy Bebop', 'Jujutsu Kaisen', 'Bleach'],
  music: [
    { name: 'Drake', pattern: 'rings' as const },
    { name: 'A$AP Rocky', pattern: 'waves' as const },
  ],
  gym: [
    { name: 'Manubri', art: [' ||          || ', '[||]========[||]', ' ||          || '] },
    { name: 'Kettlebell', art: ['   .----.   ', '  / .--. \\  ', ' .\'------\'. ', ' |        | ', " '.______.' "] },
  ],
};

export const CONTACT = {
  title: 'Lavoriamo insieme?',
  body: 'Per un progetto, un’opportunità o anche solo per conoscerci. Rispondo da Modugno (BA), vicino Bari.',
};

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
  skills: [
    { title: 'Frontend', text: 'React.js e React 19, Angular, TypeScript, JavaScript, Electron, single-spa, MUI e Vite. Interfacce responsive, visualizzazione dati, integrazione API, prestazioni, testing e debugging.' },
    { title: 'Backend e dati', text: 'Java 21, Spring Boot, API REST e architetture a microservizi. PostgreSQL, Oracle, MongoDB, SQL, NoSQL e Liquibase; integrità referenziale, operazioni atomiche e script idempotenti.' },
    { title: 'Delivery e strumenti', text: 'Docker, Kubernetes / GKE, SBOM CycloneDX. Versioning con Git, GitHub, GitLab, Bitbucket e SourceTree; Jira, IntelliJ e Visual Studio. Collaborazione Agile e Scrum con team internazionali.' },
    { title: 'Sviluppo assistito da AI', text: 'Claude Code a supporto di analisi, implementazione, refactoring, debugging e verifica del codice.' },
  ],
  education: { when: '06/2023', title: 'Laurea in Informatica e Tecnologie per la Produzione del Software', org: 'Università degli Studi di Bari' },
  soft: ['Comunicazione efficace', 'Problem solving', 'Adattabilità', 'Collaborazione', 'Gestione dei conflitti'],
  languages: ['Italiano', 'Inglese'],
  gdpr: 'Autorizzo il trattamento dei dati personali contenuti nel curriculum ai sensi del Reg. UE 2016/679 (GDPR) e del D.Lgs. 196/2003.',
};
