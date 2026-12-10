# Recon (clean room) — riferimento: odama.io

Metodo replica-recon / replica-design / replica-build, in versione "clean room":
del riferimento prendiamo solo il **concetto** (cosa fa), mai codice, testi,
immagini, modelli, suoni, logo o colori. Gli screenshot di studio sono rimasti
nello scratchpad e non entrano nel progetto.

## Cosa fa il riferimento (in parole nostre)

| # | Comportamento | Nella V4 diventa |
|---|---------------|------------------|
| F1 | Un unico grande oggetto 3D è il protagonista della pagina | Un cabinato arcade anni '80 di design originale |
| F2 | Lo schermo dell'oggetto mostra contenuti vivi | Lo schermo CRT del cabinato è il sito: ogni sezione è una schermata di gioco |
| F3 | La camera / l'oggetto si muovono con lo scroll | Regia a scroll: dalla sala buia fino allo schermo, poi piccoli movimenti per sezione, uscita finale |
| F4 | Testo editoriale accanto all'oggetto | Didascalia accanto (desktop) o sotto (mobile) lo schermo, leggibile e accessibile |
| F5 | Suoni d'interfaccia, effetto "spegnimento TV" | Suoni sintetizzati in WebAudio (spenti di default), accensione e spegnimento CRT nello shader |
| F6 | Modalità leggera per dispositivi lenti | "Modalità rapida": solo lo schermo 2D, senza 3D; automatica se WebGL manca |
| F7 | Modelli compressi | Cabinato costruito in codice (nessun file da scaricare) |

## Cose nostre (non presenti nel riferimento)

- Joystick e pulsanti del cabinato cliccabili; tastiera (frecce, Invio, Esc).
- Sezione bonus: un vero Memory giocabile sullo schermo.
- Tema scuro da sala giochi con neon: il riferimento è chiaro e minimale.
