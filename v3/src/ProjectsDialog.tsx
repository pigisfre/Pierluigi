import { useEffect, useRef } from 'react';

// Pannello completo dei progetti (contenuti dal sito attuale, senza clienti).

export function ProjectsDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog ref={ref} className="panel" aria-labelledby="projects-title" onClose={onClose}>
      <div className="panel-top">
        <span className="label">02 / Progetti</span>
        <button type="button" className="close" onClick={onClose} aria-label="Chiudi i progetti">
          Chiudi
        </button>
      </div>
      <div className="panel-body">
        <h2 id="projects-title">
          Progetti.
          <br />
          <em>In evidenza.</em>
        </h2>
        <p className="lead">
          Una selezione dei progetti a cui ho lavorato. Interfacce, servizi e dati collegati a esigenze operative concrete.
        </p>

        <article className="project">
          <span className="label">Progetto 01 / Kiosk</span>
          <h3>Kiosk. Dal touch alla gestione.</h3>
          <p>
            Una piattaforma con totem interattivo e dashboard web di gestione. Ho curato lo sviluppo full stack del totem
            Kiosk e della relativa dashboard, realizzando l’interfaccia touch e gli strumenti web per la gestione del
            sistema.
          </p>
          <ul className="tags">
            <li>Java / Spring Boot</li>
            <li>React</li>
            <li>TypeScript</li>
            <li>PostgreSQL</li>
          </ul>
        </article>

        <article className="project">
          <span className="label">Progetto 02 / Enterprise</span>
          <h3>Complessità. Sotto controllo.</h3>
          <p>
            Evoluzione full stack di una piattaforma enterprise a microservizi e micro-frontend. Sviluppo di API REST con
            Spring Boot e componenti Angular, con risoluzione di bug che coinvolgono più moduli della piattaforma.
          </p>
          <details>
            <summary>Sviluppo e strumenti AI</summary>
            <p>
              Utilizzo di Claude Code per supportare analisi del codice, implementazione, refactoring, debugging e
              verifica, con l’obiettivo di accelerare la delivery. Frontend Angular con single-spa, backend Java e Spring
              Boot, versionamento e collaborazione con Git e GitLab.
            </p>
          </details>
          <details>
            <summary>Dati e tooling interno</summary>
            <p>
              Utility a riga di comando per gestione e bonifica dati negli ambienti di collaudo: selezione
              dell’ambiente, anteprima dry-run, controlli di sicurezza, logging e procedure reversibili. Database Oracle:
              query complesse, analisi delle foreign key e script di migrazione e manutenzione con logica atomica e
              idempotente, con SQL e Liquibase.
            </p>
          </details>
          <details>
            <summary>Qualità e sicurezza operativa</summary>
            <p>
              Test, salvaguardie “all-or-nothing”, separazione tra sviluppo, test e preproduzione e procedure non
              distruttive per la gestione dei dati.
            </p>
          </details>
          <ul className="tags">
            <li>Java / Spring Boot</li>
            <li>Angular / single-spa</li>
            <li>Oracle / SQL</li>
            <li>Liquibase</li>
            <li>Git / GitLab</li>
            <li>Claude Code</li>
          </ul>
        </article>

        <h3 className="sub">Competenze trasversali</h3>
        <dl className="skills">
          <div>
            <dt>Frontend</dt>
            <dd>
              React, Angular, TypeScript, JavaScript, Electron, single-spa, MUI e Vite. Interfacce responsive,
              visualizzazione dati, integrazione API, prestazioni, testing e debugging.
            </dd>
          </div>
          <div>
            <dt>Backend &amp; dati</dt>
            <dd>
              Java, Spring Boot, API REST e architetture a microservizi. PostgreSQL, Oracle, MongoDB, SQL, NoSQL e
              Liquibase; integrità referenziale, operazioni atomiche e script idempotenti.
            </dd>
          </div>
          <div>
            <dt>Delivery &amp; strumenti</dt>
            <dd>
              Docker, Kubernetes / GKE, SBOM CycloneDX. Git, GitHub, GitLab, Bitbucket e SourceTree; Jira, IntelliJ e
              Visual Studio. Agile e Scrum con team internazionali.
            </dd>
          </div>
          <div>
            <dt>Sviluppo assistito da AI</dt>
            <dd>Claude Code a supporto di analisi, implementazione, refactoring, debugging e verifica del codice.</dd>
          </div>
        </dl>
      </div>
    </dialog>
  );
}
