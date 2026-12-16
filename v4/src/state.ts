// Stato condiviso fuori da React, letto a ogni frame dalla scena 3D.
export const G = {
  /** avanzamento dell'ingresso (0 = TV da lontano, 1 = schermo a tutto campo) */
  intro: 0,
  /** accensione della TV (0 = spenta, 1 = accesa con il nome sullo schermo) */
  power: 0,
  mobile: false,
};
