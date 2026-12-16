// Texte der Phase F (Rückmeldung 15.12.): linke Leiste mit Ebenen, rechte Leiste mit Miniaturen je Lauf,
// Lupe auf der Bühne, Lauf beenden, Ebenen-Kopf. DE und EN, gleiche Platzhalter.
import { ergaenze } from './texte.js';

ergaenze({
  'mini.lauf': 'Lauf {n}', 'mini.ebene': 'Ebene {e}', 'mini.korrektur': 'Korrektur {k}', 'mini.wert': '{s} {v} mm/s · {w}°',
  'lupe.satz': 'So hat dieser Lauf gemessen. Die Werte sind gesichert.',
  'lupe.pfeil': 'Lager {s} · {v} mm/s bei {w}°',
  'maschine.ebenen': 'Ebenen', 'maschine.gefunden': 'gefunden', 'maschine.soll': 'Soll', 'maschine.wahr': 'wahr',
  'maschine.ebeneTitel': 'Ebene {e}', 'maschine.aufgedeckt': 'aufgedeckt',
  'lauf.beenden': 'Lauf beenden',
  'kopf.ebene': 'Ebene {e}', 'kopf.erledigt': 'Ebene {e} erledigt',
  'weiter.ebene': 'Weiter zu Ebene {e}',
}, {
  'mini.lauf': 'Run {n}', 'mini.ebene': 'plane {e}', 'mini.korrektur': 'correction {k}', 'mini.wert': '{s} {v} mm/s · {w}°',
  'lupe.satz': 'This is what this run measured. The values are saved.',
  'lupe.pfeil': 'Bearing {s} · {v} mm/s at {w}°',
  'maschine.ebenen': 'Planes', 'maschine.gefunden': 'found', 'maschine.soll': 'target', 'maschine.wahr': 'true',
  'maschine.ebeneTitel': 'Plane {e}', 'maschine.aufgedeckt': 'revealed',
  'lauf.beenden': 'End run',
  'kopf.ebene': 'Plane {e}', 'kopf.erledigt': 'Plane {e} done',
  'weiter.ebene': 'Continue to plane {e}',
});
