// „Nicht sicher? Frag die KI“: Die KI hilft, eine einzelne Änderung klar zu beschreiben. Sie baut nichts. Reine Logik.
import { N, T } from './sprache.mjs';
import { eintragMit, istAbgeschlossen, setzeFeld, setzeTitel, zusatzMit } from './eintraege.mjs';
import { bautKi, rolleVon, textVon, vorgabenListe, zeitstempel } from './projekt.mjs';
import { aenderungAbschnitt, alsAbschnitt, eineZeile, fuelle, inOrdner, sammleDateien } from './paket.mjs';
import { alsDateiteil, dateiplan } from './pruefung.mjs';
import { jetztDu } from './bauprompt.mjs';
import { fuerDenChat } from './rueckgabe.mjs';
import { merkeVerlauf } from './verlauf.mjs';
import { vorlage } from './vorlagen_paket.mjs';
import { ausgegebenIn } from './lesbar.mjs';

export const FORMULIERFELDER = ['titel', 'ist', 'soll', 'wo'];

// Nur solange sie offen ist und nicht schon in einem Prompt steckt, auf dessen Antwort die App wartet.
export function laesstSichFormulieren(daten, id) {
  const e = eintragMit(daten, id);
  if (!e || e.art !== 'aenderung' || e.ablage !== 'aktiv' || istAbgeschlossen(daten, e) || !bautKi(daten)) return false;
  if (daten.RUNDE.some((r) => !r.eingespielt_am && ausgegebenIn(r).some((x) => x.id === id))) return false;
  const v = daten.VERSION.find((x) => x.version_id === zusatzMit(daten, id).version_id);
  return !v || v.typ !== 'Änderungspaket';
}

// Der Prompt enthält das Ziel des Projekts und nur diese eine Änderung samt ihren Dateien.
export async function baueFormulierung(daten, anhaenge, macheBild, id) {
  const e = eintragMit(daten, id);
  const ziel = vorgabenListe(daten).find((x) => rolleVon(x.vorgabe) === 'ziel');
  const { bilder, fehlend, dazuVon } = await sammleDateien(daten, anhaenge, inOrdner(dateiplan(daten, [{ eintrag: e, nummer: null, vorne: T('aenderung-2', '01', alsDateiteil(N(e))) }])), macheBild);
  const text = aenderungAbschnitt(daten, { eintrag: e, aenderung: { ...zusatzMit(daten, id), etappe_id: null, prioritaet: null, faellig_am: null, betrifft: [] }, schon: '' }, '### ', dazuVon(id), false);
  const mehr = textVon(daten, id);
  const prompt = fuelle(vorlage('VORLAGE_FORMULIEREN'), { Projektname: eineZeile(daten.PROJEKT[0].name), Ziel: (ziel && alsAbschnitt(textVon(daten, ziel.eintrag.eintrag_id))) || T('nicht-angegeben-klein'), Aenderung: [text, eineZeile(mehr) ? alsAbschnitt(mehr) : ''].filter(Boolean).join('\n\n'), JetztDu: jetztDu(T('danach-formulieren')) });
  const name = T('formulierung-datei', alsDateiteil(N(e)));
  return { ...fuerDenChat(prompt.replace(/\n{3,}/g, '\n\n').trimEnd() + '\n', bilder, name), name, fehlt: fehlend.map((p) => p.name) };
}

// Nur eine eigene Zeile zählt. Nennt die KI den Block in einem Satz, ist das kein Anfang.
const FORMKOPF = /^[\s#*_>`-]*COCKPIT-(?:FORMULIERUNG|WORDING)(?:\s+\d+)?[\s*_`]*$/i;
const FORMSCHLUSS = /^[\s#*_>`-]*(?:ENDE\s+DER\s+FORMULIERUNG|END\s+OF\s+(?:THE\s+)?WORDING)/i;
const FORMNAMEN = { titel: 'was soll anders werden|what should change', ist: 'wie ist es jetzt|what is it like now', soll: 'wie soll es sein|what should it be like', wo: 'wo ist das|where is that' };
const FORMZEILEN = Object.entries(FORMNAMEN).map(([feld, x]) => [feld, new RegExp('^[\\s>*_#-]*(?:' + x + ')\\s*\\??[*_\\s]*:[*_]*\\s*(.*)$', 'i')]);
const FORMLEER = /^(?:[-–—.…]+|unbekannt|unknown|nicht angegeben|not specified|keine angabe)\.?$/i;

const zeilenAus = (roh) => String(roh || '').replace(/\r/g, '').split('\n');
// Auch eine Antwort, der nur die erste Zeile fehlt, ist als Formulierung zu erkennen.
export const hatFormulierung = (text) => zeilenAus(text).some((z) => FORMKOPF.test(z) || FORMSCHLUSS.test(z));
// Woran eine Antwort scheitert: 'kopf' ohne Kopfzeile, 'schluss' ohne Schlusszeile, sonst null. Es zählt der letzte Block.
export function formulierungFehlt(roh) {
  const zeilen = zeilenAus(roh);
  const kopf = zeilen.findLastIndex((z) => FORMKOPF.test(z));
  return kopf < 0 ? 'kopf' : zeilen.slice(kopf + 1).some((z) => FORMSCHLUSS.test(z)) ? null : 'schluss';
}

// Liefert { titel, ist, soll, wo } mit allem, was im Block steht, sonst null. Was rundherum steht, zählt nicht. Ohne Kopf- oder Schlusszeile wird nichts übernommen.
export function deuteFormulierung(roh) {
  if (formulierungFehlt(roh)) return null;
  const zeilen = zeilenAus(roh);
  const block = zeilen.slice(zeilen.findLastIndex((z) => FORMKOPF.test(z)) + 1);
  const werte = {};
  let jetzt = null;
  for (const z of block.slice(0, block.findIndex((x) => FORMSCHLUSS.test(x)))) {
    if (/^\s*```/.test(z)) continue;
    const treffer = FORMZEILEN.map(([feld, m]) => [feld, z.match(m)]).find(([, m]) => m);
    if (treffer) { [jetzt] = treffer; werte[jetzt] = [treffer[1][1]]; } else if (jetzt) werte[jetzt].push(z);
  }
  const fertig = FORMULIERFELDER.map((f) => [f, (werte[f] || []).join('\n').trim()]).filter(([, x]) => x && !FORMLEER.test(x)).map(([f, x]) => [f, f === 'titel' ? eineZeile(x) : x]);
  return fertig.length ? Object.fromEntries(fertig) : null;
}

export const jetzigeFormulierung = (daten, id) => { const z = zusatzMit(daten, id); return { titel: (eintragMit(daten, id) || {}).titel || '', ist: z.ist || '', soll: z.soll || '', wo: z.wo || '' }; };

// Übernimmt den Vorschlag. Was darin fehlt, bleibt, wie es war. Der Projektverlauf nennt den Text von vorher.
export function uebernimmFormulierung(daten, id, vorschlag, selbst = false, jetzt = zeitstempel()) {
  const vorher = jetzigeFormulierung(daten, id);
  const anders = FORMULIERFELDER.filter((f) => String(vorschlag[f] || '').trim() && String(vorschlag[f]).trim() !== vorher[f]);
  if (!anders.length) return false;
  for (const f of anders) if (f === 'titel') setzeTitel(daten, id, vorschlag.titel, jetzt); else setzeFeld(daten, id, f, String(vorschlag[f]).trim(), jetzt);
  merkeVerlauf(daten, 'Geändert', 'Vorschlag zu „' + vorher.titel + '“ ' + (selbst ? 'selbst angepasst' : 'genommen'), { eintrag_id: id, text: 'Vorher: ' + anders.map((f) => vorher[f]).filter(Boolean).join(' / ') }, jetzt);
  return true;
}
