import type { Lang } from './i18n';

// Regola di riservatezza: mai nominare i clienti dei progetti di lavoro.
export type RoomId = 'atrio' | 'persona' | 'progetti' | 'archivio' | 'collezione' | 'bookshop';

export type Room = {
  id: RoomId;
  number: string;
  name: Record<Lang, string>;
  summary: Record<Lang, string>;
};

export const rooms: Room[] = [
  { id: 'atrio', number: '00', name: { it: 'Atrio', en: 'Lobby' },
    summary: { it: 'L’ingresso della mostra: titolo, piantina e biglietteria del CV.', en: 'The entrance: exhibition title, floor plan and the CV desk.' } },
  { id: 'persona', number: '01', name: { it: 'La persona', en: 'The person' },
    summary: { it: 'Chi sono e come lavoro, dal frontend ai servizi che lo fanno funzionare.', en: 'Who I am and how I work, from the frontend to the services behind it.' } },
  { id: 'progetti', number: '02', name: { it: 'Progetti', en: 'Projects' },
    summary: { it: 'Ogni opera è un progetto. Al centro, l’installazione Kiosk.', en: 'Every artwork is a project. In the middle, the Kiosk installation.' } },
  { id: 'archivio', number: '03', name: { it: 'Archivio', en: 'Archive' },
    summary: { it: 'Esperienze e formazione esposte nelle vetrine.', en: 'Experience and education in display cases.' } },
  { id: 'collezione', number: '04', name: { it: 'Collezione privata', en: 'Private collection' },
    summary: { it: 'Musica, anime, sport e cinema. E un memory.', en: 'Music, anime, sport and film. And a memory game.' } },
  { id: 'bookshop', number: '05', name: { it: 'Bookshop', en: 'Bookshop' },
    summary: { it: 'Contatti, CV da scaricare e libro dei visitatori.', en: 'Contacts, downloadable CV and the guest book.' } },
];
