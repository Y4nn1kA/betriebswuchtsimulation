// Texte der Phase 3 (Probelauf), Drehbuch Abschnitt 5. DE und EN.
import { ergaenze } from './texte.js';

ergaenze({
  'werk.kasten': 'Gewichtekasten', 'werk.vorschlag': 'Vorschlag: {g} g', 'werk.voll': 'In ein Loch passen höchstens drei Gewichte.',
  'werk.scheibe': 'Scheibe, Ebene {e}', 'werk.leer': 'Die Scheibe ist leer.',
  'p3.punkt.masse': 'Probemasse: {g} g (Vorschlag)', 'p3.punkt.loch': 'Loch: beliebig', 'p3.haken': 'Änderung {p} % · {w}°',
  'p3.zuSchwer': 'Zu schwer. Die Maschine könnte gefährlich stark schwingen.',
  'p3.vorschlagSetzen': 'Vorschlag setzen', 'p3.anfahren': 'Anfahren und messen',
  'p3.imTakt': 'im Drehtakt', 'p3.wiederholbar': 'wiederholbar',
  'p3.wirkung': 'Der Pfeil hat sich verschoben. Die Verschiebung ist die Wirkung der Probemasse.',
  'p3.leg.ausgang': '{s} · Ausgangsmessung', 'p3.leg.neu': '{s} · mit {g} g in Loch {loch}', 'p3.leg.wirkung': 'Wirkung von {g} g in Loch {loch}',
  'p3.pruef.schwach': 'Änderung {p} % und {w}°: zu wenig, das geht in der Messstreuung unter.',
  'p3.knopf.raus': 'Anhalten und Probemasse herausnehmen', 'p3.knopf.schwerer': 'Anhalten und schwerer wählen',
  'p3.raus.satz': 'Probemasse wieder heraus. Sie war nur der Test.', 'p3.raus.klein': 'Herausnehmen',
}, {
  'werk.kasten': 'Weight box', 'werk.vorschlag': 'Suggestion: {g} g', 'werk.voll': 'A hole takes at most three weights.',
  'werk.scheibe': 'Disc, plane {e}', 'werk.leer': 'The disc is empty.',
  'p3.punkt.masse': 'Trial mass: {g} g (suggestion)', 'p3.punkt.loch': 'Hole: any', 'p3.haken': 'Change {p} % · {w}°',
  'p3.zuSchwer': 'Too heavy. The machine could vibrate dangerously.',
  'p3.vorschlagSetzen': 'Place suggestion', 'p3.anfahren': 'Start and measure',
  'p3.imTakt': 'at rotation frequency', 'p3.wiederholbar': 'repeatable',
  'p3.wirkung': 'The arrow has moved. The shift is the effect of the trial mass.',
  'p3.leg.ausgang': '{s} · initial measurement', 'p3.leg.neu': '{s} · with {g} g in hole {loch}', 'p3.leg.wirkung': 'Effect of {g} g in hole {loch}',
  'p3.pruef.schwach': 'Change {p} % and {w}°: too little, it drowns in the measurement scatter.',
  'p3.knopf.raus': 'Stop and remove the trial mass', 'p3.knopf.schwerer': 'Stop and choose a heavier one',
  'p3.raus.satz': 'Trial mass removed. It was only the test.', 'p3.raus.klein': 'Remove',
});
