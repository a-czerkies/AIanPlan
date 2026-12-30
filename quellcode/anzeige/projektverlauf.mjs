// Der Projektverlauf: was wann entschieden, geändert, verworfen oder ausgegeben wurde, und warum.
import { satzansehen } from './pmquelle.mjs';
import { N, T, jeSprache, W } from '../logik/sprache.mjs';
import { el, knopf, symbol } from './bau.mjs';
import { fuehrtZu } from './ziel.mjs';
import { testbildreihe } from './runde.mjs';
import { laufendeEtappe } from '../logik/plan.mjs';
import { reiterZu } from '../logik/eintraege.mjs';
import { kurzerTag, tagMitJahr } from '../logik/ideen.mjs';
import { terminName } from '../logik/termine.mjs';
import { teileImVerlauf } from '../logik/teilereignisse.mjs';
import { VERLAUFSFILTER, verlaufanzeige, verlaufszeilen } from '../logik/verlauf.mjs';

const zweistellig = (n) => String(n).padStart(2, '0');
const tagSchluessel = (d) => d.getFullYear() + '-' + zweistellig(d.getMonth() + 1) + '-' + zweistellig(d.getDate());
const LINKNAME = jeSprache(() => ({ aenderung: T('zur-aenderung-2'), ansicht: T('zum-entwurf'), etappe: T('zur-etappe'), idee: T('zur-idee'), aufgabe: T('zur-aufgabe') }));

function tagname(zeit) {
  if (!zeit) return T('ohne-datum');
  const d = new Date(zeit);
  const heute = new Date();
  const gestern = new Date(heute.getFullYear(), heute.getMonth(), heute.getDate() - 1);
  const kurz = kurzerTag(d);
  const s = tagSchluessel(d);
  return s === tagSchluessel(heute) ? T('heute-3', kurz) : s === tagSchluessel(gestern) ? T('gestern', kurz) : tagMitJahr(d);
}

// Zeigt, wo das gesuchte Wort steht. Der Text bleibt Text.
function markiert(text, worte) {
  if (!worte.length || !text) return text;
  const muster = new RegExp('(' + worte.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')', 'gi');
  return String(text).split(muster).filter(Boolean).map((x) => (worte.some((w) => x.toLocaleLowerCase('de') === w) ? el('mark', {}, x) : x));
}
const suchworte = (zustand) => (zustand.verlaufssuche || '').trim().toLocaleLowerCase('de').split(/\s+/).filter(Boolean);

const trifft = (text, worte) => worte.some((w) => text.toLocaleLowerCase('de').includes(w));

// Zugeklappt. Findet die Suche etwas darin, steht er offen da, sonst wäre der Treffer nicht zu sehen.
function altertext(z, titel, tun, worte) {
  const d = new Date(z.zeit);
  const wann = z.zeit ? tagMitJahr(d) + ', ' + zweistellig(d.getHours()) + ':' + zweistellig(d.getMinutes()) : T('ohne-datum');
  return el('details', { klasse: 'altertext', id: 'alt-' + z.id, open: trifft(z.alt, worte) || null }, el('summary', { 'aria-label': T('alten-text-ansehen') + ': ' + titel }, T('alten-text-ansehen')),
    el('p', { klasse: 'klein' }, T('so-stand-es-bis', wann)), el('p', { klasse: 'altertextinhalt' }, markiert(z.alt, worte)), knopf(T('text-kopieren'), () => tun.kopiere(z.alt), 'hoch', { 'aria-label': T('text-kopieren') + ': ' + titel }));
}

function verlaufzeile(daten, z, tun, worte) {
  const etappe = z.titel === 'Plan freigegeben' ? laufendeEtappe(daten) : null;
  const d = z.zeit ? new Date(z.zeit) : null;
  const e = z.eintrag;
  const x = verlaufanzeige(daten, z);
  const { titel } = x;
  const klein = (text) => (text ? el('p', { klasse: 'klein' }, markiert(text, worte)) : null);
  return el('li', { klasse: 'eintragszeile verlaufkarte', id: 'verlauf-' + z.id },
    el('span', { klasse: 'verlaufzeit' }, d && !(z.selbst && d.getHours() === 12 && !d.getMinutes() && !d.getSeconds()) ? zweistellig(d.getHours()) + ':' + zweistellig(d.getMinutes()) : ''),
    el('span', { klasse: 'schild' + (z.art === 'Entschieden' ? ' gutschild' : '') }, x.schild), x.selbst ? el('span', { klasse: 'schild selbstschild' }, x.selbst) : null,
    el('div', { klasse: 'verlauftext' }, el('b', {}, markiert(titel, worte)), x.text ? el('p', {}, markiert(x.text, worte)) : null, z.alt ? altertext(z, titel, tun, worte) : null, x.wer ? el('p', {}, markiert(x.wer, worte)) : null, klein(x.termin), klein(x.fundstelle), satzansehen(x.satz, z.titel, trifft(x.satz, worte)),
      klein(x.andere), x.grund ? el('p', {}, markiert(x.grund, worte)) : null, testbildreihe(z.bilder || [], tun)),
    el('div', { klasse: 'reihe eng' }, e ? knopf(e.art === 'vorgabe' ? T('zu', N(e)) : LINKNAME[e.art] || T('zu', W(reiterZu(e.art))), () => tun.zeigeEintrag(e.eintrag_id), '', { ...fuehrtZu('eintrag', e.eintrag_id), 'aria-label': T('zu', N(e)) }) : null,
        !e && etappe ? knopf(T('zur-etappe'), () => tun.geheZiel('etappe', etappe.eintrag_id), '', { ...fuehrtZu('etappe', etappe.eintrag_id), 'aria-label': T('zu', N(etappe)) }) : null,
        z.frage || (z.entscheidung && z.art === 'Entschieden') ? knopf(T('wieder-oeffnen-3'), () => tun.oeffneFrage(z), '', { 'aria-label': T('wieder-oeffnen-4', titel) }) : null,
        z.entscheidung && z.art === 'Im Archiv' ? knopf(T('zurueckholen-und'), () => tun.holeAlteFrage(z.entscheidung), '', { 'aria-label': T('zurueckholen-und-2', titel) }) : null,
        z.selbst ? [z.termin ? knopf(T('zum-termin'), () => tun.zeigeEintrag(z.termin.eintrag_id), '', { 'aria-label': T('zum-termin') + ': ' + terminName(daten, z.termin) }) : null, knopf(T('aendern-kurz'), () => tun.entscheidungAendern(z.id), '', { id: 'entscheidungaendern-' + z.id, 'aria-label': T('aendern-kurz') + ': ' + titel }), knopf(T('loeschen'), () => tun.entscheidungLoeschen(z.id), 'rahmenrot', { 'aria-label': T('loeschen-2', titel) })] : null,
        z.bilder || z.selbst ? null : knopf(z.grund ? T('grund-aendern') : T('grund-3'), () => tun.verlaufsgrund(z), '', { id: 'grundknopf-' + z.id, 'aria-label': (z.grund ? T('grund-aendern-2') : T('grund-ergaenzen')) + titel })));
}

// Liste und Zahl der Treffer. Beim Tippen werden nur sie erneuert.
function trefferzeile(p, zustand) {
  const worte = suchworte(zustand);
  const zeilen = verlaufszeilen(p.daten, zustand.verlaufsfilter || 'alles', zustand.verlaufssuche);
  return el('p', { klasse: 'neben', role: 'status', id: 'verlaufstreffer', hidden: !worte.length }, worte.length ? T('verlauf-treffer-fuer', zeilen.length === 1 ? T('1-treffer') : T('n-treffer', zeilen.length), zustand.verlaufssuche.trim()) : '');
}
function verlaufsliste(p, zustand, tun) {
  const filter = zustand.verlaufsfilter || 'alles';
  const worte = suchworte(zustand);
  const zeilen = verlaufszeilen(p.daten, filter, zustand.verlaufssuche);
  const tage = [];
  for (const z of zeilen) { const t = tagname(z.zeit); if (!tage.length || tage.at(-1).t !== t) tage.push({ t, zeilen: [] }); tage.at(-1).zeilen.push(z); }
  const leer = worte.length ? T('nichts-gefunden') : filter === 'alles' ? T('hier-steht-noch-nichts') : T('dazu-gibt-es-noch-keine');
  return el('div', { klasse: 'stapel', id: 'verlaufsliste' }, zeilen.length ? tage.map((t) => el('section', { klasse: 'verlauftag', 'aria-label': t.t }, el('h2', {}, t.t), el('ul', { klasse: 'anhaenge' }, t.zeilen.map((z) => verlaufzeile(p.daten, z, tun, worte)))))
      : el('div', {}, worte.length ? null : el('p', { klasse: 'gross' }, leer), worte.length ? null : filter === 'alles' ? knopf(T('zu-den-vorgaben'), () => tun.zeigeReiter('Vorgaben'), 'blau') : knopf(T('alles-zeigen'), () => tun.setzeVerlaufsfilter('alles'), 'rahmen')));
}
export const frischVerlauf = (p, zustand, tun) => [['#verlaufstreffer', trefferzeile(p, zustand)], ['#verlaufsliste', verlaufsliste(p, zustand, tun)]];

// Im Hauptprojekt: alles zu einem Teilprojekt beisammen
function verlaufsteilwahl(daten, filter, tun) {
  const teile = teileImVerlauf(daten);
  return teile.length ? el('div', { klasse: 'umschalter', id: 'verlaufsteile', role: 'group', 'aria-label': T('teilprojekte-seite') }, teile.map((t) => el('button', { type: 'button', id: 'verlaufsfilter-teil-' + t.id, 'aria-pressed': String(filter === 'teil:' + t.id), beiClick: () => tun.setzeVerlaufsfilter(filter === 'teil:' + t.id ? 'alles' : 'teil:' + t.id) }, t.name))) : null;
}
export function ansichtProjektverlauf(p, zustand, tun) {
  const filter = zustand.verlaufsfilter || 'alles';
  const setze = (wort) => { weg.hidden = !wort; tun.sucheImVerlauf(wort); };
  const leere = () => { feld.value = ''; setze(''); feld.focus(); };
  const feld = el('input', { type: 'text', id: 'verlaufssuche', placeholder: T('im-verlauf-suchen'), 'aria-label': T('im-verlauf-suchen'), 'aria-controls': 'verlaufsliste', maxlength: 200, autocomplete: 'off', value: zustand.verlaufssuche || '', beiInput: () => setze(feld.value), beiKeydown: (e) => { if (e.key === 'Escape' && feld.value) { e.preventDefault(); leere(); } } });
  const weg = el('button', { type: 'button', id: 'verlaufssucheweg', 'aria-label': T('suche-leeren'), hidden: !feld.value, beiClick: leere }, '✕');
  return el('main', { klasse: 'mitte ablaufseite verlaufseite' }, el('h1', { id: 'verlauftitel', tabindex: '-1' }, T('projektverlauf')), el('p', { klasse: 'neben' }, T('was-wann-entschieden')),
    el('section', { klasse: 'karte stapel verlaufkopf', 'aria-label': T('suchen') }, el('div', { klasse: 'reihe eng' }, el('div', { klasse: 'listensuche verlaufssuche', role: 'search' }, symbol('lupe', 19), feld, weg), knopf('+ ' + T('entscheidung-festhalten'), () => tun.entscheidungFesthalten(), 'hoch', { id: 'entscheidungneu' })),
      el('div', { klasse: 'umschalter', role: 'group', 'aria-label': T('welche-zeilen') }, Object.entries(VERLAUFSFILTER).map(([w, n]) => el('button', { type: 'button', id: 'verlaufsfilter-' + w, 'aria-pressed': String(filter === w), beiClick: () => tun.setzeVerlaufsfilter(w) }, W(n)))), verlaufsteilwahl(p.daten, filter, tun), trefferzeile(p, zustand)),
    verlaufsliste(p, zustand, tun));
}
