// Austausch zwischen Hauptprojekt und Teilprojekten: was an einem Eintrag steht. Alles aus fremden Dateien erscheint nur als Text.
import { N, T } from '../logik/sprache.mjs';
import { el, gelbhinweis, knopf } from './bau.mjs';
import { anhangzeile, linkform } from './anhaenge.mjs';
import { gruppenschild, textfeld, zuKnopf } from './liste.mjs';
import { pruefeAdresse } from '../logik/adresse.mjs';
import { zusatzMit } from '../logik/eintraege.mjs';
import { kurzerTag } from '../logik/ideen.mjs';
import { teillage, teillinks, teilwahl } from '../logik/abgabe.mjs';
import { artVon } from '../logik/team.mjs';
import { imBauauftrag } from '../logik/rueckgabe.mjs';
import { geltendeAbgabe, teilprojektVon } from '../logik/zuordnung.mjs';

// In einer Firma entscheidet oft die IT, ob der Browser auf Ordner zugreifen darf.
export const ithinweis = () => el('p', { klasse: 'ithinweis' }, el('b', {}, T('firma-frag-it')), ' ', T('firma-frag-it-was'));

// ---------- Schild und Hinweis ----------

const SCHILD = { neu: () => ['gelb', T('noch-nicht-abgegeben')], offen: () => ['offen', T('offen-2')], spaet: () => ['rot', T('ueberfaellig')], geaendert: () => ['gelb', T('zustand-geaendert')], wieder: () => ['gelb', T('zustand-wieder-geoeffnet')], zurueck: () => ['gelb', T('zustand-zurueckgezogen')], verworfen: () => ['', T('verworfen-schild')] };
// zeile: aus teillage oder eintraegeFuer
export function abgabeschild(zeile) {
  if (!zeile) return null;
  if (zeile.zustand === 'erledigt') { const am = zeile.abgabe && zeile.abgabe.dort_am; return gruppenschild('✓ ' + (am ? T('dort-erledigt-am', kurzerTag(am)) : T('erledigt-2')), 'gutvoll'); }
  const [art, wort] = SCHILD[zeile.zustand]();
  return gruppenschild(wort, art);
}
export function abgabehinweis({ art, abgeben, name, eintragsart }) {
  const aufgabe = eintragsart !== 'aenderung';
  const satz = art === 'zurueck' ? T(aufgabe ? 'dort-zurueck-aufgabe' : 'dort-zurueck-aenderung') : art === 'geaendert' ? T('dort-geaendert') : T('dort-wieder');
  return el('div', { klasse: 'gelbhinweis tunrand' }, el('span', {}, el('b', {}, T(abgeben ? 'gib-ab-und-sag' : 'sag-bescheid', name)), ' ', satz));
}
export const abgabehinweise = (d, id) => { const l = teillage(d, id); return l && l.hinweise.length ? el('div', { klasse: 'stapel eng abgabehinweise' }, l.hinweise.map(abgabehinweis)) : null; };

// In der Liste des Hauptprojekts statt „Erledigt“: das Schild, und bei Erledigtem „Wieder öffnen“
export function teilknoepfe(d, e, tun) {
  const zeile = teillage(d, e.eintrag_id).zeile;
  return [abgabeschild(zeile), ['erledigt', 'verworfen'].includes(zeile.zustand) ? knopf(T('wieder-oeffnen-3'), () => tun.oeffneFuerTeil(e.eintrag_id), '', { id: 'haken-' + e.eintrag_id, 'aria-label': T('wieder-oeffnen-2') + N(e) }) : null];
}
export const teilwort = (name) => T('teilprojekt-name', name);

// ---------- Einzelheiten im Hauptprojekt ----------

// Statt der Reihe zum Umschalten: Abhaken kann nur das Teilprojekt.
export function teilkopf(d, e, tun) {
  const teil = teilprojektVon(d, e.eintrag_id);
  return el('div', { klasse: 'reihe detailkopf', id: 'teilkopf' }, el('div', { klasse: 'feld luecke' }, el('b', {}, T('status')), el('div', { klasse: 'reihe eng' }, teilknoepfe(d, e, tun)), el('p', { klasse: 'neben' }, T('abhaken-kann-nur', teil.name))), zuKnopf(tun));
}
// Welche Teilprojekte zur Wahl stehen. Ein schon gewähltes, das hier fehlt, bleibt stehen.
export function teilwerte(d, zustand, id = null) {
  const da = teilwahl(d, zustand.projekte);
  const jetzt = id ? teilprojektVon(d, id) : null;
  if (jetzt && !da.some((t) => t.id === jetzt.id)) da.push(jetzt);
  return da.map((t) => ['teil:' + t.id, T('teilprojekt-doppelpunkt', t.name)]);
}
export const teilfehlt = () => el('p', { klasse: 'klein teilfehlt' }, T('fehlt-ein-teilprojekt'));
// „Wer macht das?“, überall dort, wo es keine Auswahl „Wer?“ gibt
export function macherwahl(d, e, zustand, tun) {
  if (artVon(d) !== 'haupt') return null;
  const id = e.eintrag_id;
  const jetzt = teilprojektVon(d, id);
  const s = el('select', { id: 'macherwahl', beiChange: () => tun.setzeMacher(id, s.value, 'macherwahl') }, el('option', { value: '' }, T('dieses-projekt')), teilwerte(d, zustand, id).map(([w, name]) => el('option', { value: w }, name)));
  s.value = jetzt ? 'teil:' + jetzt.id : '';
  return el('div', { klasse: 'stapel eng' }, el('label', { klasse: 'feld' }, el('b', {}, T('wer-macht-das')), s), teilfehlt());
}

export function teillinkliste(d, id, tun) {
  const zeilen = teillinks(d, id).map((l, i) => { const z = anhangzeile({ typ: 'link', name: l.name || l.adresse, adresse: l.adresse }, { ...tun, entferneAnhang: () => tun.teillinkWeg(id, i) }); if (istPfad(l.adresse)) z.append(el('span', { klasse: 'klein pfadsatz' }, T('pfad-nur-wenn'))); return z; });
  return zeilen.length ? el('ul', { klasse: 'anhaenge' }, zeilen) : null;
}
function linkbereich(d, e, gewaehlt, tun) {
  const id = e.eintrag_id;
  const links = teillinks(d, id);
  if (!gewaehlt && !links.length) return null;
  const liste = teillinkliste(d, id, tun);
  const form = gewaehlt ? linkform('teil', id, ['teillinkadresse', 'teillinkname', 'teillinkfehler', 'teillinkdazu'], tun) : [null, el('div', { klasse: 'fehlertext', id: 'teillinkfehler', role: 'alert' })];
  const feld = el('section', { klasse: 'karte anhangfeld teillinks', id: 'teillinks', 'aria-label': T('links-fuer-teilprojekt') }, el('b', {}, T('links-fuer-teilprojekt')),
    gelbhinweis(el('b', {}, T('bilder-gehen-nicht-mit')), ' ', T('bilder-gehen-nicht-mit-was')), liste, form);
  // Dateien lassen sich hier nicht hineinziehen. Wer es versucht, liest, warum.
  feld.addEventListener('dragover', (x) => x.preventDefault());
  feld.addEventListener('drop', (x) => { x.preventDefault(); x.stopPropagation(); form[1].textContent = T('bilder-gehen-nicht-mit') + ' ' + T('bilder-gehen-nicht-mit-was'); });
  return feld;
}
const istPfad = (x) => { try { return pruefeAdresse(x).art === 'pfad'; } catch { return false; } };
// „Was muss das Teilprojekt wissen?“ und „Links für das Teilprojekt“. Abgewählt bleibt zu sehen, was schon dasteht.
export function teilangaben(d, e, zustand, tun) {
  if (artVon(d) !== 'haupt') return null;
  const id = e.eintrag_id;
  const gewaehlt = !!teilprojektVon(d, id);
  const text = zusatzMit(d, id).teil_text;
  return [gewaehlt && !geltendeAbgabe(d, id) && imBauauftrag(d, id) ? el('div', { id: 'imbauauftrag' }, gelbhinweis(T('steckt-im-bauauftrag'))) : null, abgabehinweise(d, id), e.art === 'aufgabe' && (gewaehlt || String(text || '').trim()) ? textfeld(T('was-muss-teilprojekt-wissen'), text, (x) => tun.setzeFeld(id, 'teil_text', x), { id: 'teiltext', placeholder: T('was-muss-teilprojekt-beispiel') }) : null, linkbereich(d, e, gewaehlt, tun)];
}

// ---------- Einzelheiten im Teilprojekt ----------

// Ein Link vom Hauptprojekt: Name und immer die ganze Adresse. Jede geht noch einmal durch dieselbe Prüfung. Ein Dateipfad aus einer fremden Datei ist kein Link.
export function fremderLink(l, tun) {
  let ziel = null;
  try { ziel = pruefeAdresse(l.adresse); } catch { /* bleibt Text */ }
  const zeile = anhangzeile({ typ: 'link', name: l.name || l.adresse, adresse: l.adresse }, tun);
  for (const k of [...zeile.querySelectorAll('.rahmenrot')]) k.remove();
  if (!ziel || ziel.art === 'pfad') for (const a of [...zeile.querySelectorAll('a')]) a.remove();
  return zeile;
}
export const fremdeLinks = (links, tun, ueberschrift = true) => (links && links.length ? el('div', { klasse: 'feld' }, ueberschrift ? el('b', {}, T('links-vom-hauptprojekt')) : null, el('ul', { klasse: 'anhaenge' }, links.map((l) => fremderLink(l, tun)))) : null);
export const festerText = (name, text) => (String(text || '').trim() ? el('div', { klasse: 'feld fest' }, el('b', {}, name), el('div', { klasse: 'fliess' }, text)) : null);
