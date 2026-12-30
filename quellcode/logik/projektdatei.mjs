// Projektdatei bauen und lesen.
import { T } from './sprache.mjs';
import { DATENTABELLEN, FORMAT_NR } from './datenmodell.mjs';
import { DateiFehler, inhaltsverzeichnis, liesEintrag, schreibeZip } from './zip.mjs';
import { pruefeDaten } from './pruefen.mjs';
import { baueUm } from './umbau.mjs';
import { entschluessle, sindSchluesseldaten, verschluessle } from './schluessel.mjs';
import { APP_VERSION, MAX_ANHANG } from './projekt.mjs';

// Neue Projektdateien enden so. Bis 0.15.0 war es „.cockpit.zip“, gelesen werden beide.
export const ENDUNG = '.plan.zip';

export function dateinameFuer(projektname) {
  let n = String(projektname).replace(/[\u0000-\u001f\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim();
  n = [...n].slice(0, 80).join('').replace(/^[. ]+|[. ]+$/g, '');
  if (!n || /^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(n)) n = T('projekt-2', n);
  return n.trim() + ENDUNG;
}

export function baueProjektdatei(daten, anhaenge) {
  const text = (x) => new TextEncoder().encode(JSON.stringify(x, null, 1));
  const kopf = { format_nr: FORMAT_NR, app_version: APP_VERSION, verschluesselt: false, schluesseldaten: null };
  const liste = [{ name: 'kopf.json', daten: text(kopf) }, { name: 'daten.json', daten: text(daten) }];
  for (const a of daten.ANHANG) {
    if (a.typ === 'datei' && anhaenge.has(a.anhang_id)) liste.push({ name: 'anhaenge/' + a.anhang_id, daten: anhaenge.get(a.anhang_id) });
  }
  return schreibeZip(liste);
}

// Mit Passwort: „kopf.json“ bleibt lesbar, alles andere ist einzeln verschlüsselt.
export async function baueGeschuetzt(daten, anhaenge, { schluessel, schluesseldaten }) {
  // Vor dem ersten Warten festhalten, sonst mischen sich spätere Eingaben hinein.
  const text = new TextEncoder().encode(JSON.stringify(daten, null, 1));
  const teile = daten.ANHANG.filter((a) => a.typ === 'datei' && anhaenge.has(a.anhang_id)).map((a) => ['anhaenge/' + a.anhang_id, anhaenge.get(a.anhang_id)]);
  const kopf = { format_nr: FORMAT_NR, app_version: APP_VERSION, verschluesselt: true, schluesseldaten };
  const liste = await Promise.all([['daten.bin', text], ...teile].map(async ([name, b]) => ({ name, daten: await verschluessle(schluessel, name, b) })));
  return schreibeZip([{ name: 'kopf.json', daten: new TextEncoder().encode(JSON.stringify(kopf, null, 1)) }, ...liste]);
}

// „kopf.json“ ist immer winzig. Ab dieser ausgepackten Größe insgesamt entscheidet der Nutzer, ob die Datei geöffnet wird.
const MAX_KOPF = 64 * 1024;
export const UNGEWOEHNLICH_GROSS = 200 * 1024 * 1024;

async function liesJson(bytes, eintraege, name, hoechstens, umwandeln = async (x) => x) {
  if (!eintraege.has(name)) throw new DateiFehler(T('das-ist-keine-projektdatei', name));
  const roh = await umwandeln(await liesEintrag(bytes, eintraege.get(name), hoechstens));
  try {
    return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(roh));
  } catch {
    throw new DateiFehler(T('die-datei-ist-beschaedigt', name));
  }
}

// Liefert { kopf, daten, anhaenge, fehler }. Unlesbares löst einen DateiFehler aus.
// Zuerst wird nur „kopf.json“ gelesen. Was nicht zu einer Projektdatei gehört, wird nie entpackt.
// darfGross(bytes) entscheidet, ob eine ungewöhnlich große Datei geöffnet wird.
// holeGeheimnis(schluesseldaten) fragt nach dem Passwort und liefert das Geheimnis oder null.
export async function liesProjektdatei(bytes, darfGross = () => false, holeGeheimnis = async () => null) {
  const { eintraege, kopf } = await liesKopf(bytes);
  const haupt = kopf.verschluesselt ? 'daten.bin' : 'daten.json';

  const gesamt = [...eintraege].filter(([n]) => n === haupt || n.startsWith('anhaenge/')).reduce((s, [, e]) => s + e.groesse, 0);
  if (gesamt > UNGEWOEHNLICH_GROSS && !await darfGross(gesamt)) throw new DateiFehler(T('die-datei-wurde-nicht'));
  const geheimnis = kopf.verschluesselt ? await holeGeheimnis(kopf.schluesseldaten) : null;
  if (kopf.verschluesselt && !geheimnis) throw new DateiFehler(T('diese-projektdatei-ist-mit'));
  const oeffne = (name) => async (x) => {
    if (!geheimnis) return x;
    try { return await entschluessle(geheimnis.schluessel, name, x); } catch { throw new DateiFehler(T('die-datei-ist-beschaedigt-2', name)); }
  };
  const daten = await liesJson(bytes, eintraege, haupt, undefined, oeffne(haupt));
  if (!daten || typeof daten !== 'object' || Array.isArray(daten)) throw new DateiFehler(T('die-datei-ist-beschaedigt-3', haupt));
  for (const t of DATENTABELLEN) {
    if (daten[t.name] === undefined) daten[t.name] = [];
    if (!Array.isArray(daten[t.name]) || daten[t.name].some((z) => !z || typeof z !== 'object' || Array.isArray(z))) throw new DateiFehler(T('die-datei-ist-beschaedigt-4', t.name));
  }
  const p = daten.PROJEKT;
  if (p.length !== 1) throw new DateiFehler(T('die-datei-ist-beschaedigt-5', p.length));
  if (typeof p[0].projekt_id !== 'string' || !p[0].projekt_id || typeof p[0].name !== 'string' || !p[0].name.trim()) throw new DateiFehler(T('die-datei-ist-beschaedigt-6'));

  try { baueUm(daten, kopf.format_nr); } catch (e) {
    throw new DateiFehler(T('die-datei-hat-das-aeltere', kopf.format_nr, e.message));
  }

  const anhaenge = new Map();
  const fehler = [];
  const bekannt = new Set(daten.ANHANG.map((a) => a.anhang_id));
  for (const [n, e] of eintraege) {
    if (!n.startsWith('anhaenge/')) continue;
    const id = n.slice('anhaenge/'.length);
    if (bekannt.has(id)) anhaenge.set(id, await oeffne(n)(await liesEintrag(bytes, e, MAX_ANHANG + (geheimnis ? 28 : 0))));
    else fehler.push({ stelle: n, schluessel: n, text: T('zu-dieser-datei-gibt-es-2') });
  }
  return { kopf, daten, anhaenge, geheimnis, fehler: [...pruefeDaten(daten, anhaenge), ...fehler] };
}

// Zu welchem Projekt gehört diese Datei? Liefert { id, format }, { unklar: true } bei einer geschützten Datei ohne bekanntes Passwort oder einer aus einer neueren Version, oder null, wenn es keine Projektdatei ist.
// geheimnisZu(schluesseldaten) fragt den Nutzer nie, sondern liefert nur, was das Fenster schon weiß.
export async function kennungIn(bytes, geheimnisZu = async () => null) {
  let geschuetzt = false;
  try {
    const { eintraege, kopf } = await liesKopf(bytes);
    geschuetzt = kopf.verschluesselt;
    const geheimnis = geschuetzt ? await geheimnisZu(kopf.schluesseldaten) : null;
    if (geschuetzt && !geheimnis) return { unklar: true };
    const name = geschuetzt ? 'daten.bin' : 'daten.json';
    if (eintraege.has(name) && eintraege.get(name).groesse > UNGEWOEHNLICH_GROSS) return { unklar: true };
    const daten = await liesJson(bytes, eintraege, name, undefined, async (x) => (geheimnis ? entschluessle(geheimnis.schluessel, name, x) : x));
    return { id: daten.PROJEKT[0].projekt_id, format: kopf.format_nr };
  } catch (e) { return geschuetzt || (e && e.neuer) ? { unklar: true } : null; }
}

// Liest nur, was ohne Passwort zu lesen ist. Liefert { eintraege, kopf }.
export async function liesKopf(bytes) {
  let eintraege = inhaltsverzeichnis(bytes);
  if (!eintraege.has('kopf.json')) {
    // Neu gepackt, und alles liegt in einem Unterordner
    const k = [...eintraege.keys()].filter((n) => /^[^/]+\/kopf\.json$/.test(n));
    if (k.length === 1) {
      const vorne = k[0].slice(0, -'kopf.json'.length);
      eintraege = new Map([...eintraege].filter(([n]) => n.startsWith(vorne)).map(([n, x]) => [n.slice(vorne.length), x]));
    }
  }
  const kopf = await liesJson(bytes, eintraege, 'kopf.json', MAX_KOPF);
  if (!kopf || !Number.isInteger(kopf.format_nr) || kopf.format_nr < 1) throw new DateiFehler(T('die-datei-ist-beschaedigt-7'));
  if (kopf.format_nr > FORMAT_NR) throw Object.assign(new DateiFehler(T('diese-projektdatei-stammt', typeof kopf.app_version === 'string' ? ' (' + kopf.app_version + ')' : '')), { neuer: true });
  if (kopf.verschluesselt && !sindSchluesseldaten(kopf.schluesseldaten)) throw new DateiFehler(T('die-datei-ist-beschaedigt-8'));
  return { eintraege, kopf };
}
