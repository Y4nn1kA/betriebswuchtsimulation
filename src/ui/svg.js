// Kleine Helfer für SVG ohne innerHTML.
export const NS = 'http://www.w3.org/2000/svg';

/** SVG-Element mit Attributen, optional an parent angehängt. */
export function el(tag, attrs = {}, parent = null) {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v !== undefined && v !== null) e.setAttribute(k, String(v));
  if (parent) parent.append(e);
  return e;
}

/** SVG-Text mit festem Inhalt (textContent, nie HTML). */
export function text(inhalt, attrs = {}, parent = null) {
  const e = el('text', attrs, parent);
  e.textContent = inhalt;
  return e;
}

/** HTML-Element mit Attributen und Text. */
export function html(tag, attrs = {}, inhalt = '', parent = null) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) if (v !== undefined && v !== null) e.setAttribute(k, String(v));
  if (inhalt) e.textContent = inhalt;
  if (parent) parent.append(e);
  return e;
}

/** Bildschirmpunkt eines Zeigerereignisses in SVG-Koordinaten. */
export function svgPunkt(svg, evt) {
  const p = svg.createSVGPoint();
  p.x = evt.clientX; p.y = evt.clientY;
  return p.matrixTransform(svg.getScreenCTM().inverse());
}

/** Linearer Verlauf mit Stopps [offset, klasse]; Farben kommen aus CSS (stop-color). */
export function verlauf(defs, id, stopps, richtung = { x1: 0, y1: 0, x2: 0, y2: 1 }, art = 'linearGradient') {
  const g = el(art, { id, ...richtung }, defs);
  for (const [o, k] of stopps) el('stop', { offset: o, class: k }, g);
  return g;
}

/** Zahl mit Dezimalkomma. */
export const zahl = (x, stellen = 0) => x.toFixed(stellen).replace('.', ',');
