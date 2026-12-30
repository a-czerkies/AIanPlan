// Der Projekttyp: „Anwendung bauen“ oder „Projektmanagement“. Zeichen, Schild, die Kacheln bei „Neues Projekt“ und die Felder für den eigenen Namen.
import { T } from '../logik/sprache.mjs';
import { el, knopf, strichbild } from './bau.mjs';

export const TYPEN = ['anwendung', 'projektmanagement'];
const TYPBILD = { anwendung: ['M14.6 6.4a4.6 4.6 0 0 0-6 6L3 18v3h3l5.6-5.6a4.6 4.6 0 0 0 6-6L14.5 12.5 11.5 9.5z'], projektmanagement: ['M12 3v18M8.5 21h7M12 4.5h6.5l2.5 2.5-2.5 2.5H12zM12 11H5.5L3 13.5 5.5 16H12z'] };
export const typName = (typ) => (typ === 'projektmanagement' ? T('typ-projektmanagement') : T('typ-anwendung'));
const typWas = (typ) => (typ === 'projektmanagement' ? T('typ-projektmanagement-was') : T('typ-anwendung-was'));
export const typVon = (projekt) => (projekt.projekttyp === 'projektmanagement' ? 'projektmanagement' : 'anwendung');
// Kleines Schild mit Zeichen und Name, in der Projektliste und im Menü beim Projektnamen
export const typschild = (projekt) => { const typ = typVon(projekt); return el('span', { klasse: 'schild typschild typ-' + typ }, strichbild(16, TYPBILD[typ]), typName(typ)); };

// wert(): was gewählt ist, leer = noch nichts. setze: eine Kachel von außen wählen
export function typkacheln(wert, bei) {
  const fehler = el('div', { klasse: 'fehlertext', id: 'typfehler', role: 'alert' });
  let jetzt = wert || '';
  const haken = TYPEN.map(() => el('b', { klasse: 'typhaken' }, '✓ ' + T('ausgewaehlt')));
  const knoepfe = TYPEN.map((typ, i) => el('button', { type: 'button', klasse: 'typkachel typ-' + typ, id: 'typ-' + typ, beiClick: () => { jetzt = typ; zeige(); bei(typ); } },
    el('span', { klasse: 'typzeichen' }, strichbild(26, TYPBILD[typ])), el('b', { klasse: 'typname' }, typName(typ)), el('span', {}, typWas(typ)), haken[i]));
  const zeige = () => { fehler.textContent = ''; TYPEN.forEach((typ, i) => { knoepfe[i].setAttribute('aria-pressed', String(typ === jetzt)); haken[i].hidden = typ !== jetzt; }); };
  zeige();
  return { wert: () => jetzt, melde: () => { fehler.textContent = T('sag-worum-es-geht'); knoepfe[0].focus(); },
    kasten: el('section', { klasse: 'karte', id: 'worumgehtes', 'aria-label': T('worum-geht-es') }, el('b', {}, T('worum-geht-es')), el('div', { klasse: 'typkacheln' }, knoepfe), el('p', { klasse: 'neben' }, T('typ-steht-fest')), fehler) };
}

// Vorname, Nachname und Kürzel, alles freiwillig
export function ichfelder(ich = {}) {
  const feld = (id, name, platz) => { const f = el('input', { type: 'text', id, autocomplete: 'off', placeholder: platz, value: ich[id.slice(4)] || '' }); return [f, el('label', { klasse: 'feld' }, el('b', {}, name), f)]; };
  const [v, vf] = feld('ich-vorname', T('vorname'), T('zum-beispiel-petra'));
  const [n, nf] = feld('ich-nachname', T('nachname'), T('zum-beispiel-mueller'));
  const [k, kf] = feld('ich-kuerzel', T('kuerzel'), 'PM');
  return { werte: () => ({ vorname: v.value, nachname: n.value, kuerzel: k.value }), felder: [el('div', { klasse: 'ichfelder' }, vf, nf, kf), el('p', { klasse: 'neben' }, T('so-erkennt-die-ki-dich'))] };
}

// Aus dem Menü beim Projektnamen. Liefert die drei Angaben oder null.
export const ichdialog = (projekt) => new Promise((gut) => {
  let wert = null;
  const f = ichfelder({ vorname: projekt.ich_vorname, nachname: projekt.ich_nachname, kuerzel: projekt.ich_kuerzel });
  const d = el('dialog', { 'aria-labelledby': 'dialogtitel' }, el('h2', { id: 'dialogtitel' }, T('wie-heisst-du-im-projekt')), el('form', { klasse: 'stapel', novalidate: true, beiSubmit: (e) => { e.preventDefault(); wert = f.werte(); d.close(); } }, f.felder,
    el('div', { klasse: 'reihe' }, el('button', { type: 'submit', klasse: 'knopf blau', id: 'ichspeichern' }, T('speichern')), knopf(T('abbrechen'), () => d.close()))));
  d.addEventListener('close', () => { d.remove(); gut(wert); });
  document.body.append(d);
  d.showModal();
});
