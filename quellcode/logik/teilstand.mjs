// Der Stand eines Teilprojekts als kleine Datei, und was das Hauptprojekt davon behält. Reine Logik.
// Nie dabei: Texte der Vorgaben, Notizen, Links, Bilder, Dateien, Archiv und Papierkorb.
import { N, T } from './sprache.mjs';
import { ohneVerdecktes } from './adresse.mjs';
import { eintragMit, frageGilt, meldezustand, zusatzMit } from './eintraege.mjs';
import { etappenVon } from './plan.mjs';
import { heuteTag } from './heute.mjs';
import { berichtsstand } from './bericht.mjs';
import { APP_VERSION, istPm, neueKennung, zeitstempel } from './projekt.mjs';
import { artVon, teilprojekteVon } from './team.mjs';
import { STANDFELDER, istZeit, passtZu } from './lesbar.mjs';
import { teststand } from './testuebersicht.mjs';
import { merkeVerlauf } from './verlauf.mjs';
import { fehlversuche } from './versuche.mjs';

export const STANDKENNUNG = 'AIanPlan-Stand';
// Erhöhen, sobald eine ältere App die Datei nicht mehr verstehen würde
export const STANDFASSUNG = 3;
export const MAX_STAND = 1024 * 1024;
const LAENGSTENS = 500;
const GEHOLTES_LAENGSTENS = 2000;
const NAME = 200;

export const glattText = (x, n) => { const s = ohneVerdecktes(x).replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s; };
// Eine Datei mit falscher Uhr verdrängt sonst alle späteren. Ein Tag Spielraum, denn ganz gleich gehen zwei Uhren nie.
export const EIN_TAG = 24 * 60 * 60 * 1000;
export const ausDerZukunft = (zeit, jetzt = Date.now()) => Date.parse(zeit) > jetzt + EIN_TAG;
export const istKennung = (x) => typeof x === 'string' && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(x);

// Freiwillig: Es steht nur da, wenn es etwas zu sagen gibt. Kommt es vor, versteht erst 0.22.0 die Datei, sonst bleibt sie auch für 0.21.0 lesbar.
const FREIWILLIG = ['nicht_bestanden'];

// ---------- Abgeben ----------

// Was von den Einträgen des Hauptprojekts hier erledigt ist, und bis wann das Teilprojekt alles kennt. Nur, wenn es solche Einträge gibt, sonst bleibt die Datei wie früher. null = keine
export function austauschFuerStand(daten) {
  const q = daten.PROJEKT[0];
  const zeilen = (daten.GEHOLT || []).filter((g) => !g.getrennt_am && g.hauptprojekt_id === q.hauptprojekt_id);
  if (artVon(daten) !== 'teil' || !q.abgabe_geholt_am) return null;
  const eintrag = (g) => { const e = g.eintrag_id ? eintragMit(daten, g.eintrag_id) : null; const zustand = meldezustand(daten, e); return { kennung: g.quelle_id, fassung: g.fassung, zustand, am: zustand !== 'offen' ? g.zustand_seit || e.geaendert_am : null, grund: zustand === 'verworfen' ? glattText(zusatzMit(daten, g.eintrag_id).grund, 1000) || null : null, zurueckgezogen: !!g.zurueckgezogen_am }; };
  // Geltendes zuerst, dann das zuletzt Zurückgezogene
  return { geholt_am: q.abgabe_geholt_am, eintraege: zeilen.sort((a, b) => !!a.zurueckgezogen_am - !!b.zurueckgezogen_am || String(b.zurueckgezogen_am).localeCompare(String(a.zurueckgezogen_am))).slice(0, GEHOLTES_LAENGSTENS).map(eintrag) };
}
function gelesenerAustausch(x) {
  if (!nurFelder(x, ['geholt_am', 'eintraege']) || !istZeit(x.geholt_am) || !Array.isArray(x.eintraege) || x.eintraege.length > GEHOLTES_LAENGSTENS) return null;
  const gut = (y) => nurFelder(y, ['kennung', 'fassung', 'zustand', 'am', 'grund', 'zurueckgezogen']) && istKennung(y.kennung) && Number.isInteger(y.fassung) && y.fassung > 0 && y.fassung < 1e6 && ['offen', 'erledigt', 'verworfen'].includes(y.zustand) && ((y.am ?? null) === null || istZeit(y.am)) && ((y.grund ?? null) === null || (typeof y.grund === 'string' && y.grund.length <= 1000)) && typeof y.zurueckgezogen === 'boolean';
  if (!x.eintraege.every(gut) || new Set(x.eintraege.map((y) => y.kennung)).size !== x.eintraege.length) return null;
  return { geholt_am: x.geholt_am, eintraege: x.eintraege.map((y) => ({ kennung: y.kennung, fassung: y.fassung, zustand: y.zustand, am: y.am ?? null, grund: glattText(y.grund, 1000) || null, zurueckgezogen: y.zurueckgezogen })) };
}

const standzeile = (felder, x) => Object.fromEntries(Object.entries(felder).map(([k, art]) => { const w = typeof art === 'number' ? glattText(x[k], art) || null : x[k] ?? null; return [k, w !== null && passtZu(art, w) ? w : null]; }).filter(([k, w]) => w !== null || !FREIWILLIG.includes(k)));

// ---------- Zeiten, auch wenn die Uhr einmal falsch ging ----------

export const nachher = (zeit) => zeitstempel(new Date(Date.parse(zeit) + 1000));
// Von wann der Inhalt dieses Teilprojekts ist. Liegt die letzte Änderung vor dem letzten Abgeben, ging die Uhr damals vor: Geändert wurde danach.
function inhaltszeit(daten, jetzt) {
  const { geaendert_am: geaendert, stand_abgegeben_am: abgegeben } = daten.PROJEKT[0];
  return abgegeben && !ausDerZukunft(abgegeben, jetzt) && Date.parse(geaendert) < Date.parse(abgegeben) ? nachher(abgegeben) : geaendert;
}
// Die Zeit für eine Änderung in einem Teilprojekt. Sie geht nie zurück, sonst hielte das Hauptprojekt den neuen Stand für einen alten.
// bisher: von wann der Inhalt vor der Änderung war. Was mehr als einen Tag in der Zukunft liegt, zählt nicht.
export function folgezeit(daten, jetzt = zeitstempel(), bisher = inhaltszeit(daten, Date.parse(jetzt))) {
  return artVon(daten) === 'teil' && bisher && !ausDerZukunft(bisher, Date.parse(jetzt)) && Date.parse(jetzt) <= Date.parse(bisher) ? nachher(bisher) : jetzt;
}
// Achtet je geöffnetem Projekt darauf, dass geaendert_am nicht zurückgeht. Liefert eine Funktion, die nach jeder Änderung läuft.
// Solange die Uhr hinter der letzten Änderung liegt, geht es von dort im selben Takt weiter, nach einer Pause um eine Sekunde. So eilt die Zeit auch bei vielen Eingaben nicht davon.
export function zeitwaechter(daten) {
  let bisher = inhaltszeit(daten, Infinity);
  let vorhin = Infinity;
  return () => {
    const p = daten.PROJEKT[0];
    const roh = p.geaendert_am;
    if (artVon(daten) !== 'teil' || roh === bisher || !bisher || ausDerZukunft(bisher, Date.parse(roh)) || Date.parse(roh) >= Date.parse(bisher)) { bisher = roh; vorhin = Infinity; return; }
    const seitdem = Date.parse(roh) - vorhin;
    vorhin = Date.parse(roh);
    p.geaendert_am = bisher = seitdem >= 0 && seitdem <= 60000 ? zeitstempel(new Date(Date.parse(bisher) + seitdem)) : nachher(bisher);
  };
}

// Nach dem Abgeben. Die Zeit merkt sich jedes Teilprojekt, damit der nächste Stand jünger ist. datei: was wirklich hinausging. Was sich seitdem geändert hat, ist noch nicht gemeldet.
export function merkeStandAbgabe(daten, datei) {
  const q = daten.PROJEKT[0];
  if (artVon(daten) !== 'teil' || datei.hauptprojekt.id !== q.hauptprojekt_id) return false;
  const zeit = datei.erstellt_am;
  const gemeldet = new Map(((datei.austausch || {}).eintraege || []).map((x) => [x.kennung, x]));
  for (const g of daten.GEHOLT || []) { const x = !g.getrennt_am && g.hauptprojekt_id === q.hauptprojekt_id && gemeldet.get(g.quelle_id); if (x) Object.assign(g, { gemeldet: x.zustand, gemeldet_am: zeit, gemeldet_seit: x.am }); }
  Object.assign(q, { stand_abgegeben_am: zeit, geaendert_am: Date.parse(q.geaendert_am) > Date.parse(zeit) ? q.geaendert_am : zeit });
  return true;
}
// Jeder neue Stand ist jünger als der letzte abgegebene und nie älter als sein Inhalt, auch wenn die Uhr inzwischen zurückgestellt ist.
function neueStandzeit(daten, jetzt) {
  const { stand_abgegeben_am: letzter } = daten.PROJEKT[0];
  const inhalt = inhaltszeit(daten, Date.parse(jetzt));
  const zeit = inhalt && !ausDerZukunft(inhalt, Date.parse(jetzt)) && Date.parse(inhalt) > Date.parse(jetzt) ? inhalt : jetzt;
  return letzter && !ausDerZukunft(letzter, Date.parse(jetzt)) && Date.parse(letzter) >= Date.parse(zeit) ? nachher(letzter) : zeit;
}
// Nur für Teilprojekte. Liefert { datei, fehlt }. fehlt: wie viele Zeilen nicht mehr hineinpassten
export const baueStanddatei = (daten, jetzt = new Date()) => standMitZeit(daten, jetzt, neueStandzeit(daten, zeitstempel(jetzt)));
function standMitZeit(daten, jetzt, erstellt_am) {
  const q = daten.PROJEKT[0];
  const s = berichtsstand(daten, jetzt);
  const aktiv = (id) => (eintragMit(daten, id) || {}).ablage === 'aktiv';
  const etappennamen = new Set(etappenVon(daten).map((e) => N(e)));
  const mitEtappe = (x) => ({ ...x, etappe: etappennamen.has(x.etappe) ? x.etappe : null });
  // Eine Entscheidung zu etwas, das im Archiv oder Papierkorb liegt, bleibt hier.
  const gilt = (e) => { const v = daten.VERLAUF.find((z) => z.verlauf_id === e.id); return !v || ((!v.eintrag_id || aktiv(v.eintrag_id)) && (!v.rueckfrage_id || frageGilt(daten, v.rueckfrage_id))); };
  const roh = {
    etappen: s.etappen.map((e) => ({ ...e, stand: e.zu ? 'zu' : e.laeuft ? 'laeuft' : 'offen' })),
    termine: s.termine.filter((t) => !t.vorbei).map(mitEtappe),
    aufgaben: s.aufgaben.filter((a) => !a.archiv).map(mitEtappe).sort((a, b) => a.zu - b.zu),
    aenderungen: s.aenderungen.filter((a) => !a.archiv && !a.zu).map(mitEtappe),
    // „Erneut prüfen“ zählt als noch zu prüfen, nicht als nicht bestanden.
    tests: s.tests.map((t) => ({ ...mitEtappe(t), ergebnis: teststand(daten, t.id) === 'erneut' ? null : t.ergebnis, nicht_bestanden: fehlversuche(daten, t.id) || null })),
    entscheidungen: s.entscheidungen.filter(gilt),
    fragen: s.fragen.filter((f) => !f.zu && frageGilt(daten, f.id)),
  };
  const stand = {};
  let fehlt = 0;
  for (const [liste, felder] of Object.entries(STANDFELDER)) {
    const zeilen = roh[liste].map((x) => standzeile(felder, x)).filter((x) => x.titel);
    fehlt += Math.max(0, zeilen.length - LAENGSTENS);
    stand[liste] = zeilen.slice(0, LAENGSTENS);
  }
  const austausch = austauschFuerStand(daten);
  return { fehlt, datei: { art: STANDKENNUNG, fassung: austausch ? STANDFASSUNG : stand.tests.some((t) => t.nicht_bestanden) ? 2 : 1, app: APP_VERSION, erstellt_am,
    hauptprojekt: { id: q.hauptprojekt_id, name: glattText(q.hauptprojekt_name, NAME) || T('hauptprojekt') },
    teilprojekt: { id: q.projekt_id, name: glattText(q.name, NAME), zustaendig: glattText(q.zustaendig, NAME) || null, projekttyp: istPm(daten) ? 'projektmanagement' : 'anwendung' }, stand, ...(austausch ? { austausch } : {}) } };
}
// Ein Stand von diesem Gerät trägt die Zeit, zu der das Teilprojekt zuletzt geändert wurde. So verdrängt eine liegen gebliebene Kopie nie den neueren Stand aus einer Datei.
// jetzt: Stand die Uhr hier einmal um mehr als einen Tag vor, soll das den Austausch nicht aufhalten.
export function standVonHier(daten, jetzt = Infinity) {
  const zeit = inhaltszeit(daten, jetzt);
  const gilt = ausDerZukunft(zeit, jetzt) ? zeitstempel(new Date(jetzt)) : zeit;
  return standMitZeit(daten, new Date(Math.min(Date.parse(gilt), jetzt)), gilt).datei;
}
// Hat das Teilprojekt auf diesem Gerät einen neueren Stand als den eingelesenen? Ging seine Uhr um mehr als einen Tag vor, zählt es wie von jetzt, aber höchstens einmal am Tag als neu.
export function hatNeuerenStand(daten, eingelesen, jetzt = Date.now()) {
  if (ausDerZukunft(eingelesen.erstellt_am, jetzt)) return true;
  const zeit = inhaltszeit(daten, jetzt);
  return ausDerZukunft(zeit, jetzt) ? ausDerZukunft(zeitstempel(new Date(jetzt)), Date.parse(eingelesen.erstellt_am)) : Date.parse(zeit) > Date.parse(eingelesen.erstellt_am);
}
export const standAlsBytes = (datei) => new TextEncoder().encode(JSON.stringify(datei, null, 2) + '\n');
// Zeichen, die Windows in Dateinamen nicht erlaubt, fallen weg. Der Rest bleibt lesbar.
export const standname = (name) => glattText(String(name).replace(/[\\/:*?"<>|]+/g, ' '), 80).replace(/[. ]+$/, '') || T('teilprojekt');
export const standdateiname = (daten, jetzt = new Date()) => T('standdatei-name', standname(daten.PROJEKT[0].name), heuteTag(jetzt));

// ---------- Einlesen ----------

export const nurFelder = (x, namen) => !!x && typeof x === 'object' && !Array.isArray(x) && Object.keys(x).every((k) => namen.includes(k));
function gepruefteListe(liste, felder) {
  if (!Array.isArray(liste) || liste.length > LAENGSTENS) return null;
  const aus = [];
  for (const x of liste) {
    if (!nurFelder(x, Object.keys(felder)) || typeof x.titel !== 'string' || !x.titel.trim()) return null;
    if (Object.entries(felder).some(([k, art]) => (x[k] ?? null) !== null && !passtZu(art, x[k]))) return null;
    const zeile = standzeile(felder, x);
    // Ein Titel nur aus unsichtbaren Zeichen ist keiner.
    if (!zeile.titel) return null;
    aus.push(zeile);
  }
  return aus;
}

// eigen: Kennung des Hauptprojekts. Liefert { teil } oder { fehler, name }: gross, keine, neuer, kaputt, fremd oder zukunft. Ändert nichts.
export function liesStanddatei(bytes, eigen, jetzt = Date.now()) {
  if (bytes.length > MAX_STAND) return { fehler: 'gross' };
  let text;
  let x;
  try { text = new TextDecoder('utf-8', { fatal: true }).decode(bytes); } catch { return { fehler: 'keine' }; }
  try { x = JSON.parse(text); } catch { return { fehler: text.includes('"' + STANDKENNUNG + '"') ? 'kaputt' : 'keine' }; }
  if (x && x.art === 'AIanPlan-Abgabe') return { fehler: 'abgabe' };
  if (!x || typeof x !== 'object' || x.art !== STANDKENNUNG) return { fehler: 'keine' };
  if (Number.isInteger(x.fassung) && x.fassung > STANDFASSUNG) return { fehler: 'neuer' };
  const name = (y) => typeof y === 'string' && y.length <= NAME && !!y.trim();
  const { hauptprojekt: h, teilprojekt: t } = x;
  if (!Number.isInteger(x.fassung) || x.fassung < 1 || !nurFelder(x, ['art', 'fassung', 'app', 'erstellt_am', 'hauptprojekt', 'teilprojekt', 'stand', 'austausch']) || !istZeit(x.erstellt_am) || (x.app !== undefined && !(typeof x.app === 'string' && x.app.length < 30))
    || !nurFelder(h, ['id', 'name']) || !istKennung(h.id) || !name(h.name) || !nurFelder(t, ['id', 'name', 'zustaendig', 'projekttyp']) || !istKennung(t.id) || !name(t.name)
    || ((t.zustaendig ?? null) !== null && !name(t.zustaendig)) || !['anwendung', 'projektmanagement'].includes(t.projekttyp) || !nurFelder(x.stand, Object.keys(STANDFELDER))) return { fehler: 'kaputt' };
  const stand = {};
  for (const [liste, felder] of Object.entries(STANDFELDER)) { const l = gepruefteListe(x.stand[liste] ?? [], felder); if (!l) return { fehler: 'kaputt' }; stand[liste] = l; }
  const austausch = x.austausch === undefined ? null : gelesenerAustausch(x.austausch);
  if (x.austausch !== undefined && (!austausch || x.fassung < 3)) return { fehler: 'kaputt' };
  if (h.id !== eigen || t.id === eigen) return { fehler: 'fremd', name: glattText(h.name, NAME) };
  if (ausDerZukunft(x.erstellt_am, jetzt)) return { fehler: 'zukunft', name: glattText(t.name, NAME) };
  return { teil: { teilprojekt_id: t.id, name: glattText(t.name, NAME) || T('teilprojekt'), zustaendig: glattText(t.zustaendig, NAME) || null, projekttyp: t.projekttyp, erstellt_am: x.erstellt_am, stand, ...(austausch ? { austausch } : {}) } };
}

// In einem gemeinsamen Ordner liegen auch Dateien für andere. Sind sie beschädigt, geht das hier niemanden etwas an. feld: hauptprojekt oder teilprojekt
export function istFuerAndere(bytes, feld, eigen) {
  const m = new TextDecoder().decode(bytes).match(new RegExp('"' + feld + '"\\s*:\\s*\\{[^{}]{0,600}?"id"\\s*:\\s*"([0-9a-f-]{36})"', 'i'));
  return !!m && m[1].toLowerCase() !== String(eigen).toLowerCase();
}

const standZu = (daten, teilId) => (daten.TEILSTAND || []).find((z) => z.teilprojekt_id === teilId) || null;
// neu, ersetzt, derselbe oder aelter
export function standlage(daten, teil) {
  const da = standZu(daten, teil.teilprojekt_id);
  if (!da) return 'neu';
  // Bis 0.27.0 ließ sich auch ein Stand mit falscher Uhr einlesen. Er sperrt den nächsten nicht.
  if (ausDerZukunft(da.erstellt_am, Date.parse(da.eingelesen_am))) return 'ersetzt';
  const [a, b] = [Date.parse(teil.erstellt_am), Date.parse(da.erstellt_am)];
  return a === b ? 'derselbe' : a < b ? 'aelter' : 'ersetzt';
}
export const zeitwort = (zeit) => { const d = new Date(zeit); const zwei = (n) => String(n).padStart(2, '0'); return zwei(d.getDate()) + '.' + zwei(d.getMonth() + 1) + '.' + d.getFullYear() + ', ' + zwei(d.getHours()) + ':' + zwei(d.getMinutes()); };
// Der Austausch steht danach in ABGABE, siehe uebernimmMeldungen in abgabe.mjs.
export function nimmStand(daten, { austausch, ...teil }, jetzt = zeitstempel()) {
  const p = daten.PROJEKT[0];
  daten.TEILSTAND = (daten.TEILSTAND || []).filter((z) => z.teilprojekt_id !== teil.teilprojekt_id);
  daten.TEILSTAND.push({ teilstand_id: neueKennung(), projekt_id: p.projekt_id, ...teil, eingelesen_am: jetzt });
  merkeVerlauf(daten, 'Geändert', 'Stand von „' + teil.name + '“ eingelesen', { text: 'Stand vom ' + zeitwort(teil.erstellt_am) + '.' }, jetzt);
  p.geaendert_am = jetzt;
}
export function entferneStand(daten, teilId, jetzt = zeitstempel()) {
  if (!standZu(daten, teilId)) return false;
  daten.TEILSTAND = daten.TEILSTAND.filter((z) => z.teilprojekt_id !== teilId);
  daten.PROJEKT[0].geaendert_am = jetzt;
  return true;
}

// ---------- Zeigen ----------

// Eine Zeile je Teilprojekt, nach Namen. teil: der eingelesene Stand oder null. hier: das Teilprojekt auf diesem Rechner oder null
export function standzeilen(daten, alle = []) {
  const hier = teilprojekteVon(alle, daten.PROJEKT[0].projekt_id);
  const zeilen = (daten.TEILSTAND || []).map((teil) => ({ id: teil.teilprojekt_id, name: teil.name, wer: teil.zustaendig, teil, hier: hier.find((x) => x.id === teil.teilprojekt_id) || null }));
  for (const x of hier) { const q = x.daten.PROJEKT[0]; if (!q.archiviert_am && !zeilen.some((z) => z.id === x.id)) zeilen.push({ id: x.id, name: q.name, wer: q.zustaendig || null, teil: null, hier: x }); }
  return zeilen.sort((a, b) => String(a.name).localeCompare(String(b.name), 'de'));
}
export const kannStandAbgeben = (daten) => artVon(daten) === 'teil';
