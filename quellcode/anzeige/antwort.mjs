// „Antwort der KI einfügen“: ein Feld für jeden Block, den die KI der App gibt. Die App erkennt selbst, was es ist.
import { T } from '../logik/sprache.mjs';
import { el, knopf } from './bau.mjs';
import { antwortkasten, codeStattBericht, eigenerPrompt, feldLeer, fuerKi, passtNicht } from './uebergabe.mjs';
import { spaeterBericht } from '../logik/etappenbericht.mjs';
import { berichtLage, rundenergebnis, rundeOhneWarnung, rundenschluessel, spaeteKarte } from './runde.mjs';
import { altePruefantwort } from './pruefung.mjs';
import { istNurCode } from '../logik/codedatei.mjs';
import { ohneEigenenPrompt } from '../logik/mitgabe.mjs';
import { alteAntwortrunde, deuteAntwort, wartetPruefung } from '../logik/pruefung.mjs';
import { deuteBericht, deutePlan, laufendeEtappe } from '../logik/plan.mjs';
import { testkreis, wartendeBaurunde } from '../logik/schleife.mjs';
import { eintragMit } from '../logik/eintraege.mjs';
import { formulierungsfehler } from './formulieren.mjs';
import { deuteFormulierung, formulierungFehlt, hatFormulierung, laesstSichFormulieren } from '../logik/formulieren.mjs';

const schluesselFuer = (d, r) => (r.art === 'plan' || (r.art === 'etappe' && !r.prompt) ? 'paket' : r.art === 'sammelprüfung' ? 'sammel:' + r.nummer : rundenschluessel(d, eintragMit(d, r.etappe_id)));
// Die Runden, auf deren Antwort die App wartet: die der laufenden Etappe zuerst
function wartende(d) {
  const erste = wartendeBaurunde(d);
  return [...new Set([erste, ...d.RUNDE.filter((r) => !r.eingespielt_am)])].filter((r) => r && (r.art !== 'etappe' || r === erste));
}

// Auf welche Änderung ein Block „Formulierung“ passt: die, deren Prompt zuletzt geholt wurde
const formulierungZu = (d, zustand) => (Object.entries(zustand.uebergabe.arten).filter(([k, x]) => k.startsWith('formulieren:') && x.nr > 1 && laesstSichFormulieren(d, k.split(':')[1])).sort((a, b) => String(b[1].wann).localeCompare(String(a[1].wann)))[0] || [''])[0].split(':')[1];

// Liefert { art, runde, fuer, etappe, grund }. art: leer, eigener, runde, plan, pruefung, bericht, alt, spaet, nicht
export function antwortLage(d, zustand) {
  const { eigener, text } = ohneEigenenPrompt(zustand.roh2.runde || '');
  if (!text.trim() && !eigener) return { art: 'leer' };
  if (eigener) return { art: 'eigener' };
  if (hatFormulierung(text)) { const id = formulierungZu(d, zustand); return !id ? { art: 'nicht', grund: 'nichts wartet' } : deuteFormulierung(text) ? { art: 'formulierung', id, text } : { art: 'nicht', grund: 'formulierung', id, fehler: formulierungFehlt(text) || 'nicht' }; }
  const runden = wartende(d).map((runde) => ({ runde, fuer: schluesselFuer(d, runde), lage: berichtLage(d, runde, zustand) }));
  const gut = runden.find((x) => ['gut', 'plan', 'teils', 'stumm'].includes(x.lage.art));
  if (gut) return { art: 'runde', ...gut };
  const spaet = spaeterBericht(d, text);
  if (spaet) return { art: 'spaet', spaet };
  // Der Kopf sagt, was es ist. Fehlt er, entscheidet der Inhalt.
  const kopf = (muster) => muster.test(text);
  const [plan, pruefung, test, bau] = [/COCKPIT-PLAN/i, /COCKPIT-(?:ANTWORT|ANSWER)/i, /COCKPIT-(?:TESTBERICHT|TEST-REPORT)/i, /COCKPIT-(?:ETAPPENBERICHT|STAGE-REPORT|AENDERUNGSPRUEFUNG|ÄNDERUNGSPRÜFUNG|CHANGE-CHECK)/i].map(kopf);
  const offen = !plan && !pruefung && !test && !bau;
  const e = laufendeEtappe(d);
  // Im Schnellmodus kann der Testbericht zu jeder seiner Etappen gehören.
  if (e && (test || offen)) { const da = testkreis(d, e.eintrag_id).map((id) => ({ id, b: deuteBericht(d, text, id) })); const x = da.find((y) => y.b.zahl) || da.find((y) => y.b.gruende); if (x) return { art: 'bericht', etappe: x.id, text }; }
  if (pruefung || offen) { const a = deuteAntwort(d, text, {}); const alt = wartetPruefung(d) ? alteAntwortrunde(d, a, text) : 0; if (alt) return { art: 'alt', nummer: alt }; if (a.erkannt && (a.pruefung || a.ende)) return { art: 'pruefung', text }; }
  if (plan || offen) { const q = deutePlan(d, text); if (q.zahl || q.fragen.some((y) => !y.schon)) return { art: 'plan', text, hinweise: q.hinweise }; }
  if (runden.length && (bau || offen)) return { art: 'runde', ...runden[0] };
  return { art: 'nicht', grund: bau || (offen && !runden.length) ? 'nichts wartet' : 'unbekannt' };
}

export function antwortergebnis(d, zustand, tun) {
  const l = antwortLage(d, zustand);
  if (l.art === 'runde') return el('div', { id: 'antwortergebnis' }, rundenergebnis(d, l.runde, l.fuer, zustand, tun));
  if (l.art === 'spaet') return el('div', { id: 'antwortergebnis' }, spaeteKarte(d, l.spaet, tun));
  if (l.art === 'alt') return el('div', { id: 'antwortergebnis' }, altePruefantwort(l.nummer, zustand, tun, () => tun.rohdatei('runde')));
  const erkannt = { plan: T('das-ist-ein-plan'), pruefung: T('das-ist-eine-pruefantwort'), bericht: T('das-ist-ein-testbericht'), formulierung: T('das-ist-eine-formulierung') }[l.art];
  return el('div', { id: 'antwortergebnis' }, l.art === 'leer' ? (zustand.rundeLeer ? feldLeer() : null) : l.art === 'eigener' ? eigenerPrompt() : erkannt ? el('p', { role: 'status', id: 'antwortart' }, el('b', {}, erkannt), ' ', T('noch-ist-nichts-uebernommen'))
    : l.grund === 'formulierung' ? formulierungsfehler(l.fehler, l.id, zustand, tun) : istNurCode(zustand.roh2.runde) ? codeStattBericht() : l.grund === 'nichts wartet' ? el('div', { klasse: 'karte offenkarte', role: 'status', id: 'nichtswartet' }, el('b', {}, T('es-wartet-keine-antwort'))) : passtNicht(T('keine-antwort-im-format'), fuerKi(zustand, 'paket', () => T('gib-antwort-noch-einmal')), tun));
}

export function antwortfeld(d, zustand, tun) {
  const feld = el('textarea', { id: 'runderoh', klasse: 'rohtext', 'aria-label': T('antwort-der-ki'), placeholder: T('hier-hineinklicken-lang'), beiInput: () => { zustand.rundeLeer = false; tun.setzeRoh('runde', feld.value); } });
  feld.value = zustand.roh2.runde || '';
  const los = knopf(T('einfuegen-und-weiter'), () => { zustand.roh2.runde = feld.value; tun.nimmAntwort(); }, 'blau hoch', { id: 'rundedurch' });
  // Plan, Prüfantwort und Testbericht gehen auf ihre eigene Seite. Ob es dort von selbst weitergeht, entscheidet nimmAntwort.
  const weiter = () => { zustand.roh2.runde = feld.value; const l = antwortLage(d, zustand); if (['plan', 'pruefung', 'bericht', 'formulierung'].includes(l.art) || (l.art === 'runde' && rundeOhneWarnung(l.lage))) tun.nimmAntwort(true); };
  return el('section', { klasse: 'karte danachkasten blockkasten', 'aria-labelledby': 'danachtitel' }, el('h2', { id: 'danachtitel', tabindex: '-1' }, T('fueg-den-block-hier')), antwortkasten({ schluessel: 'antwort', feld, ergebnis: antwortergebnis(d, zustand, tun), los, waehle: (f) => tun.rohdatei('runde', f), weiter, frei: true }, zustand, tun));
}
