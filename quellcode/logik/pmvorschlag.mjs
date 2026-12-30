// Was die KI in Unterlagen gefunden hat: einlesen, einzeln übernehmen, verwerfen und zurücknehmen. Reine Logik.
// Übernommen wird nur, was der Nutzer einzeln bestätigt. Jede Entscheidung merkt sich ihren Rückweg, auch nach dem Schließen der App.
import { N, T, W } from './sprache.mjs';
import { DATENTABELLEN } from './datenmodell.mjs';
import { eintragMit, legeAb, neuerEintrag, neuerPunkt, partnerVon, setzeFeld, setzeStatus, setzeTitel, statusListe, zusatzMit } from './eintraege.mjs';
import { beantworte } from './durchgang.mjs';
import { heuteTag } from './heute.mjs';
import { ichPerson, merkeSchreibweise, neuePerson, personHeisst, personMit, setzeIch, vielleichtPerson } from './personen.mjs';
import { etappenVon, neuerTest, neuesErgebnis } from './plan.mjs';
import { rolleVon, neueKennung, setzeText, textVon, vorgabenListe, zeitstempel } from './projekt.mjs';
import { schliesseEtappe } from './pmplan.mjs';
import { istTagwert, neuerTermin, schliesseTermin, tagWort, verknuepfeTermin } from './termine.mjs';
import { merkeVerlauf, neueEntscheidung } from './verlauf.mjs';
import { datumAus, istEigenerPrompt, liesPm, quelleZu, uhrzeitAus, werAus } from './pmformat.mjs';
import { KENNBUCHSTABE, pmWerte } from './pmstand.mjs';
import { wartenderAbgleich } from './pmprompts.mjs';
import { istFundliste, istSuchprompt } from './fundliste.mjs';
import { quelleHeisst } from './quellen.mjs';
import { quellenAusAntwort, wegVonAbgleich } from './unterlagensuche.mjs';
import { istFestesFeld, teilMitName, teilprojektVon, vomHauptprojekt } from './zuordnung.mjs';
import { setzeTeilprojekt } from './abgabe.mjs';
import { kennungDer, unterlagenDer, vorschlagLesbar } from './lesbar.mjs';

export const FUNDARTEN = ['widerspruch', 'person', 'vorgabe', 'aufgabe', 'termin', 'etappe', 'entscheidung', 'frage'];
const glattWort = (x) => String(x ?? '').trim().replace(/\s+/g, ' ').toLocaleLowerCase('de');
export const vorschlaegeZu = (daten, abgleichId) => daten.VORSCHLAG.filter((v) => v.abgleich_id === abgleichId && vorschlagLesbar(v)).sort((a, b) => (a.rang || 0) - (b.rang || 0));
export const unlesbareFunde = (daten, abgleichId) => daten.VORSCHLAG.filter((v) => v.abgleich_id === abgleichId && !vorschlagLesbar(v)).length;
export const abgleichMit = (daten, id) => daten.ABGLEICH.find((a) => a.abgleich_id === id) || null;
export const vorschlagMit = (daten, id) => daten.VORSCHLAG.find((v) => v.vorschlag_id === id) || null;
// Der Abgleich, dessen Funde gerade warten, sonst der zuletzt eingelesene
export function offenerAbgleich(daten, art = null) {
  const da = daten.ABGLEICH.filter((a) => a.eingelesen_am && (!art || a.art === art)).sort((a, b) => (a.eingelesen_am < b.eingelesen_am ? 1 : -1));
  return da.find((a) => vorschlaegeZu(daten, a.abgleich_id).some((v) => !v.entschieden_am)) || da[0] || null;
}

// ---------- Einlesen ----------

// Ergebnis: { fehler } mit einem der Wörter leer, eigen, plan, unbekannt, fremd, schon, offen, oder { abgleich, gelesen }.
export function pruefePmAntwort(daten, roh, art, jetzt = new Date()) {
  if (!String(roh || '').trim()) return { fehler: 'leer' };
  if (istEigenerPrompt(roh) || istSuchprompt(roh)) return { fehler: 'eigen' };
  if (istFundliste(roh)) return { fehler: 'fundliste' };
  const gelesen = liesPm(roh, jetzt);
  if (gelesen.art === 'plan') return { fehler: 'plan', gelesen };
  if (!gelesen.erkannt) return { fehler: gelesen.kopf && gelesen.ende ? 'nichts' : 'unbekannt', gelesen };
  const mitNummer = gelesen.export ? daten.ABGLEICH.find((a) => a.nummer === gelesen.export) : null;
  if (mitNummer && mitNummer.eingelesen_am) return { fehler: 'schon', gelesen, abgleich: mitNummer };
  if (daten.ABGLEICH.some((a) => a.eingelesen_am && String(a.antwort_roh || '').trim() === String(roh).trim())) return { fehler: 'schon', gelesen };
  if (gelesen.export && !mitNummer && /^\d{4}-\d\d-\d\d-\d+$/.test(gelesen.export)) return { fehler: 'fremd', gelesen };
  const abgleich = mitNummer || wartenderAbgleich(daten, art) || wartenderAbgleich(daten, art === 'stand' ? 'neues' : 'stand');
  if (!abgleich) return { fehler: 'fremd', gelesen };
  return { ...(gelesen.ende ? {} : { fehler: 'offen' }), gelesen, abgleich };
}

export function liesPmEin(daten, abgleich, gelesen, roh, jetzt = zeitstempel()) {
  Object.assign(abgleich, { eingelesen_am: jetzt, antwort_roh: String(roh), unterlagen: gelesen.unterlagen, nicht_erkannt: gelesen.nichtErkannt, unveraendert: gelesen.unveraendert });
  if (wegVonAbgleich(abgleich) === 'zug') abgleich.suche.quellen = quellenAusAntwort(abgleich.suche.ort, gelesen.quellen, quelleHeisst);
  let rang = 0;
  for (const v of gelesen.vorschlaege) {
    const inhalt = { ...v.inhalt, quellen: v.quellen };
    const z = { vorschlag_id: neueKennung(), abgleich_id: abgleich.abgleich_id, art: v.art, rang: ++rang, titel: v.titel || v.inhalt.ziel || T('ohne-titel'), inhalt, fundstelle: quelleZu(gelesen.unterlagen, v.quellen) || v.inhalt.quelltext || null, entschieden_am: null, entscheidung: null, ergebnis_id: null };
    // Eine Kennung, die nicht hinausging, wird gezeigt und nie geraten.
    if (inhalt.ziel) { const k = kennungDer(abgleich, inhalt.ziel); if (k && k.werte) { inhalt.id = k.id; inhalt.zielart = KENNBUCHSTABE[inhalt.ziel[0]]; z.titel = k.werte.titel || z.titel; inhalt.feld = feldFuer(inhalt.zielart, inhalt.feld); } }
    if (v.inhalt.vielleicht && v.art !== 'person') { const k = kennungDer(abgleich, v.inhalt.vielleicht); if (k && KENNBUCHSTABE[v.inhalt.vielleicht[0]] === v.art) inhalt.vielleichtId = k.id; }
    daten.VORSCHLAG.push(z);
    // Steht das Neue schon da, gibt es nichts zu entscheiden.
    if (z.art === 'geaendert' && inhalt.id && gleicherWert(inhalt.feld, neuerWert(z, jetzt), wertHeute(daten, z))) { inhalt.schonDa = true; Object.assign(z, { entschieden_am: jetzt, entscheidung: 'erledigt' }); }
    if (z.art === 'person' && abgleich.art === 'neues' && !inhalt.unklar && personHeisst(daten, z.titel) && (inhalt.genannt || []).every((n) => { const p = personHeisst(daten, z.titel); const da = vielleichtPerson(daten, n); return personHeisst(daten, n) === p || (da.length === 1 && da[0] === p); })) { inhalt.schonDa = true; Object.assign(z, { entschieden_am: jetzt, entscheidung: 'erledigt' }); }
  }
  daten.PROJEKT[0].geaendert_am = jetzt;
  return abgleich;
}

// ---------- Rückweg ----------

const OHNE_RUECKWEG = new Set(['ABGLEICH', 'VORSCHLAG', 'RUNDE', 'PRUEFUNG', 'PRUEFERGEBNIS']);
const TAFELN = DATENTABELLEN.filter((t) => !OHNE_RUECKWEG.has(t.name)).map((t) => ({ name: t.name, pk: t.felder.filter((f) => /PK/.test(f.s)).map((f) => f.a) }));
const zeilenschluessel = (t, z) => t.pk.map((k) => z[k]).join('/');
const abzug = (daten) => new Map(TAFELN.map((t) => [t.name, new Map(daten[t.name].map((z) => [zeilenschluessel(t, z), JSON.stringify(z)]))]));
function unterschied(vorher, daten) {
  const rueck = [];
  for (const t of TAFELN) {
    const war = vorher.get(t.name);
    for (const z of daten[t.name]) {
      const k = zeilenschluessel(t, z);
      const alt = war.get(k);
      if (alt === undefined) { rueck.push({ t: t.name, k }); continue; }
      if (alt === JSON.stringify(z)) continue;
      const a = JSON.parse(alt);
      const felder = {};
      for (const f of new Set([...Object.keys(a), ...Object.keys(z)])) if (f !== 'geaendert_am' && JSON.stringify(a[f] ?? null) !== JSON.stringify(z[f] ?? null)) felder[f] = [a[f] ?? null, z[f] ?? null];
      if (Object.keys(felder).length) rueck.push({ t: t.name, k, felder });
    }
  }
  return rueck;
}
// Führt eine Entscheidung aus und merkt sich, was sie verändert hat.
function halteFest(daten, v, entscheidung, tu, jetzt) {
  if (!v || v.entschieden_am) return false;
  const vorher = abzug(daten);
  const ergebnis = tu ? tu() : null;
  if (tu && ergebnis === false) return false;
  const rueckweg = unterschied(vorher, daten);
  Object.assign(v, { entschieden_am: jetzt, entscheidung, ergebnis_id: (ergebnis && ergebnis.eintrag_id) || null, inhalt: { ...v.inhalt, ...(rueckweg.length ? { rueckweg } : {}) } });
  daten.PROJEKT[0].geaendert_am = jetzt;
  return true;
}
// Was der Nutzer seither selbst geändert hat, bleibt. Hängt an einem neuen Eintrag schon etwas anderes, kommt er in den Papierkorb, statt zu verschwinden.
export function nimmZurueck(daten, id, jetzt = zeitstempel()) {
  const v = vorschlagMit(daten, id);
  if (!v || !v.entschieden_am) return false;
  const rueck = (v.inhalt || {}).rueckweg || [];
  const tafel = (n) => TAFELN.find((t) => t.name === n);
  const neue = rueck.filter((r) => !r.felder);
  const neueIds = new Set(neue.filter((r) => ['EINTRAG', 'PERSON', 'RUECKFRAGE', 'VERLAUF'].includes(r.t)).map((r) => r.k));
  const neueZeile = new Set(neue.map((r) => r.t + ' ' + r.k));
  const gebraucht = (x) => TAFELN.some((t) => daten[t.name].some((z) => !neueZeile.has(t.name + ' ' + zeilenschluessel(t, z)) && Object.entries(z).some(([f, w]) => w === x && f !== 'eintrag_id' || (f === 'eintrag_id' && w === x && !t.pk.includes(f)))));
  for (const r of rueck.filter((x) => x.felder)) {
    const z = daten[r.t].find((y) => zeilenschluessel(tafel(r.t), y) === r.k);
    if (z) for (const [f, [alt, neu]] of Object.entries(r.felder)) if (JSON.stringify(z[f] ?? null) === JSON.stringify(neu)) z[f] = alt;
  }
  const bleibt = new Set();
  for (const x of neueIds) if (gebraucht(x)) bleibt.add(x);
  for (const r of neue) {
    if (['EINTRAG', 'PERSON', 'RUECKFRAGE', 'VERLAUF'].includes(r.t) ? bleibt.has(r.k) : [...bleibt].some((x) => r.k.split('/').includes(x) || daten[r.t].some((z) => zeilenschluessel(tafel(r.t), z) === r.k && z.eintrag_id === x))) continue;
    daten[r.t] = daten[r.t].filter((z) => zeilenschluessel(tafel(r.t), z) !== r.k);
  }
  for (const x of bleibt) if (eintragMit(daten, x)) legeAb(daten, x, 'papierkorb', jetzt);
  const { rueckweg, mitErledigt, daraus, ...inhalt } = v.inhalt || {};
  for (const m of mitErledigt || []) { const w = vorschlagMit(daten, m); if (w && w.entscheidung === 'erledigt') Object.assign(w, { entschieden_am: null, entscheidung: null }); }
  if (daraus) daten.VORSCHLAG = daten.VORSCHLAG.filter((w) => !daraus.includes(w.vorschlag_id) || w.entschieden_am);
  for (const f of ['antwort', 'vorher', 'offen', 'beides', 'gewaehlt', 'person', 'person_id']) if (!(f === 'person' && v.art !== 'person')) delete inhalt[f];
  Object.assign(v, { inhalt, entschieden_am: null, entscheidung: null, ergebnis_id: null });
  daten.PROJEKT[0].geaendert_am = jetzt;
  return true;
}
export const verwirfVorschlag = (daten, id, jetzt = zeitstempel()) => halteFest(daten, vorschlagMit(daten, id), 'verworfen', null, jetzt);

// ---------- Werte eines Vorschlags ----------

const geschwister = (daten, v, art) => vorschlaegeZu(daten, v.abgleich_id).filter((x) => x.art === art);
export const widerspruchZu = (daten, v, kennung) => geschwister(daten, v, 'widerspruch').find((w) => (w.inhalt || {}).kennung === kennung) || null;
// Steht „siehe W1“ mitten in einem Satz, zeigt und übernimmt die App dort die Antwort. Ohne Antwort steht „noch nicht geklärt“ da.
const mitKlaerung = (daten, v, text) => (typeof text !== 'string' ? text : text.replace(/\b(?:siehe|see)\s+(W)\s*(\d+)\b/gi, (alles, w, nr) => {
  const x = widerspruchZu(daten, v, 'W' + nr);
  if (!x) return alles;
  const antwort = x.entschieden_am && (x.inhalt.antwort || (x.inhalt.beides && x.inhalt.angaben.map((a) => a.text).join(' / ')));
  return antwort || T('noch-nicht-geklaert');
}));
const SATZFELDER = ['text', 'inhalt', 'fertig_wenn', 'grund', 'warum', 'ort'];
export const klarerFund = (daten, v) => ({ ...v, titel: mitKlaerung(daten, v, v.titel), inhalt: { ...v.inhalt, ...Object.fromEntries(SATZFELDER.filter((f) => (v.inhalt || {})[f]).map((f) => [f, mitKlaerung(daten, v, v.inhalt[f])])) } });
// Steht nach der Klärung noch die verworfene Angabe im Text oder die Kennung ohne „siehe“? Die App sagt es nur, umschreiben muss der Nutzer.
const vergleichbar = (x) => ' ' + glattWort(x).replace(/(\d)\.(?=\d{3}(?!\d))/g, '$1').replace(/\beuro\b/g, '€').replace(/\b(\d{1,2})[:.]00 uhr/g, '$1 uhr').replace(/\b0(\d) uhr/g, '$1 uhr').replace(/[^\p{L}\p{N}€:]+/gu, ' ').trim() + ' ';
const ohneKlammer = (x) => String(x || '').replace(/\([^()]*\)/g, ' ').trim() || String(x || '');
export function andereAngabe(daten, v) {
  if (['widerspruch', 'person', 'geaendert'].includes(v.art) || ['verworfen', 'erledigt'].includes(v.entscheidung)) return false;
  const texte = [v.titel, ...SATZFELDER.map((f) => (v.inhalt || {})[f])].filter((x) => typeof x === 'string');
  const roh = texte.join('\n');
  const heute = v.art === 'vorgabe' && v.ergebnis_id && eintragMit(daten, v.ergebnis_id) ? textVon(daten, v.ergebnis_id) : mitKlaerung(daten, v, roh);
  return geschwister(daten, v, 'widerspruch').some((w) => {
    const { kennung: k, antwort, angaben = [], beides } = w.inhalt;
    if (!k || !w.entschieden_am || beides) return false;
    const kennt = new RegExp('\\bW\\s*' + k.slice(1) + '\\b', 'i');
    if (kennt.test(heute)) return true;
    if (!antwort) return false;
    const genannt = kennt.test(roh);
    if (!genannt && !(v.inhalt.quellen || []).some((q) => (w.inhalt.quellen || []).includes(q) || angaben.some((a) => (a.quellen || []).includes(q)))) return false;
    // Was gilt, zählt nicht als andere Angabe, auch nicht mit einem Zusatz in Klammern.
    let text = vergleichbar(heute);
    for (const g of [antwort, ohneKlammer(antwort)].map(vergleichbar)) text = text.split(g).join(' ~ ');
    return angaben.map((a) => vergleichbar(ohneKlammer(a.text))).some((a) => a.trim() && a !== vergleichbar(ohneKlammer(antwort)) && (genannt || ((a.length > 11 || a.includes('€')) && /\d/.test(a) && !/^ [\d:]+ (uhr )?$/.test(a))) && text.includes(a));
  });
}
// Eine Angabe wie „siehe W1“ bekommt, was der Nutzer dort gesagt hat. offen: Der Widerspruch ist noch nicht geklärt.
export function pmAngabe(daten, v, feld, jetzt = new Date()) {
  const i = v.inhalt || {};
  const k = (i.siehe || {})[feld];
  if (!k) return { wert: i[feld] ?? null };
  const w = widerspruchZu(daten, v, k);
  const a = w && w.entschieden_am && w.inhalt.antwort;
  if (!a) return { wert: i[feld] ?? null, offen: k };
  const wert = ['datum', 'bis', 'von', 'am'].includes(feld) ? datumAus(a, jetzt) : feld === 'uhrzeit' ? uhrzeitAus(a) : feld === 'wer' ? personIn(daten, v, a) || werAus(a).name : a;
  return { wert: wert || (i[feld] ?? null), geklaert: k, ...(wert ? {} : { offen: k }) };
}
// Welche Person aus der Liste steht in dieser Antwort?
const personIn = (daten, v, text) => { const g = ' ' + glattWort(text).replace(/[.,;:!?]/g, ' ') + ' '; const alle = [...daten.PERSON.map((p) => p.name), ...geschwister(daten, v, 'person').filter((x) => !x.inhalt.unklar).map((x) => x.titel)]; return alle.find((n) => g.includes(' ' + glattWort(n) + ' ')) || alle.find((n) => g.includes(' ' + glattWort(n).split(' ')[0] + ' ')) || null; };
// Wer eine Aufgabe hat: der genannte Name, die Antwort auf „Wer ist das?“ oder niemand. Eine verworfene Person zählt nicht.
export function werVon(daten, v) {
  const { wert, offen } = pmAngabe(daten, v, 'wer');
  const personen = geschwister(daten, v, 'person');
  if (!wert && v.inhalt.unklar) {
    const unklar = personen.filter((p) => p.inhalt.unklar && (p.inhalt.quellen || []).some((q) => (v.inhalt.quellen || []).includes(q)));
    const eine = unklar.length === 1 ? unklar[0] : null;
    return { name: (eine && eine.inhalt.person) || null, unklar: !(eine && eine.entschieden_am) };
  }
  const p = wert && personen.find((x) => !x.inhalt.unklar && glattWort(x.titel) === glattWort(wert));
  if (p && p.entscheidung === 'verworfen' && !personHeisst(daten, wert)) return { name: null, verworfen: wert };
  return { name: (p && p.inhalt.person) || wert || null, offen };
}
// Personenkennung zu einem Namen. Unbekannte Namen legt die App an, der Nutzer hat sie mit der Aufgabe gesehen und bestätigt.
function personenkennung(daten, name, fundstelle, jetzt) {
  if (!name) return null;
  const genau = personHeisst(daten, name);
  if (genau) return genau.person_id;
  const vielleicht = vielleichtPerson(daten, name).filter((p) => (p.schreibweisen || []).some((x) => glattWort(x) === glattWort(name)) || p.bin_ich);
  return (vielleicht.length === 1 ? vielleicht[0] : neuePerson(daten, name, { fundstelle }, jetzt)).person_id;
}
export const etappeHeisst = (daten, name) => (name && etappenVon(daten).find((e) => glattWort(e.titel) === glattWort(name))) || null;
const etappenkennung = (daten, name) => (etappeHeisst(daten, name) || {}).eintrag_id || null;
const punktMitRolle = (daten, rolle, name, jetzt) => { const da = vorgabenListe(daten).find(({ vorgabe }) => rolleVon(vorgabe) === rolle); return da ? da.eintrag : neuerPunkt(daten, name, jetzt).eintrag; };
export const punktHeisst = (daten, titel) => vorgabenListe(daten).find(({ eintrag }) => [eintrag.titel, N(eintrag)].some((x) => glattWort(x) === glattWort(titel))) || null;

function neueFrage(daten, text, { wege = [], empfehlung_grund = null } = {}, jetzt) {
  const f = { rueckfrage_id: neueKennung(), pruefung_id: null, text, art: 'wichtig', herkunft: 'unterlagen', empfehlung: null, empfehlung_grund, wege, nur_nutzer: null, antwort: null, antwort_art: null, verschoben_am: null, erledigt_am: null };
  daten.RUECKFRAGE.push(f);
  const punkt = punktMitRolle(daten, 'offen', 'Noch offen', jetzt);
  daten.RUECKFRAGE_VORGABE.push({ rueckfrage_id: f.rueckfrage_id, vorgabe_id: punkt.eintrag_id });
  return punkt;
}
const amTermin = (daten, v, e, jetzt) => { const a = abgleichMit(daten, v.abgleich_id); if (a && a.termin_id && e && e.art !== 'termin') verknuepfeTermin(daten, a.termin_id, e.eintrag_id, jetzt); return e; };

// ---------- Einzeln übernehmen ----------

const LEGE_AN = {
  aufgabe(daten, v, jetzt) {
    // Nennt die KI ein Teilprojekt, ist das keine Person. Erledigt ist es dann erst, wenn das Teilprojekt es sagt.
    const wer = werVon(daten, v).name;
    const teil = teilMitName(daten, wer);
    const e = neuerEintrag(daten, 'aufgabe', v.titel, { oben: false, fundstelle: v.fundstelle, status: v.inhalt.erledigt && !teil ? 'Erledigt' : undefined, zusatz: { person_id: teil ? null : personenkennung(daten, wer, v.fundstelle, jetzt), faellig_am: pmAngabe(daten, v, 'bis').wert, etappe_id: etappenkennung(daten, v.inhalt.etappe) } }, jetzt);
    if (teil) setzeTeilprojekt(daten, e.eintrag_id, teil, jetzt);
    return amTermin(daten, v, e, jetzt);
  },
  termin: (daten, v, jetzt) => neuerTermin(daten, v.titel, { datum: pmAngabe(daten, v, 'datum').wert, uhrzeit: pmAngabe(daten, v, 'uhrzeit').wert, ort: v.inhalt.ort || null, etappe_id: etappenkennung(daten, v.inhalt.etappe), fundstelle: v.fundstelle }, jetzt),
  etappe(daten, v, jetzt) {
    const da = etappeHeisst(daten, v.titel);
    const werte = { von_am: pmAngabe(daten, v, 'von').wert, bis_am: pmAngabe(daten, v, 'bis').wert, inhalt: v.inhalt.inhalt || null, fertig_wenn: v.inhalt.fertig_wenn || null };
    const e = da || neuerEintrag(daten, 'etappe', v.titel, { oben: false, fundstelle: v.fundstelle, zusatz: { ...werte, geplant_am: jetzt } }, jetzt);
    if (da) for (const [f, w] of Object.entries(werte)) if (w && !zusatzMit(daten, da.eintrag_id)[f]) setzeFeld(daten, da.eintrag_id, f, w, jetzt);
    gibPmPlanFrei(daten, jetzt);
    ordneZuEtappe(daten, v, e.eintrag_id, jetzt);
    return e;
  },
  entscheidung(daten, v, jetzt) { const a = abgleichMit(daten, v.abgleich_id); neueEntscheidung(daten, { titel: v.titel, wer: v.inhalt.von || '', am: pmAngabe(daten, v, 'am').wert, grund: v.inhalt.grund || '', fundstelle: v.fundstelle, termin_id: (a && a.termin_id) || null }, jetzt); return null; },
  frage: (daten, v, jetzt) => neueFrage(daten, v.titel, { empfehlung_grund: v.inhalt.warum || null }, jetzt),
  aenderung: (daten, v, jetzt) => { const etappe_id = etappenkennung(daten, v.inhalt.etappe); return amTermin(daten, v, neuerEintrag(daten, 'aenderung', v.titel, { fundstelle: v.fundstelle, zusatz: { klasse: 'wunsch', betrifft: [], etappe_id, betrifft_etappe_id: etappe_id } }, jetzt), jetzt); },
  test(daten, v, jetzt) {
    const k = v.inhalt.prueft && kennungDer(abgleichMit(daten, v.abgleich_id), (/\b[ACE]\d+\b/.exec(v.inhalt.prueft) || [''])[0]);
    const ziel = (k && eintragMit(daten, k.id)) || etappeHeisst(daten, v.inhalt.etappe);
    const e = ziel ? neuerTest(daten, ziel.eintrag_id, v.titel, {}, jetzt) : neuerEintrag(daten, 'test', v.titel, { oben: false, zusatz: { bereich: 'dein Test' } }, jetzt);
    e.fundstelle = v.fundstelle;
    const etappe = etappenkennung(daten, v.inhalt.etappe);
    if (etappe && !zusatzMit(daten, e.eintrag_id).etappe_id) setzeFeld(daten, e.eintrag_id, 'etappe_id', etappe, jetzt);
    return amTermin(daten, v, e, jetzt);
  },
  idee: (daten, v, jetzt) => amTermin(daten, v, neuerEintrag(daten, 'idee', v.titel, { fundstelle: v.fundstelle }, jetzt), jetzt),
};
// Bei „Projektmanagement“ gilt der Plan, sobald es eine Etappe gibt. Was du bestätigst, ist freigegeben.
export function gibPmPlanFrei(daten, jetzt = zeitstempel()) { if (!daten.PROJEKT[0].plan_frei_am) daten.PROJEKT[0].plan_frei_am = jetzt; }
// Termine und Aufgaben, die diese Etappe nennen, gehören ab jetzt dazu.
function ordneZuEtappe(daten, v, etappeId, jetzt) {
  for (const x of vorschlaegeZu(daten, v.abgleich_id)) if (['aufgabe', 'termin', 'test', 'aenderung'].includes(x.art) && x.ergebnis_id && x.entscheidung === 'übernommen' && glattWort((x.inhalt || {}).etappe) === glattWort(v.titel) && eintragMit(daten, x.ergebnis_id) && !zusatzMit(daten, x.ergebnis_id).etappe_id) setzeFeld(daten, x.ergebnis_id, 'etappe_id', etappeId, jetzt);
}
export const legbar = (v) => Object.hasOwn(LEGE_AN, v.art);
export const uebernimm = (daten, id, jetzt = zeitstempel()) => { const v = vorschlagMit(daten, id); return !!v && legbar(v) && halteFest(daten, v, 'übernommen', () => LEGE_AN[v.art](daten, klarerFund(daten, v), jetzt), jetzt); };

// „Ändern“ schreibt in den Vorschlag, übernommen wird er danach wie jeder andere.
export function aendereVorschlag(daten, id, { titel, ...felder }) {
  const v = vorschlagMit(daten, id);
  if (!v || v.entschieden_am) return false;
  const siehe = { ...(v.inhalt.siehe || {}) };
  for (const f of Object.keys(felder)) delete siehe[f];
  v.inhalt = { ...v.inhalt, ...felder, siehe };
  if ('wer' in felder) v.inhalt.unklar = false;
  if (titel !== undefined && String(titel).trim()) v.titel = String(titel).trim().replace(/\s+/g, ' ');
  return true;
}

// Text zu einem Punkt der Vorgaben. weg: neu (ersetzt), beides (hängt an)
export function uebernimmVorgabe(daten, id, weg = 'neu', jetzt = zeitstempel()) {
  const v = vorschlagMit(daten, id);
  return !!v && v.art === 'vorgabe' && halteFest(daten, v, 'übernommen', () => {
    const da = punktHeisst(daten, v.titel);
    const e = da ? da.eintrag : neuerPunkt(daten, v.titel, jetzt).eintrag;
    const alt = textVon(daten, e.eintrag_id).trim();
    const neu = klarerFund(daten, v).inhalt.text;
    setzeText(daten, e.eintrag_id, weg === 'beides' && alt ? alt + '\n\n' + neu : neu, jetzt);
    if (alt && weg === 'neu') merkeVerlauf(daten, 'Geändert', 'Text zu „' + e.titel + '“ ersetzt', { eintrag_id: e.eintrag_id, text: 'Vorher: ' + alt, fundstelle: v.fundstelle }, jetzt);
    return e;
  }, jetzt);
}

// ---------- Personen ----------

function schreibBeteiligte(daten, name, jetzt) {
  const e = punktMitRolle(daten, 'beteiligte', 'Beteiligte', jetzt);
  const alt = textVon(daten, e.eintrag_id).trimEnd();
  if (!glattWort(alt).includes(glattWort(name))) setzeText(daten, e.eintrag_id, alt ? alt + '\n' + name : name, jetzt);
}
export function uebernimmPerson(daten, id, jetzt = zeitstempel()) {
  const v = vorschlagMit(daten, id);
  return !!v && v.art === 'person' && !v.inhalt.unklar && halteFest(daten, v, 'übernommen', () => {
    const ich = ichPerson(daten);
    let p;
    if (v.inhalt.ich && ich) { p = ich; for (const s of [v.titel, ...(v.inhalt.genannt || [])]) merkeSchreibweise(daten, p.person_id, s, jetzt); } else if (v.inhalt.ich) {
      const teile = v.titel.split(' ');
      setzeIch(daten, { vorname: teile.slice(0, -1).join(' ') || teile[0], nachname: teile.length > 1 ? teile[teile.length - 1] : '', kuerzel: daten.PROJEKT[0].ich_kuerzel || '' }, jetzt);
      p = ichPerson(daten);
      for (const s of v.inhalt.genannt || []) merkeSchreibweise(daten, p.person_id, s, jetzt);
    } else p = neuePerson(daten, v.titel, { schreibweisen: v.inhalt.genannt || [], fundstelle: v.fundstelle }, jetzt);
    if (!p.fundstelle && v.fundstelle) p.fundstelle = v.fundstelle;
    v.inhalt.person = p.name;
    v.inhalt.person_id = p.person_id;
    schreibBeteiligte(daten, p.name, jetzt);
    return null;
  }, jetzt);
}
// Wer hinter einem unklaren Namen steckt. name leer = „Ich weiß es nicht“, dann bleibt die Aufgabe ohne Namen.
export function klaerePerson(daten, id, name, jetzt = zeitstempel()) {
  const v = vorschlagMit(daten, id);
  return !!v && v.art === 'person' && !!v.inhalt.unklar && halteFest(daten, v, name ? 'übernommen' : 'erledigt', () => {
    if (!name) return null;
    const p = neuePerson(daten, name, { fundstelle: v.fundstelle }, jetzt);
    for (const s of v.inhalt.genannt || []) merkeSchreibweise(daten, p.person_id, s, jetzt);
    Object.assign(v.inhalt, { person: p.name, person_id: p.person_id });
    schreibBeteiligte(daten, p.name, jetzt);
    // Schon übernommene Aufgaben, bei denen genau dieser Name unklar war, bekommen ihn nachträglich.
    for (const a of geschwister(daten, v, 'aufgabe')) if (a.inhalt.unklar && a.ergebnis_id && eintragMit(daten, a.ergebnis_id) && !zusatzMit(daten, a.ergebnis_id).person_id && (a.inhalt.quellen || []).some((q) => (v.inhalt.quellen || []).includes(q))) setzeFeld(daten, a.ergebnis_id, 'person_id', p.person_id, jetzt);
    return null;
  }, jetzt);
}
// Wie viele Aufgaben und Unterlagen jemand hat, für die Zeile unter dem Namen
export const personenzahlen = (daten, v) => ({ aufgaben: geschwister(daten, v, 'aufgabe').filter((a) => glattWort(a.inhalt.wer) === glattWort(v.titel)).length, unterlagen: new Set(v.inhalt.quellen || []).size });

// ---------- Widersprüche ----------

const quelleDer = (daten, v, angabe) => quelleZu(unterlagenDer(abgleichMit(daten, v.abgleich_id)), angabe.quellen || []);
export const angabenMitQuelle = (daten, v) => { const u = unterlagenDer(abgleichMit(daten, v.abgleich_id)); const tag = (a) => (a.quellen || []).map((q) => (u.find((x) => x.kennung === q) || {}).datum || '').sort().pop() || ''; const liste = (v.inhalt.angaben || []).map((a) => ({ ...a, quelle: quelleDer(daten, v, a), tag: tag(a) })); const spaeteste = liste.map((a) => a.tag).sort().pop(); return liste.map((a) => ({ ...a, neuer: !!a.tag && liste.length > 1 && a.tag === spaeteste && liste.some((b) => b.tag && b.tag < a.tag) })); };
// Was sich auf diesen Widerspruch bezieht, noch nicht entschieden oder schon übernommen
const bezogen = (daten, v) => (v.inhalt.kennung ? vorschlaegeZu(daten, v.abgleich_id).filter((x) => Object.values((x.inhalt || {}).siehe || {}).includes(v.inhalt.kennung)) : []);
// Zwei Termine sind möglich, wenn beide Angaben einen Tag nennen und nichts anderes als ein Termin daran hängt.
export const sindTermine = (daten, v) => { const b = bezogen(daten, v); return (v.inhalt.angaben || []).length > 1 && v.inhalt.angaben.every((a) => datumAus(a.text)) && (b.some((x) => x.art === 'termin') || (!b.length && /\b(termin|umzug|treffen|sitzung|übergabe|wann|when|meeting|move|appointment)/i.test(v.titel))); };
const ausgelassen = (daten, v, gewaehlt) => (v.inhalt.angaben || []).filter((a) => a !== gewaehlt && glattWort(a.text) !== glattWort((gewaehlt || {}).text)).map((a) => '„' + a.text + '“' + (quelleDer(daten, v, a) ? ' (' + quelleDer(daten, v, a) + ')' : '')).join(', ');
function schreibeKlaerung(daten, v, antwort, gewaehlt, jetzt) {
  const rest = ausgelassen(daten, v, gewaehlt);
  merkeVerlauf(daten, 'Entschieden', v.titel, { text: antwort + (rest ? '\nNicht gewählt: ' + rest : ''), selbst: true, fundstelle: (gewaehlt && quelleDer(daten, v, gewaehlt)) || v.fundstelle }, jetzt);
}
// Schon Übernommenes, das auf die Klärung gewartet hat, bekommt den Wert, solange dort noch nichts steht.
function fuelleNach(daten, v, jetzt) {
  const FELD = { aufgabe: { bis: 'faellig_am', wer: 'person_id' }, termin: { datum: 'datum', uhrzeit: 'uhrzeit' }, etappe: { von: 'von_am', bis: 'bis_am' } };
  for (const x of bezogen(daten, v)) if (x.entscheidung === 'übernommen' && x.ergebnis_id && eintragMit(daten, x.ergebnis_id)) for (const [f, k] of Object.entries(x.inhalt.siehe)) {
    const ziel = (FELD[x.art] || {})[f];
    if (k !== v.inhalt.kennung || !ziel || zusatzMit(daten, x.ergebnis_id)[ziel]) continue;
    const { wert } = pmAngabe(daten, x, f);
    if (wert) setzeFeld(daten, x.ergebnis_id, ziel, f === 'wer' ? personenkennung(daten, wert, x.fundstelle, jetzt) : wert, jetzt);
  }
}
// Schon übernommene Sätze mit „noch nicht geklärt“ bekommen die Antwort, solange der Nutzer sie nicht geändert hat.
const uebernommeneSaetze = (daten, v) => vorschlaegeZu(daten, v.abgleich_id).filter((x) => x.entscheidung === 'übernommen' && x.art !== 'widerspruch').map((x) => [x, klarerFund(daten, x)]);
function klaereSaetze(daten, v, vorher, jetzt) {
  for (const [x, alt] of vorher) {
    const neu = klarerFund(daten, x);
    if (alt.titel !== neu.titel) for (const z of [eintragMit(daten, x.ergebnis_id), daten.VERLAUF.find((y) => y.selbst && x.art === 'entscheidung' && y.titel === alt.titel)]) if (z && z.titel === alt.titel && !vomHauptprojekt(daten, x.ergebnis_id)) z.titel = neu.titel;
    if (x.art === 'vorgabe' && alt.inhalt.text !== neu.inhalt.text && eintragMit(daten, x.ergebnis_id)) { const t = textVon(daten, x.ergebnis_id); if (t.includes(alt.inhalt.text)) setzeText(daten, x.ergebnis_id, t.split(alt.inhalt.text).join(neu.inhalt.text), jetzt); }
  }
}
// Mehrere mögliche Personen stehen in einer Zeile: „Kim Berger, Toni Berger“ oder „Kim oder Toni Berger“.
export function moeglichePersonen(text) {
  const teile = String(text || '').split(/\s*(?:[,;/]|\boder\b|\bor\b)\s*/i).filter(Boolean);
  const nachname = (teile[teile.length - 1] || '').split(' ').slice(1).pop();
  return [...new Set(teile.map((n) => (teile.length > 1 && nachname && !n.includes(' ') ? n + ' ' + nachname : n)))].slice(0, 4);
}
// wahl: Nummer der Angabe oder null, dann gilt der eigene Text
export function klaereWiderspruch(daten, id, wahl, text = '', jetzt = zeitstempel()) {
  const v = vorschlagMit(daten, id);
  const a = v && wahl !== null ? (v.inhalt.angaben || [])[wahl] : null;
  const antwort = a ? a.text : String(text || '').trim();
  return !!v && v.art === 'widerspruch' && !!antwort && !v.entschieden_am && halteFest(daten, v, 'übernommen', () => {
    Object.assign(v.inhalt, { antwort, gewaehlt: a ? wahl : null });
    const vorher = uebernommeneSaetze(daten, v);
    v.entschieden_am = jetzt;
    schreibeKlaerung(daten, v, antwort, a, jetzt);
    fuelleNach(daten, v, jetzt);
    klaereSaetze(daten, v, vorher, jetzt);
    v.entschieden_am = null;
    return null;
  }, jetzt);
}
// „Beides stimmt“: zwei Termine, sonst stehen beide Angaben als Entscheidung im Projektverlauf.
export function beidesStimmt(daten, id, jetzt = zeitstempel()) {
  const v = vorschlagMit(daten, id);
  if (!v || v.art !== 'widerspruch') return false;
  const termine = sindTermine(daten, v);
  const dazu = bezogen(daten, v).filter((x) => x.art === 'termin' && !x.entschieden_am);
  return halteFest(daten, v, 'übernommen', () => {
    v.inhalt.beides = true;
    const muster = dazu[0];
    if (termine) for (const a of v.inhalt.angaben) neuerTermin(daten, muster ? muster.titel : a.text, { datum: datumAus(a.text), uhrzeit: uhrzeitAus(a.text) || (muster && muster.inhalt.uhrzeit) || null, ort: (muster && muster.inhalt.ort) || null, etappe_id: muster ? etappenkennung(daten, muster.inhalt.etappe) : null, fundstelle: quelleDer(daten, v, a) || v.fundstelle }, jetzt);
    if (termine && muster) { v.inhalt.mitErledigt = [muster.vorschlag_id]; Object.assign(muster, { entschieden_am: jetzt, entscheidung: 'erledigt' }); }
    merkeVerlauf(daten, 'Entschieden', v.titel, { text: 'Beides stimmt: ' + v.inhalt.angaben.map((a) => '„' + a.text + '“' + (quelleDer(daten, v, a) ? ' (' + quelleDer(daten, v, a) + ')' : '')).join(', '), selbst: true, fundstelle: v.fundstelle }, jetzt);
    return null;
  }, jetzt);
}
// „Ich weiß es nicht“ und „Als offene Frage merken“. mit: weitere Felder desselben Eintrags. Daraus wird eine einzige Frage.
export function alsFrage(daten, id, jetzt = zeitstempel(), mit = []) {
  const v = vorschlagMit(daten, id);
  if (!v || !['widerspruch', 'geaendert'].includes(v.art)) return false;
  const i = v.inhalt;
  const weitere = mit.map((x) => vorschlagMit(daten, x)).filter((x) => x && !x.entschieden_am);
  const zusammen = [v, ...weitere];
  const wege = weitere.length ? [zusammen.map((x) => wertText(x.inhalt.feld, wertHeute(daten, x))).join(', '), zusammen.map((x) => wertText(x.inhalt.feld, neuerWert(x, jetzt)) || x.inhalt.jetzt).join(', ')] : i.ziel ? [...new Set([wertText(i.feld, wertHeute(daten, v)), ...(i.angaben ? i.angaben.map((a) => a.text) : [wertText(i.feld, neuerWert(v, jetzt))])])].filter(Boolean) : i.angaben.map((a) => a.text);
  const gut = halteFest(daten, v, 'übernommen', () => { i.offen = true; return neueFrage(daten, i.ziel ? T('frage-was-gilt', v.titel, zusammen.map((x) => feldwort(x.inhalt.feld, x.inhalt.feldname)).join(', ')) : v.titel, { wege: wege.slice(0, 3) }, jetzt); }, jetzt);
  if (gut) for (const x of weitere) halteFest(daten, x, 'übernommen', () => { x.inhalt.offen = true; return null; }, jetzt);
  return gut;
}

// ---------- Geändertes ----------

const feldFuer = (art, feld) => (art === 'aufgabe' && ['datum', 'am'].includes(feld) ? 'bis' : art === 'termin' && ['bis', 'am', 'von'].includes(feld) ? 'datum' : art === 'vorgabe' && !['titel'].includes(feld) ? 'inhalt' : art === 'frage' && ['status', 'inhalt', 'angabe'].includes(feld) ? 'antwort' : art === 'entscheidung' && feld === 'wer' ? 'von' : art === 'entscheidung' && ['antwort', 'angabe'].includes(feld) ? 'inhalt' : feld);
export const feldwort = (feld, sonst = '') => (feld === 'titel' && T('titel-wort')) || ({ datum: T('datum-wort'), uhrzeit: T('uhrzeit-wort'), ort: T('ort-wort'), etappe: T('etappe-wort'), wer: T('wer-wort'), bis: T('bis'), von: T('von-wort'), status: T('status-wort'), inhalt: T('inhalt-wort'), fertig_wenn: T('fertig-wenn-wort'), antwort: T('antwort-wort'), am: T('am-wort'), grund: T('grund-wort') })[feld] || sonst || feld;
const TAGFELD = new Set(['datum', 'bis', 'von', 'am']);
const istTagfeld = (v) => TAGFELD.has(v.inhalt.feld) && !(v.inhalt.zielart === 'entscheidung' && v.inhalt.feld === 'von');
const PM_STATUSMUSTER = [['bestanden', /^(bestanden|passed)/i], ['nicht', /^(nicht bestanden|failed|not passed)/i], ['weg', /^(abgesagt|entfällt|entfallen|gestrichen|verworfen|cancell?ed|dropped|rejected|discarded)/i], ['zu', /^(erledigt|abgeschlossen|fertig|stattgefunden|vorbei|übernommen|umgesetzt|done|completed|closed|finished|held|took place|adopted)/i], ['offen', /^(offen|wieder offen|läuft|kommt|neu|open|reopened|in progress|new)/i]];
// Der neue Wert in der Form, in der die App ihn speichert. undefined = nicht lesbar
export function neuerWert(v, jetzt = new Date(), text = v.inhalt.jetzt) {
  const { feld } = v.inhalt;
  const x = String(text ?? '').trim();
  if (istTagfeld(v)) return datumAus(x, new Date(jetzt)) || (/^(kein|no date|ohne)/i.test(x) || !x ? null : undefined);
  if (feld === 'uhrzeit') return uhrzeitAus(x) || (/^(kein|ganz|no |all)/i.test(x) || !x ? null : undefined);
  if (feld === 'status') return (PM_STATUSMUSTER.find(([, m]) => m.test(x)) || [])[0];
  if (feld === 'wer') { const w = werAus(x); return w.unklar ? undefined : w.name || null; }
  return x || null;
}
export const wertHeute = (daten, v) => { const w = pmWerte(daten, v.inhalt.zielart, v.inhalt.id); return w ? w[v.inhalt.feld] ?? null : null; };
export const wertDamals = (daten, v) => { const k = kennungDer(abgleichMit(daten, v.abgleich_id), v.inhalt.ziel); return k && k.werte ? k.werte[v.inhalt.feld] ?? null : null; };
const gleicherWert = (feld, a, b) => a !== undefined && glattWort(a) === glattWort(b);
// Hat der Nutzer die Angabe geändert, seit der Prompt hinausging?
export const inzwischenGeaendert = (daten, v) => !!v.inhalt.id && !gleicherWert(v.inhalt.feld, wertDamals(daten, v), wertHeute(daten, v));
export function wertText(feld, w) {
  if (w === undefined) return '';
  if (feld === 'status') return { zu: T('erledigt-klein'), offen: T('offen-2'), weg: T('entfaellt'), bestanden: T('bestanden'), nicht: T('nicht-bestanden'), 'mit Mangel': T('mit-mangel-angenommen') }[w] || W(w || '');
  if (w === null || w === '') return feld === 'wer' ? T('niemand-genannt') : TAGFELD.has(feld) ? T('kein-datum') : T('nichts-eingetragen');
  return istTagwert(w) ? tagWort(w) : String(w);
}
const SETZBAR = { aufgabe: ['titel', 'wer', 'bis', 'etappe', 'status'], termin: ['titel', 'datum', 'uhrzeit', 'ort', 'etappe', 'status'], etappe: ['titel', 'von', 'bis', 'inhalt', 'fertig_wenn', 'status'], vorgabe: ['titel', 'inhalt'], entscheidung: ['titel', 'von', 'am', 'grund', 'inhalt', 'status'], aenderung: ['titel', 'etappe', 'status'], test: ['titel', 'etappe', 'status'], idee: ['titel', 'status'], frage: ['antwort'] };
// Was hier nicht zu entscheiden ist, weil es auf der anderen Seite geschieht. Liefert den Satz dazu oder ''.
export function andereSeite(daten, v, text = v.inhalt.jetzt) {
  const { zielart, feld, id } = v.inhalt;
  if (!id || !['aufgabe', 'aenderung'].includes(zielart)) return '';
  const teil = teilprojektVon(daten, id);
  const w = neuerWert(v, new Date(), text);
  if (teil && feld === 'status' && (w === 'zu' || (w === 'weg' && zielart === 'aenderung'))) return T('hakt-das-teilprojekt-ab');
  if (teil && feld === 'wer' && (teilMitName(daten, w) || {}).id !== teil.id) return T('macht-das-teilprojekt-satz', teil.name);
  return (feld === 'titel' && vomHauptprojekt(daten, id)) || (feld === 'bis' && istFestesFeld(daten, id, 'faellig_am', (partnerVon(daten, id) || {}).eintrag_id)) ? T('aendert-nur-das-hauptprojekt') : '';
}
// Lässt sich der neue Wert von selbst eintragen? Sonst bleiben „So lassen“ und „Als offene Frage merken“.
export function eintragbar(daten, v, text = v.inhalt.jetzt) {
  const { zielart, feld, id } = v.inhalt;
  if (!id || !pmWerte(daten, zielart, id) || !(SETZBAR[zielart] || []).includes(feld)) return false;
  if (andereSeite(daten, v, text)) return false;
  const w = neuerWert(v, new Date(), text);
  if (w === undefined || (['titel', 'antwort', 'inhalt'].includes(feld) && !w)) return false;
  if (feld === 'etappe') return w === null || !!etappeHeisst(daten, w);
  return feld !== 'status' || zielart !== 'test' || ['bestanden', 'nicht', 'offen'].includes(w);
}
const statusMitAbschluss = (daten, art, name, an) => { const l = statusListe(daten, art); return (l.find((s) => s.name === name) || l.find((s) => s.ist_abschluss === an) || {}).status_id; };
function setzeWert(daten, v, w, jetzt) {
  const { zielart: art, feld, id } = v.inhalt;
  if (art === 'frage') return beantworte(daten, id, w, 'eigene', jetzt);
  if (art === 'entscheidung') { neueEntscheidung(daten, { titel: ['titel', 'inhalt', 'status'].includes(feld) ? (feld === 'status' ? v.titel + ': ' + v.inhalt.jetzt : feld === 'inhalt' && pmWerte(daten, art, id)?.inhalt ? v.titel + ' ' + w : w) : v.titel, wer: feld === 'von' ? w || '' : (daten.VERLAUF.find((x) => x.verlauf_id === id) || {}).wer || '', am: feld === 'am' ? w : null, grund: feld === 'grund' ? w || '' : '', fundstelle: v.fundstelle }, jetzt); return true; }
  if (feld === 'titel') return setzeTitel(daten, id, w, jetzt);
  if (art === 'vorgabe') return setzeText(daten, id, w, jetzt);
  if (feld === 'etappe') return setzeFeld(daten, id, 'etappe_id', etappenkennung(daten, w), jetzt);
  if (feld === 'wer' && teilMitName(daten, w)) return setzeTeilprojekt(daten, id, teilMitName(daten, w), jetzt);
  if (feld === 'wer') return setzeFeld(daten, id, 'person_id', personenkennung(daten, w, v.fundstelle, jetzt), jetzt);
  if (feld === 'status') {
    if (art === 'etappe') return schliesseEtappe(daten, id, w === 'zu', jetzt);
    if (art === 'termin') return w === 'weg' ? legeAb(daten, id, 'archiv', jetzt) : w === 'zu' ? schliesseTermin(daten, id, false, jetzt) : setzeFeld(daten, id, 'ergebnisse_am', null, jetzt);
    if (art === 'test') return w === 'offen' ? false : neuesErgebnis(daten, id, w, '', 'KI', jetzt);
    if (w === 'weg' && art === 'aufgabe') return legeAb(daten, id, 'archiv', jetzt);
    return setzeStatus(daten, id, w === 'offen' ? statusMitAbschluss(daten, art, '', false) : statusMitAbschluss(daten, art, w === 'weg' ? 'Verworfen' : art === 'idee' ? 'Übernommen' : 'Erledigt', true), jetzt);
  }
  const spalte = { aufgabe: { bis: 'faellig_am' }, etappe: { von: 'von_am', bis: 'bis_am' } }[art] || {};
  return setzeFeld(daten, id, spalte[feld] || feld, w, jetzt);
}
// Das Neue überschreibt den alten Wert. Der alte steht mit Quelle im Projektverlauf.
export function uebernimmGeaendert(daten, id, wahl = null, jetzt = zeitstempel()) {
  const v = vorschlagMit(daten, id);
  if (!v || !['geaendert', 'widerspruch'].includes(v.art) || !v.inhalt.id) return false;
  const a = wahl === null ? null : (v.inhalt.angaben || [])[wahl];
  const text = a ? a.text : v.inhalt.jetzt;
  if (!eintragbar(daten, v, text)) return false;
  return halteFest(daten, v, 'übernommen', () => {
    const alt = wertHeute(daten, v);
    v.inhalt.vorher = alt;
    const w = neuerWert(v, jetzt, text);
    setzeWert(daten, v, w, jetzt);
    if (a) v.inhalt.gewaehlt = wahl;
    const e = eintragMit(daten, v.inhalt.id);
    merkeVerlauf(daten, 'Geändert', '„' + v.titel + '“: ' + feldDeutsch(v.inhalt.feld) + ' geändert', { eintrag_id: e ? e.eintrag_id : null, text: 'Vorher: ' + wertDeutsch(v.inhalt.feld, alt) + '\nJetzt: ' + wertDeutsch(v.inhalt.feld, w), fundstelle: (a && quelleDer(daten, v, a)) || v.fundstelle }, jetzt);
    return e;
  }, jetzt);
}
// Im Projektverlauf steht alles auf Deutsch, die Anzeige übersetzt es.
const feldDeutsch = (f) => ({ datum: 'Datum', uhrzeit: 'Uhrzeit', ort: 'Ort', etappe: 'Etappe', wer: 'Wer', bis: 'Bis', von: 'Von', status: 'Status', titel: 'Titel', inhalt: 'Inhalt', fertig_wenn: 'Fertig, wenn', antwort: 'Antwort', am: 'Am', grund: 'Grund' })[f] || f;
const wertDeutsch = (f, w) => (w === null || w === undefined || w === '' ? 'nichts eingetragen' : f === 'status' ? { zu: 'erledigt', offen: 'offen', weg: 'entfällt', nicht: 'nicht bestanden' }[w] || w : istTagwert(w) ? w.split('-').reverse().join('.') : String(w));

// „Ist das dieselbe Aufgabe?“ Ja: Was sich unterscheidet, wird zu einzelnen Zeilen unter „Geändert“. Nein: Es bleibt neu.
export function istDasselbe(daten, id, ja, jetzt = zeitstempel()) {
  const v = vorschlagMit(daten, id);
  if (!v || v.entschieden_am || !v.inhalt.vielleichtId) return false;
  if (!ja) { delete v.inhalt.vielleichtId; return true; }
  const [zielId, ziel] = [v.inhalt.vielleichtId, v.inhalt.vielleicht];
  const werte = pmWerte(daten, v.art, zielId);
  return !!werte && halteFest(daten, v, 'erledigt', () => {
    const felder = { aufgabe: ['wer', 'bis', 'etappe'], termin: ['datum', 'uhrzeit', 'ort', 'etappe'] }[v.art] || [];
    const neue = felder.map((f) => [f, v.inhalt[f]]).filter(([f, w]) => w && !gleicherWert(f, w, werte[f])).map(([f, w], i) => ({ vorschlag_id: neueKennung(), abgleich_id: v.abgleich_id, art: 'geaendert', rang: (v.rang || 0) + (i + 1) / 10, titel: werte.titel, inhalt: { ziel, id: zielId, zielart: v.art, feld: f, feldname: '', bisher: werte[f], jetzt: w, quellen: v.inhalt.quellen || [] }, fundstelle: v.fundstelle, entschieden_am: null, entscheidung: null, ergebnis_id: null }));
    daten.VORSCHLAG.push(...neue);
    v.inhalt.daraus = neue.map((x) => x.vorschlag_id);
    return eintragMit(daten, zielId);
  }, jetzt);
}

// ---------- Mehrere auf einmal ----------

// Widersprüche ohne Antwort, die ein Eintrag nennt
const nenntOffenen = (daten, v) => Object.keys((v.inhalt || {}).siehe || {}).some((f) => pmAngabe(daten, v, f).offen) || geschwister(daten, v, 'widerspruch').some((w) => w.inhalt.kennung && !(w.entschieden_am && (w.inhalt.antwort || w.inhalt.beides)) && [v.titel, ...SATZFELDER.map((f) => (v.inhalt || {})[f])].some((x) => typeof x === 'string' && new RegExp('\\bW\\s*' + w.inhalt.kennung.slice(1) + '\\b', 'i').test(x)));
const gleichesFeld = (daten, v) => geschwister(daten, v, 'geaendert').filter((x) => x.inhalt.id === v.inhalt.id && x.inhalt.feld === v.inhalt.feld && !x.inhalt.schonDa && x.entscheidung !== 'verworfen');
const kenntVielleicht = (daten, v) => { const k = v.inhalt.vielleicht && v.art !== 'person' && kennungDer(abgleichMit(daten, v.abgleich_id), v.inhalt.vielleicht); return !!k && KENNBUCHSTABE[v.inhalt.vielleicht[0]] === v.art; };
// Warum „Alle übernehmen“ einen Eintrag liegen lässt. null: Er ist offen und eindeutig.
export function liegenbleiber(daten, v) {
  const i = v.inhalt || {};
  if (v.art === 'widerspruch') return 'widerspruch';
  if (v.art === 'geaendert') return !i.id ? 'kennung' : gleichesFeld(daten, v).length > 1 ? 'widerspruch' : inzwischenGeaendert(daten, v) ? 'selbst' : eintragbar(daten, v) ? null : 'nicht';
  if (nenntOffenen(daten, v)) return 'ungeklaert';
  if (v.art === 'person' ? i.unklar : v.art === 'aufgabe' && werVon(daten, v).unklar) return 'person';
  if (i.vielleichtId) return 'dasselbe';
  if (andereAngabe(daten, v)) return 'andere';
  if (v.art === 'vorgabe') { const da = punktHeisst(daten, v.titel); const alt = da ? textVon(daten, da.eintrag.eintrag_id).trim() : ''; if (alt && alt !== klarerFund(daten, v).inhalt.text.trim()) return 'text'; }
  return null;
}
// Eine Karte je Eintrag. Alles, was dieselbe Kennung unter „Geändert“ hat, gehört zusammen. Ein Widerspruch steht immer für sich.
export function fundkarten(daten, liste) {
  const karten = [];
  for (const v of liste) {
    const da = v.art === 'geaendert' && v.inhalt.id ? karten.find((k) => k.teile[0].art === 'geaendert' && k.teile[0].inhalt.id === v.inhalt.id && !k.teile.some((x) => x.inhalt.feld === v.inhalt.feld)) : null;
    if (da) da.teile.push(v); else karten.push({ id: v.vorschlag_id, teile: [v] });
  }
  return karten;
}
export const FUNDGRUPPEN = ['klaeren', 'erledigt', 'zustaendig', 'verschoben', 'sonst', 'neu'];
export function fundgruppeVon(daten, karte) {
  const { teile } = karte;
  const [v] = teile;
  const mit = (tu) => teile.some((x) => x.art === 'geaendert' && tu(x));
  if (teile.some((x) => ['widerspruch', 'kennung', 'ungeklaert', 'person', 'dasselbe'].includes(liegenbleiber(daten, x))) || kenntVielleicht(daten, v)) return 'klaeren';
  if (mit((x) => x.inhalt.feld === 'status' && neuerWert(x) === 'zu')) return 'erledigt';
  if (mit((x) => x.inhalt.feld === 'wer')) return 'zustaendig';
  if (mit((x) => x.inhalt.feld === 'uhrzeit' || istTagfeld(x))) return 'verschoben';
  return v.art === 'geaendert' ? 'sonst' : 'neu';
}
const uebernimmEinen = (daten, v, jetzt) => (v.art === 'vorgabe' ? uebernimmVorgabe(daten, v.vorschlag_id, 'neu', jetzt) : v.art === 'person' ? uebernimmPerson(daten, v.vorschlag_id, jetzt) : v.art === 'geaendert' ? uebernimmGeaendert(daten, v.vorschlag_id, null, jetzt) : uebernimm(daten, v.vorschlag_id, jetzt));
const offenIn1 = (karte) => karte.teile.filter((v) => !v.entschieden_am);
export const nimmbareKarten = (daten, karten) => karten.filter((k) => offenIn1(k).length && offenIn1(k).every((v) => !liegenbleiber(daten, v)));
// Grund und Anzahl dessen, was liegen bleibt
export function gruende(daten, karten) {
  const zahl = {};
  for (const k of karten) { const g = offenIn1(k).map((v) => liegenbleiber(daten, v)).find(Boolean); if (g) zahl[g] = (zahl[g] || 0) + 1; }
  return ['widerspruch', 'ungeklaert', 'person', 'dasselbe', 'kennung', 'selbst', 'text', 'andere', 'nicht'].filter((g) => zahl[g]).map((g) => [g, zahl[g]]);
}
// Geändertes zuerst: Wer danach als Person dazukommt, stünde sonst schon im Punkt „Beteiligte“, und dessen neuer Text bliebe liegen.
const fundfolge = (a, b) => (a.art !== 'geaendert') - (b.art !== 'geaendert') || (a.rang || 0) - (b.rang || 0);
// Alles bekommt denselben Zeitpunkt. Daran erkennt die App später, was zusammen übernommen wurde.
export function uebernimmAlle(daten, karten, jetzt = zeitstempel()) {
  const alle = nimmbareKarten(daten, karten).flatMap(offenIn1).sort(fundfolge);
  let letzter = null;
  for (const v of alle) if (!liegenbleiber(daten, v) && uebernimmEinen(daten, v, jetzt)) letzter = v;
  return letzter;
}
// Zeilen, die die App danach selbst in den Projektverlauf schreibt, gehören mit zum Rückweg.
export function rueckwegMitVerlauf(daten, v, vorher) {
  const schon = new Set(daten.VORSCHLAG.filter(vorschlagLesbar).flatMap((x) => (x.inhalt.rueckweg || []).filter((r) => r.t === 'VERLAUF').map((r) => r.k)));
  const neue = daten.VERLAUF.filter((z) => !vorher.has(z.verlauf_id) && !schon.has(z.verlauf_id)).map((z) => ({ t: 'VERLAUF', k: z.verlauf_id }));
  if (neue.length) v.inhalt = { ...v.inhalt, rueckweg: [...(v.inhalt.rueckweg || []), ...neue] };
}
// Was zuletzt zusammen übernommen wurde: { am, zahl, karten } oder null
export function letzterSammelschritt(karten) {
  const je = new Map();
  for (const k of karten) for (const am of new Set(k.teile.filter((v) => v.entscheidung === 'übernommen').map((v) => v.entschieden_am))) je.set(am, [...(je.get(am) || []), k]);
  const [am, da] = [...je].filter(([, l]) => l.length > 1).sort(([a], [b]) => (a < b ? 1 : -1))[0] || [];
  return am ? { am, zahl: da.length, karten: da } : null;
}
export function nimmAlleZurueck(daten, karten, am) {
  const alle = karten.flatMap((k) => k.teile).filter((v) => v.entscheidung === 'übernommen' && v.entschieden_am === am).sort(fundfolge).reverse();
  for (const v of alle) nimmZurueck(daten, v.vorschlag_id);
  return alle.length;
}

// ---------- Für die Übersicht ----------

export function fundzahlen(daten, abgleich) {
  const alle = vorschlaegeZu(daten, abgleich.abgleich_id);
  return FUNDARTEN.map((art) => { const l = alle.filter((v) => v.art === art); const unklare = art === 'person' ? l.filter((v) => v.inhalt.unklar) : []; return { art, da: l.length, zahl: l.length - unklare.length || l.length, offen: l.filter((v) => !v.entschieden_am).length, unklar: unklare.filter((v) => !v.entschieden_am).length }; }).filter((x) => x.da);
}
// Für „Das ist neu“: Geändertes und Widersprüche zuerst. Was sich beim Einlesen von selbst erledigt hat, zählt als gleich geblieben.
export function sichtbareFunde(daten, abgleich) {
  const alle = vorschlaegeZu(daten, abgleich.abgleich_id);
  const gleich = (v) => v.entscheidung === 'erledigt' && v.inhalt.schonDa === true;
  const zuerst = (v) => (['geaendert', 'widerspruch'].includes(v.art) ? 0 : 1);
  return { zeigen: alle.filter((v) => !gleich(v)).sort((a, b) => zuerst(a) - zuerst(b)), gleich: (abgleich.unveraendert || 0) + alle.filter((v) => gleich(v) && v.art !== 'person').length };
}
export const zeitraum = (abgleich) => { const tage = unterlagenDer(abgleich).map((u) => u.datum).filter(istTagwert).sort(); return tage.length ? [tage[0], tage[tage.length - 1]] : null; };
export const heuteOderTag = (x) => heuteTag(new Date(x));
export const personZuVorschlag = (daten, v) => personMit(daten, (v.inhalt || {}).person_id);
