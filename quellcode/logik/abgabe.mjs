// Austausch zwischen Hauptprojekt und Teilprojekten: zuordnen, abgeben, holen, übernehmen. Reine Logik.
// Eine Abgabe-Datei enthält immer alles, was für ein Teilprojekt gilt, dazu alles Zurückgezogene, das dort noch nicht bestätigt ist. Eine verpasste Datei macht deshalb nichts.
// Nie dabei: Notizen, „Links und Anhänge“, Bilder, Dateien, Personen.
import { T } from './sprache.mjs';
import { ohneVerdecktes, pruefeAdresse } from './adresse.mjs';
import { eintragMit, istAbgeschlossen, istVerworfen, legeAb, meldezustand, neuerEintrag, partnerVon, setzeFeld, statusListe, statusMitName, zusatzMit } from './eintraege.mjs';
import { heuteTag } from './heute.mjs';
import { ABGABEFELDER, LINKS_HOECHSTENS, TEXT_HOECHSTENS, abgabeLesbar, istZeit } from './lesbar.mjs';
import { wechsleStatus } from './paar.mjs';
import { APP_VERSION, istPm, neueKennung, zeitstempel } from './projekt.mjs';
import { neueAenderung, ordneEtappen } from './schleife.mjs';
import { artVon } from './team.mjs';
import { ichPerson } from './personen.mjs';
import { MAX_STAND, ausDerZukunft, folgezeit, glattText, istKennung, nachher, nurFelder, standname, standzeilen } from './teilstand.mjs';
import { merkeVerlauf } from './verlauf.mjs';
import { abgabeZu, geholtesZu, geltendeAbgabe, teilprojektVon, vomHauptprojekt } from './zuordnung.mjs';

export const ABGABEKENNUNG = 'AIanPlan-Abgabe';
// Erhöhen, sobald eine ältere App die Datei nicht mehr verstehen würde
export const ABGABEFASSUNG = 1;
const EINTRAEGE_HOECHSTENS = 500;
const ABGABEARTEN = ['aufgabe', 'aenderung'];
export const kannAbgegebenWerden = (e) => !!e && ABGABEARTEN.includes(e.art);

// ---------- Zuordnen ----------

// Die Teilprojekte, die das Hauptprojekt kennt, ohne archivierte: [{ id, name }]
export const teilwahl = (daten, alle = []) => (artVon(daten) !== 'haupt' ? [] : standzeilen(daten, alle).filter((z) => !z.hier || !z.hier.daten.PROJEKT[0].archiviert_am).map(({ id, name }) => ({ id, name })));

// teil: { id, name } oder null für „Dieses Projekt“. Text und Links bleiben in jedem Fall erhalten.
export function setzeTeilprojekt(daten, id, teil, jetzt = zeitstempel()) {
  const e = eintragMit(daten, id);
  const z = zusatzMit(daten, id);
  if (artVon(daten) !== 'haupt' || !kannAbgegebenWerden(e) || (z.teilprojekt_id || null) === (teil ? teil.id : null)) return false;
  Object.assign(z, { teilprojekt_id: teil ? teil.id : null, teilprojekt_name: teil ? teil.name : null });
  // Auf „Heute“ steht nur, was man selbst abhaken kann.
  if (teil) Object.assign(z, { heute_am: null, heute_rang: null }, e.art === 'aufgabe' ? { person_id: null } : {});
  e.geaendert_am = jetzt;
  daten.PROJEKT[0].geaendert_am = jetzt;
  return true;
}

export const teillinks = (daten, id) => zusatzMit(daten, id).teil_links || [];
// Löst einen Fehler mit einer lesbaren Meldung aus, wenn die Adresse nicht erlaubt ist.
export function neuerTeillink(daten, id, { name = '', adresse = '' }, jetzt = zeitstempel()) {
  const { adresse: gut } = pruefeAdresse(adresse);
  const links = teillinks(daten, id);
  if (gut.length > 2000) throw new Error(T('teillink-zu-lang'));
  if (links.length >= LINKS_HOECHSTENS) throw new Error(T('teillinks-voll', LINKS_HOECHSTENS));
  return setzeFeld(daten, id, 'teil_links', [...links, { name: glattText(name, 300) || null, adresse: gut }], jetzt);
}
export const entferneTeillink = (daten, id, nummer, jetzt = zeitstempel()) => { const l = teillinks(daten, id).filter((_, i) => i !== nummer); return setzeFeld(daten, id, 'teil_links', l.length ? l : null, jetzt); };

// ---------- Inhalt eines Eintrags ----------

// Umbrüche bleiben, unsichtbare Zeichen fallen weg.
const mehrzeiler = (x) => { const s = String(x ?? '').split(/\r\n|\r|\n/).map((z) => ohneVerdecktes(z).trimEnd()).join('\n').trim(); return s.length > TEXT_HOECHSTENS ? s.slice(0, TEXT_HOECHSTENS - 1).trimEnd() + '…' : s; };
const abgabeSauber = (art, x) => ({ ...Object.fromEntries(Object.entries(ABGABEFELDER[art]).map(([k, w]) => [k, (typeof w !== 'number' ? x[k] : w === TEXT_HOECHSTENS ? mehrzeiler(x[k]) : glattText(x[k], w)) || null])), links: (x.links || []).map((l) => ({ name: glattText(l.name, 300) || null, adresse: l.adresse })) });
export function abgabeinhalt(daten, id) {
  const e = eintragMit(daten, id);
  const z = zusatzMit(daten, id);
  return abgabeSauber(e.art, { ...z, titel: e.titel, termin: z.faellig_am, klasse: z.klasse === 'fehler' ? 'fehler' : 'wunsch', text: z.teil_text, links: z.teil_links });
}
// Die Priorität ist nur der Startwert. Ändert sie sich, ist der Eintrag nicht „Geändert“.
const vergleichswert = (art, x) => { const { prioritaet, ...rest } = abgabeSauber(art, x || {}); return JSON.stringify(rest); };
export const gleicherAbgabeinhalt = (art, a, b) => vergleichswert(art, a) === vergleichswert(art, b);
// Welche Felder sich unterscheiden, zum Zeigen von „Vorher“ und „Jetzt“
export const geaenderteFelder = (art, a, b) => { const [x, y] = [abgabeSauber(art, a), abgabeSauber(art, b)]; return Object.keys(y).filter((k) => k !== 'prioritaet' && JSON.stringify(x[k]) !== JSON.stringify(y[k])); };
const gekuerzt = (daten, id) => { const z = zusatzMit(daten, id); return ['wo', 'ist', 'soll', 'schritte', 'bleibt_gleich', 'teil_text'].some((k) => String(z[k] || '').length > TEXT_HOECHSTENS + 100); };

// ---------- Wie es im Hauptprojekt steht ----------

// Ist er hier noch dafür vorgesehen? Archiviert, gelöscht oder anders zugeordnet heißt zurückgezogen. Erledigtes darf im Archiv liegen.
const giltFuer = (daten, id, teilId) => { const e = eintragMit(daten, id); return !!e && (teilprojektVon(daten, id) || {}).id === teilId && (e.ablage === 'aktiv' || (e.ablage === 'archiv' && istAbgeschlossen(daten, e))); };
const angekommen = (a) => (a.bestaetigt_fassung || 0) === a.fassung;

// Was das nächste Abgeben einer Zeile mitteilt: neu, geaendert, wieder, zurueck oder leer
function wasOffen(daten, id, teilId) {
  const a = abgabeZu(daten, id, teilId);
  const gilt = giltFuer(daten, id, teilId);
  const lebt = !!a && !a.zurueckgezogen_am;
  if (!gilt) return lebt || (a && (a.bestaetigt_fassung || 0) > a.fassung) ? 'zurueck' : '';
  const e = eintragMit(daten, id);
  if (!lebt) return istAbgeschlossen(daten, e) ? '' : 'neu';
  if (a.geoeffnet_am && !a.geoeffnet_fassung) return 'wieder';
  // Kennt das Teilprojekt mehr als dieses Projekt, liegt hier ein älterer Stand. Dann gilt, was hier steht, und es geht neu hinaus.
  return !gleicherAbgabeinhalt(e.art, a.inhalt, abgabeinhalt(daten, id)) || (a.bestaetigt_fassung || 0) > a.fassung ? 'geaendert' : '';
}

const idsFuer = (daten, teilId) => [...new Set([...daten.EINTRAG.filter((e) => kannAbgegebenWerden(e) && (teilprojektVon(daten, e.eintrag_id) || {}).id === teilId).map((e) => e.eintrag_id), ...(daten.ABGABE || []).filter((a) => a.teilprojekt_id === teilId).map((a) => a.eintrag_id)])];

// Alle Zeilen einer Gruppe auf der Seite „Teilprojekte“: { id, eintrag, abgabe, art, titel, termin, zustand, was, hinweis }
export const eintraegeFuer = (daten, teilId) => idsFuer(daten, teilId).map((id) => zeileFuer(daten, id, teilId)).filter(Boolean);
function zeileFuer(daten, id, teilId, heute = heuteTag()) {
  const e = eintragMit(daten, id);
  const a = abgabeZu(daten, id, teilId);
  const gilt = giltFuer(daten, id, teilId);
  const was = wasOffen(daten, id, teilId);
  // Zurückgezogenes steht nur da, bis das Teilprojekt es weiß.
  if (!gilt && !(was || (a && a.zurueckgezogen_am && !angekommen(a)))) return null;
  const x = gilt ? { titel: e.titel, termin: zusatzMit(daten, id).faellig_am || null, klasse: zusatzMit(daten, id).klasse } : a.inhalt;
  const zu = gilt && istAbgeschlossen(daten, e);
  const neuer = a && !a.zurueckgezogen_am && !angekommen(a);
  const zustand = !gilt ? 'zurueck' : was === 'neu' ? 'neu' : was ? was : !a || a.zurueckgezogen_am ? (istVerworfen(daten, e) ? 'verworfen' : 'erledigt')
    : neuer && a.geoeffnet_fassung > (a.bestaetigt_fassung || 0) ? 'wieder' : neuer && a.fassung > (a.neu_fassung || 1) ? 'geaendert'
      : zu ? (istVerworfen(daten, e) ? 'verworfen' : 'erledigt') : x.termin && x.termin < heute ? 'spaet' : 'offen';
  // Der gelbe Hinweis: schon abgegeben und dann zurückgezogen, geändert oder wieder geöffnet, und dort weiß es noch niemand.
  const art = ['zurueck', 'geaendert', 'wieder'].includes(zustand) && a ? zustand : '';
  return { id, teilId, eintrag: e, abgabe: a, art: e ? e.art : a.art, titel: x.titel, termin: x.termin || null, klasse: x.klasse || null, zustand, was, hinweis: art ? { art, abgeben: !!was } : null };
}
// Was an einem Eintrag in seiner Liste steht: wem er gehört, sein Zustand und gelbe Hinweise, auch vom bisherigen Teilprojekt. null = nichts davon
export function teillage(daten, id) {
  if (artVon(daten) !== 'haupt') return null;
  const teil = teilprojektVon(daten, id);
  const jetzt = teil ? zeileFuer(daten, id, teil.id) : null;
  const frueher = (daten.ABGABE || []).filter((a) => a.eintrag_id === id && a.teilprojekt_id !== (teil || {}).id).map((a) => zeileFuer(daten, id, a.teilprojekt_id)).filter(Boolean);
  const hinweise = [jetzt, ...frueher].filter((x) => x && x.hinweis).map((x) => ({ ...x.hinweis, name: x.abgabe.teilprojekt_name, eintragsart: x.art }));
  return teil || hinweise.length ? { teil, zeile: jetzt, hinweise } : null;
}

export const bekannteTeile = (daten) => { const m = new Map(); for (const a of daten.ABGABE || []) m.set(a.teilprojekt_id, a.teilprojekt_name); for (const e of daten.EINTRAG) { const t = kannAbgegebenWerden(e) && e.ablage !== 'papierkorb' ? teilprojektVon(daten, e.eintrag_id) : null; if (t) m.set(t.id, t.name); } for (const t of daten.TEILSTAND || []) m.set(t.teilprojekt_id, t.name); return m; };
// Je Teilprojekt mit etwas Neuem: { id, name, liste }
export const abzugeben = (daten) => (artVon(daten) !== 'haupt' ? [] : [...bekannteTeile(daten)].map(([id, name]) => ({ id, name, liste: eintraegeFuer(daten, id).filter((x) => x.was) })).filter((t) => t.liste.length).sort((a, b) => String(a.name).localeCompare(String(b.name), 'de')));
// Wer nichts Neues, aber schon einmal etwas bekommen hat. Seine Datei lässt sich jederzeit noch einmal speichern: { id, name, liste: [], am }
export const schonAbgegeben = (daten) => { const neu = new Set(abzugeben(daten).map((t) => t.id)); return [...bekannteTeile(daten)].filter(([id]) => !neu.has(id)).map(([id, name]) => ({ id, name, liste: [], am: (abgabedatei(daten, id) || {}).erstellt_am })).filter((t) => t.am).sort((a, b) => String(a.name).localeCompare(String(b.name), 'de')); };
// Hat dieses Teilprojekt, oder ohne Kennung irgendeines, je etwas von hier bekommen?
export const jeAbgegeben = (daten, teilId = null) => (daten.ABGABE || []).some((a) => !teilId || a.teilprojekt_id === teilId);
export const zahlAbzugeben = (daten) => abzugeben(daten).reduce((n, t) => n + t.liste.length, 0);

// ---------- Abgeben ----------

// Alles, was an dieses Teilprojekt abgegeben ist, als Datei. Es zählt nur, was abgegeben wurde, nie ein Zwischenstand. null = noch nichts abgegeben
export function abgabedatei(daten, teilId) {
  const p = daten.PROJEKT[0];
  const zeilen = (daten.ABGABE || []).filter((a) => a.teilprojekt_id === teilId);
  if (artVon(daten) !== 'haupt' || !zeilen.length) return null;
  const mit = zeilen.filter((a) => !a.zurueckgezogen_am || !angekommen(a));
  return { art: ABGABEKENNUNG, fassung: ABGABEFASSUNG, app: APP_VERSION, erstellt_am: zeilen.map((a) => a.abgegeben_am).sort().pop(), hauptprojekt: { id: p.projekt_id, name: glattText(p.name, 200) }, teilprojekt: { id: teilId, name: glattText(zeilen.at(-1).teilprojekt_name, 200) || T('teilprojekt') },
    eintraege: mit.map((a) => ({ kennung: a.eintrag_id, art: a.art, fassung: a.fassung, zurueckgezogen: !!a.zurueckgezogen_am, ...abgabeSauber(a.art, a.inhalt), geoeffnet: a.geoeffnet_fassung ? { fassung: a.geoeffnet_fassung, grund: a.geoeffnet_grund || null } : null })) };
}
export const abgabedateiname = (name, zeit = new Date()) => T('abgabedatei-name', standname(name), heuteTag(new Date(zeit)));
const EREIGNIS = { neu: 'abgegeben', geaendert: 'geändert abgegeben', wieder: 'wieder geöffnet abgegeben', zurueck: 'zurückgezogen' };

// Schreibt fest, was hinausgeht, und liefert { datei, gekuerzt } oder { fehler: 'gross' | 'viele' | 'nichts' }. Bei einem Fehler ändert sich nichts.
const neueAbgabe = (daten, id, teilId, name, art) => ({ abgabe_id: neueKennung(), projekt_id: daten.PROJEKT[0].projekt_id, eintrag_id: id, teilprojekt_id: teilId, teilprojekt_name: name, art, fassung: 0, neu_fassung: null, abgegeben_am: null, inhalt: null, zurueckgezogen_am: null, geoeffnet_am: null, geoeffnet_grund: null, geoeffnet_fassung: null, bestaetigt_fassung: null, bestaetigt_am: null, dort: null, dort_am: null, dort_grund: null });
// Ging die Uhr hier einmal weit vor, trügen sonst auch alle späteren Abgaben ein Datum in der Zukunft. Liefert, ob etwas zu richten war.
export function richteAbgabezeiten(daten, teilId, jetzt = zeitstempel()) {
  const falsch = (daten.ABGABE || []).filter((a) => a.teilprojekt_id === teilId && ausDerZukunft(a.abgegeben_am, Date.parse(jetzt)));
  for (const a of falsch) a.abgegeben_am = jetzt;
  return falsch.length > 0;
}
export function gibAb(daten, teilId, jetzt = zeitstempel()) {
  const name = bekannteTeile(daten).get(teilId);
  if (artVon(daten) !== 'haupt' || !name) return { fehler: 'nichts' };
  const liste = eintraegeFuer(daten, teilId).filter((x) => x.was);
  const vorher = structuredClone(daten.ABGABE || []);
  richteAbgabezeiten(daten, teilId, jetzt);
  const letzte = (daten.ABGABE || []).filter((a) => a.teilprojekt_id === teilId).map((a) => a.abgegeben_am).sort().pop();
  // Die Uhr des Rechners darf zurückgehen, die Reihenfolge der Abgaben nicht.
  const am = letzte && jetzt <= letzte ? nachher(letzte) : jetzt;
  daten.ABGABE = daten.ABGABE || [];
  for (const x of liste) {
    let a = x.abgabe;
    if (!a) { a = neueAbgabe(daten, x.id, teilId, name, x.art); daten.ABGABE.push(a); }
    a.fassung = Math.max(a.fassung, a.bestaetigt_fassung || 0) + 1;
    Object.assign(a, { teilprojekt_name: name, abgegeben_am: am });
    if (x.was === 'zurueck') { a.zurueckgezogen_am = am; continue; }
    a.inhalt = abgabeinhalt(daten, x.id);
    if (x.was === 'neu') Object.assign(a, { neu_fassung: a.fassung, zurueckgezogen_am: null, geoeffnet_am: null, geoeffnet_grund: null, geoeffnet_fassung: null, dort: null, dort_am: null, dort_grund: null });
    if (x.was === 'wieder') a.geoeffnet_fassung = a.fassung;
  }
  const datei = abgabedatei(daten, teilId);
  const fehler = !datei ? 'nichts' : datei.eintraege.length > EINTRAEGE_HOECHSTENS ? 'viele' : abgabeAlsBytes(datei).length > MAX_STAND ? 'gross' : '';
  if (fehler) { daten.ABGABE = vorher; return { fehler }; }
  for (const x of liste) merkeVerlauf(daten, x.was === 'zurueck' ? 'Geändert' : 'Ausgegeben', (x.art === 'aufgabe' ? 'Aufgabe „' : 'Änderung „') + x.titel + (x.was === 'zurueck' ? '“ bei „' + name + '“ zurückgezogen' : '“ an „' + name + '“ ' + EREIGNIS[x.was]), { eintrag_id: x.eintrag ? x.id : null, grund: x.was === 'wieder' ? x.abgabe.geoeffnet_grund || null : null }, jetzt);
  if (liste.length) daten.PROJEKT[0].geaendert_am = jetzt;
  return { datei, gekuerzt: liste.some((x) => x.was !== 'zurueck' && gekuerzt(daten, x.id)) };
}
// Für den Ordner: Die Datei entsteht, ohne dass schon etwas als abgegeben gilt. Erst wenn sie dort angekommen ist, schreibt festhalten(daten) es fest.
export function bereiteAbgabeVor(daten, teilId, jetzt = zeitstempel()) {
  const kopie = structuredClone(daten);
  const daten0 = new Set(daten.VERLAUF.map((v) => v.verlauf_id));
  const x = gibAb(kopie, teilId, jetzt);
  if (x.fehler) return x;
  const zeile = (d, id) => abgabeZu(d, id, teilId);
  const geoeffnet = new Map((daten.ABGABE || []).filter((a) => a.teilprojekt_id === teilId).map((a) => [a.eintrag_id, a.geoeffnet_am]));
  return { ...x, festhalten: (ziel) => {
    const neu = kopie.ABGABE.filter((a) => a.teilprojekt_id === teilId).map((a) => {
      // Ging ein Eintrag wieder auf, während die Datei entstand, weiß sie davon nichts.
      const da = zeile(ziel, a.eintrag_id);
      return da && da.geoeffnet_am !== geoeffnet.get(a.eintrag_id) ? { ...a, geoeffnet_am: da.geoeffnet_am, geoeffnet_grund: da.geoeffnet_grund, geoeffnet_fassung: null } : a;
    });
    ziel.ABGABE = [...(ziel.ABGABE || []).filter((a) => a.teilprojekt_id !== teilId), ...neu];
    const schon = new Set(ziel.VERLAUF.map((v) => v.verlauf_id));
    ziel.VERLAUF.push(...kopie.VERLAUF.filter((v) => !schon.has(v.verlauf_id) && !daten0.has(v.verlauf_id)));
    if (Date.parse(jetzt) > Date.parse(ziel.PROJEKT[0].geaendert_am)) ziel.PROJEKT[0].geaendert_am = jetzt;
  } };
}
export const abgabeAlsBytes = (datei) => new TextEncoder().encode(JSON.stringify(datei, null, 2) + '\n');

// ---------- Einlesen im Teilprojekt ----------

const EINTRAGSFELDER = ['kennung', 'art', 'fassung', 'zurueckgezogen', 'links', 'geoeffnet'];
const istFassung = (x) => Number.isInteger(x) && x > 0 && x < 1e6;
function gelesenerEintrag(x) {
  if (!x || typeof x !== 'object' || !ABGABEARTEN.includes(x.art)) return null;
  const felder = Object.keys(ABGABEFELDER[x.art]);
  if (!nurFelder(x, [...EINTRAGSFELDER, ...felder]) || !istKennung(x.kennung) || !istFassung(x.fassung) || typeof x.zurueckgezogen !== 'boolean') return null;
  const g = x.geoeffnet ?? null;
  if (g && (!nurFelder(g, ['fassung', 'grund']) || !istFassung(g.fassung) || ((g.grund ?? null) !== null && !(typeof g.grund === 'string' && g.grund.length <= 2000)))) return null;
  const inhalt = Object.fromEntries([...felder, 'links'].map((k) => [k, x[k] ?? null]));
  if (!abgabeLesbar(x.art, inhalt)) return null;
  const rein = abgabeSauber(x.art, inhalt);
  return rein.titel ? { kennung: x.kennung, art: x.art, fassung: x.fassung, zurueckgezogen: x.zurueckgezogen, inhalt: rein, geoeffnet: g ? { fassung: g.fassung, grund: mehrzeiler(g.grund) || null } : null } : null;
}
// teilId, hauptId: für wen und von wem. Liefert { abgabe } oder { fehler, name }: gross, keine, stand, neuer, kaputt, teil, haupt oder zukunft. Ändert nichts.
export function liesAbgabedatei(bytes, teilId, hauptId, jetzt = Date.now()) {
  if (bytes.length > MAX_STAND) return { fehler: 'gross' };
  let text;
  let x;
  try { text = new TextDecoder('utf-8', { fatal: true }).decode(bytes); } catch { return { fehler: 'keine' }; }
  try { x = JSON.parse(text); } catch { return { fehler: text.includes('"' + ABGABEKENNUNG + '"') ? 'kaputt' : 'keine' }; }
  if (!x || typeof x !== 'object') return { fehler: 'keine' };
  if (x.art === 'AIanPlan-Stand') return { fehler: 'stand' };
  if (x.art !== ABGABEKENNUNG) return { fehler: 'keine' };
  if (Number.isInteger(x.fassung) && x.fassung > ABGABEFASSUNG) return { fehler: 'neuer' };
  const { hauptprojekt: h, teilprojekt: t } = x;
  const projektGut = (y) => nurFelder(y, ['id', 'name']) && istKennung(y.id) && typeof y.name === 'string' && !!y.name.trim() && y.name.length <= 200;
  if (x.fassung !== ABGABEFASSUNG || !nurFelder(x, ['art', 'fassung', 'app', 'erstellt_am', 'hauptprojekt', 'teilprojekt', 'eintraege']) || !istZeit(x.erstellt_am) || (x.app !== undefined && !(typeof x.app === 'string' && x.app.length < 30)) || !projektGut(h) || !projektGut(t) || !Array.isArray(x.eintraege) || x.eintraege.length > EINTRAEGE_HOECHSTENS) return { fehler: 'kaputt' };
  const eintraege = x.eintraege.map(gelesenerEintrag);
  if (eintraege.includes(null) || new Set(eintraege.map((e) => e.kennung)).size !== eintraege.length) return { fehler: 'kaputt' };
  if (h.id !== hauptId) return { fehler: 'haupt', name: glattText(h.name, 200) };
  if (t.id !== teilId) return { fehler: 'teil', name: glattText(t.name, 200) };
  if (ausDerZukunft(x.erstellt_am, jetzt)) return { fehler: 'zukunft', name: glattText(h.name, 200) };
  return { abgabe: { erstellt_am: x.erstellt_am, name: glattText(h.name, 200), hauptprojekt_id: h.id, eintraege } };
}

// ---------- Übernehmen im Teilprojekt ----------

// neu, alt (älter als das zuletzt Geholte) oder dieselbe
export function abgabelage(daten, abgabe) {
  const { abgabe_geholt_am: geholt, geaendert_am: zuletzt } = daten.PROJEKT[0];
  // Bis 0.27.0 ließ sich auch eine Abgabe mit falscher Uhr holen. Sie sperrt die nächste nicht.
  const da = geholt && !ausDerZukunft(geholt, Date.parse(zuletzt)) ? geholt : null;
  const [a, b] = [Date.parse(abgabe.erstellt_am), Date.parse(da)];
  return !da || a > b ? 'neu' : a === b ? 'dieselbe' : 'alt';
}
// Was sich ändern würde: { kennung, art, was, inhalt, vorher, grund, eintrag, zu, verworfen, seit, frage }. frage: Der Nutzer muss wählen, ob es erledigt bleibt.
export function vergleicheAbgabe(daten, abgabe) {
  if (abgabelage(daten, abgabe) !== 'neu') return [];
  const da = new Map((daten.GEHOLT || []).filter((g) => g.hauptprojekt_id === abgabe.hauptprojekt_id).map((g) => [g.quelle_id, g]));
  const gueltig = new Set(abgabe.eintraege.map((x) => x.kennung));
  // In jeder Datei steht alles, was gilt. Was fehlt, gehört nicht mehr dazu, zum Beispiel nach einer älteren Sicherung des Hauptprojekts.
  const fehlend = [...da.values()].filter((g) => !gueltig.has(g.quelle_id) && g.inhalt).map((g) => ({ kennung: g.quelle_id, art: g.art, fassung: g.fassung, zurueckgezogen: true, inhalt: g.inhalt, geoeffnet: null }));
  return [...abgabe.eintraege, ...fehlend].map((x) => {
    const g = da.get(x.kennung) || null;
    const e = g && g.eintrag_id ? eintragMit(daten, g.eintrag_id) : null;
    const lebt = !!g && !!e && !g.zurueckgezogen_am && !g.getrennt_am;
    const zu = !!e && istAbgeschlossen(daten, e);
    const zeile = (was, mehr = {}) => ({ kennung: x.kennung, art: x.art, was, inhalt: x.inhalt, vorher: null, grund: null, eintrag: e, zu, verworfen: !!e && istVerworfen(daten, e), seit: g ? g.zustand_seit : null, frage: false, ...mehr });
    if (x.zurueckgezogen) return lebt ? zeile('zurueck', { art: g.art, inhalt: g.inhalt || x.inhalt }) : null;
    if (!lebt) return zeile('neu');
    const anders = !gleicherAbgabeinhalt(x.art, g.inhalt, x.inhalt);
    if (x.geoeffnet && x.geoeffnet.fassung > g.fassung && zu) return zeile('wieder', { grund: x.geoeffnet.grund, vorher: anders ? g.inhalt : null });
    return anders ? zeile('geaendert', { vorher: g.inhalt, frage: zu }) : null;
  }).filter(Boolean);
}
const offenerStatusFuer = (daten, art) => statusMitName(daten, art, 'Offen') || statusListe(daten, art).find((s) => !s.ist_abschluss);
// Schreibt, was das Hauptprojekt bestimmt. Direkt, weil setzeFeld und setzeTitel hier zu Recht nichts zulassen.
function schreibeFestes(daten, id, art, x, jetzt) {
  const e = eintragMit(daten, id);
  const z = zusatzMit(daten, id);
  e.titel = x.titel;
  z.faellig_am = x.termin;
  if (art === 'aenderung') for (const k of ['klasse', 'wo', 'ist', 'soll', 'schritte', 'bleibt_gleich']) z[k] = x[k];
  e.geaendert_am = jetzt;
  const p = partnerVon(daten, id);
  if (p && !vomHauptprojekt(daten, p.eintrag_id)) zusatzMit(daten, p.eintrag_id).faellig_am = x.termin;
}
function oeffneGeholtes(daten, e, jetzt) {
  const s = offenerStatusFuer(daten, e.art);
  if (istAbgeschlossen(daten, e)) wechsleStatus(daten, e.eintrag_id, s.status_id, jetzt);
  if (e.ablage !== 'aktiv') legeAb(daten, e.eintrag_id, 'aktiv', jetzt);
}
// wahl: Map von Kennung auf „bleibt“ oder „offen“. Fehlt eine nötige Wahl, ändert sich nichts und die Kennung kommt zurück. Liefert { fehlt } oder { zahl }.
export function uebernimmAbgabe(daten, abgabe, wahl = new Map(), jetzt = zeitstempel()) {
  const liste = vergleicheAbgabe(daten, abgabe);
  const offen = liste.find((x) => x.frage && !['bleibt', 'offen'].includes(wahl.get(x.kennung)));
  if (offen) return { fehlt: offen.kennung };
  if (abgabelage(daten, abgabe) !== 'neu') return { zahl: 0 };
  daten.GEHOLT = daten.GEHOLT || [];
  // Ging die Uhr hier einmal vor, liegt das Geholte trotzdem nach dem letzten Stand.
  const nun = folgezeit(daten, jetzt);
  const da = (kennung) => daten.GEHOLT.find((g) => g.quelle_id === kennung && g.hauptprojekt_id === abgabe.hauptprojekt_id);
  const quelle = new Map(abgabe.eintraege.map((x) => [x.kennung, x]));
  // Was das Hauptprojekt wieder geöffnet hat, seit dieses Projekt zuletzt geholt hat. Es weiß dann schon, dass der Eintrag offen ist.
  const wiederAuf = new Map(abgabe.eintraege.filter((x) => { const g = da(x.kennung); return g && !x.zurueckgezogen && x.geoeffnet && x.geoeffnet.fassung > g.fassung; }).map((x) => [x.kennung, x.geoeffnet.grund]));
  const ich = istPm(daten) ? ichPerson(daten) : null;
  // Neues steht oben, in der Reihenfolge des Hauptprojekts
  for (const x of [...liste].reverse()) {
    let g = da(x.kennung);
    const { fassung } = quelle.get(x.kennung) || g;
    if (x.was === 'zurueck') {
      // Erledigtes bleibt als erledigt stehen. Alles andere geht ins Archiv, Notizen und Dateien bleiben daran.
      Object.assign(g, { fassung, zurueckgezogen_am: nun });
      if (!x.zu) legeAb(daten, x.eintrag.eintrag_id, 'archiv', jetzt);
      merkeVerlauf(daten, 'Geändert', (x.art === 'aufgabe' ? 'Aufgabe „' : 'Änderung „') + x.eintrag.titel + '“ vom Hauptprojekt zurückgezogen', { eintrag_id: x.eintrag.eintrag_id }, jetzt);
      continue;
    }
    if (!x.eintrag) {
      const zusatz = { faellig_am: x.inhalt.termin, prioritaet: x.inhalt.prioritaet, ...(ich && x.art === 'aufgabe' ? { person_id: ich.person_id } : {}) };
      const e = x.art === 'aufgabe' ? neuerEintrag(daten, 'aufgabe', x.inhalt.titel, { zusatz }, jetzt) : neueAenderung(daten, { titel: x.inhalt.titel, klasse: x.inhalt.klasse || 'wunsch' }, jetzt).eintrag;
      Object.assign(zusatzMit(daten, e.eintrag_id), zusatz);
      x.eintrag = e;
    } else if (x.was === 'neu' || x.was === 'wieder' || wahl.get(x.kennung) === 'offen') oeffneGeholtes(daten, x.eintrag, jetzt);
    else if (!x.zu && x.eintrag.ablage !== 'aktiv') legeAb(daten, x.eintrag.eintrag_id, 'aktiv', jetzt);
    const id = x.eintrag.eintrag_id;
    if (!g) { g = { geholt_id: neueKennung(), projekt_id: daten.PROJEKT[0].projekt_id, eintrag_id: id, quelle_id: x.kennung, hauptprojekt_id: abgabe.hauptprojekt_id, art: x.art, fassung, inhalt: null, geholt_am: null, zustand_seit: null, zurueckgezogen_am: null, geoeffnet_am: null, geoeffnet_grund: null, gemeldet: null, gemeldet_am: null, gemeldet_seit: null, getrennt_am: null }; daten.GEHOLT.push(g); }
    schreibeFestes(daten, id, x.art, x.inhalt, jetzt);
    Object.assign(g, { eintrag_id: id, fassung, inhalt: x.inhalt, geholt_am: nun, zurueckgezogen_am: null, getrennt_am: null });
    if (x.was === 'neu') { Object.assign(g, { zustand_seit: null, geoeffnet_am: null, geoeffnet_grund: null, gemeldet: 'offen', gemeldet_am: nun, gemeldet_seit: null }); wiederAuf.delete(x.kennung); merkeVerlauf(daten, 'Geändert', (x.art === 'aufgabe' ? 'Aufgabe „' : 'Änderung „') + x.inhalt.titel + '“ vom Hauptprojekt geholt', { eintrag_id: id }, jetzt); }
    if (x.was === 'geaendert') merkeVerlauf(daten, 'Geändert', (x.art === 'aufgabe' ? 'Aufgabe „' : 'Änderung „') + x.inhalt.titel + '“ im Hauptprojekt geändert', { eintrag_id: id }, jetzt);
  }
  for (const [kennung, grund] of wiederAuf) {
    const g = da(kennung);
    const e = g.eintrag_id ? eintragMit(daten, g.eintrag_id) : null;
    if (!e) continue;
    Object.assign(g, { geoeffnet_am: abgabe.erstellt_am, geoeffnet_grund: grund || null, gemeldet: 'offen', gemeldet_am: nun, gemeldet_seit: null });
    merkeVerlauf(daten, 'Geändert', (g.art === 'aufgabe' ? 'Aufgabe „' : 'Änderung „') + e.titel + '“ vom Hauptprojekt wieder geöffnet', { eintrag_id: e.eintrag_id, grund: grund || null }, jetzt);
  }
  // Auch was gleich blieb, kennt das Teilprojekt jetzt in der neuen Fassung.
  for (const [kennung, x] of quelle) { const g = da(kennung); if (!g) continue; if (x.fassung > g.fassung && !g.zurueckgezogen_am) g.geholt_am = nun; g.fassung = x.fassung; }
  Object.assign(daten.PROJEKT[0], { abgabe_geholt_am: abgabe.erstellt_am });
  ordneEtappen(daten, jetzt);
  daten.PROJEKT[0].geaendert_am = nun;
  return { zahl: liste.length };
}

// ---------- Was der Stand dazu meldet ----------

const meineGeholten = (daten) => (daten.GEHOLT || []).filter((g) => !g.getrennt_am && g.hauptprojekt_id === daten.PROJEKT[0].hauptprojekt_id);
// Liegt das Hauptprojekt auf diesem Gerät, kann es den Stand selbst geholt haben. Dann weiß es mehr, als hier gemerkt ist.
// Das gilt nur, wenn es mindestens die Fassung bestätigt hat, die hier bekannt ist, und nicht mit einer Zeit nach der letzten Änderung hier.
function gemeldetLaut(g, haupt, daten) {
  const { projekt_id: teilId, geaendert_am: zuletzt } = daten.PROJEKT[0];
  const a = haupt ? abgabeZu(haupt, g.quelle_id, teilId) : null;
  return a && a.dort && a.bestaetigt_am && (a.bestaetigt_fassung || 0) >= g.fassung && Date.parse(a.bestaetigt_am) <= Date.parse(zuletzt) && (!g.gemeldet_am || Date.parse(a.bestaetigt_am) > Date.parse(g.gemeldet_am)) ? { gemeldet: a.dort, gemeldet_am: a.bestaetigt_am, gemeldet_seit: a.dort_am } : g;
}
// Hält fest, was das Hauptprojekt auf diesem Gerät schon selbst geholt hat. Vor jeder Änderung, damit „erledigt am“ beim Hin-und-her stimmt.
export function merkeVonHierGeholtes(daten, haupt) {
  if (!haupt || artVon(daten) !== 'teil') return;
  for (const g of meineGeholten(daten)) { const x = gemeldetLaut(g, haupt, daten); if (x !== g) Object.assign(g, x); }
}
// Was das Hauptprojekt noch nicht weiß, für den Kasten im Teilprojekt: { am, aufgabe, aenderung, neues }. aufgabe, aenderung: erledigt, verworfen oder doch wieder offen und noch nicht gemeldet
// neues: Es gibt etwas, was das Hauptprojekt noch nicht weiß, auch nur Geholtes. am: letzter Stand
// haupt: Daten des Hauptprojekts, wenn es auf diesem Gerät liegt und offen ist. Es kann den Stand auch selbst geholt haben.
export function seitLetztemStand(daten, haupt = null) {
  const { projekt_id: ich, geaendert_am: zuletzt } = daten.PROJEKT[0];
  const dort = haupt ? (haupt.TEILSTAND || []).find((t) => t.teilprojekt_id === ich) : null;
  const am = [daten.PROJEKT[0].stand_abgegeben_am, dort && dort.erstellt_am].filter((x) => x && !ausDerZukunft(x, Date.parse(zuletzt))).sort((a, b) => Date.parse(a) - Date.parse(b)).pop() || null;
  const nach = (zeit) => !!zeit && (!am || Date.parse(zeit) > Date.parse(am));
  const alle = meineGeholten(daten);
  // Es zählt der Zustand, nicht wie oft er gewechselt hat. Fehlt die Angabe, weil zuletzt 0.27.0 abgegeben hat, zählt noch die Zeit des letzten Wechsels.
  // Hat das Hauptprojekt den Eintrag seit der Meldung geändert, galt sie der früheren Fassung. Erledigt ist die neue erst, wenn es das noch einmal erfährt.
  const anders = (g) => { const hier = meldezustand(daten, eintragMit(daten, g.eintrag_id)); const { gemeldet, gemeldet_am: wann } = gemeldetLaut(g, haupt, daten); return gemeldet ? hier !== gemeldet || (hier !== 'offen' && Date.parse(wann) < Date.parse(g.geholt_am)) : hier !== 'offen' && nach(g.zustand_seit); };
  const neu = alle.filter((g) => !g.zurueckgezogen_am && anders(g));
  return { am, aufgabe: neu.filter((g) => g.art === 'aufgabe').length, aenderung: neu.filter((g) => g.art === 'aenderung').length, neues: neu.length > 0 || alle.some((g) => (!g.gemeldet && nach(g.zustand_seit)) || nach(g.geholt_am) || nach(g.zurueckgezogen_am)) };
}
// „Rückgängig“ holt einen Stand von vorhin zurück. Was inzwischen abgegeben ist, bleibt trotzdem gemeldet.
export function behalteGemeldetes(jetzige, daten) {
  const zeit = jetzige.PROJEKT[0].stand_abgegeben_am;
  if (!zeit || zeit === daten.PROJEKT[0].stand_abgegeben_am) return;
  daten.PROJEKT[0].stand_abgegeben_am = zeit;
  const nun = new Map((jetzige.GEHOLT || []).map((g) => [g.geholt_id, g]));
  for (const g of daten.GEHOLT || []) { const x = nun.get(g.geholt_id); if (x && x.gemeldet_am === zeit) Object.assign(g, { gemeldet: x.gemeldet, gemeldet_am: x.gemeldet_am, gemeldet_seit: x.gemeldet_seit }); }
}

// ---------- Übernehmen im Hauptprojekt ----------

// Was ein Stand für die eigenen Einträge bedeutet: { id, art, titel, termin, was, neu, am, grund, eintrag }. was: erledigt, verworfen, offen oder zurueck (war dort schon erledigt)
export function vergleicheStand(daten, teil) {
  const meldungen = new Map(((teil.austausch || {}).eintraege || []).map((m) => [m.kennung, m]));
  const kennt = (a) => !!(teil.austausch && teil.austausch.geholt_am && Date.parse(teil.austausch.geholt_am) >= Date.parse(a.abgegeben_am));
  return (daten.ABGABE || []).filter((a) => a.teilprojekt_id === teil.teilprojekt_id).map((a) => {
    const m = meldungen.get(a.eintrag_id) || null;
    const e = eintragMit(daten, a.eintrag_id);
    // Mehr als die eigene Fassung: Hier liegt ein älterer Stand des Hauptprojekts.
    const fassung = m && m.fassung > a.fassung ? m.fassung : kennt(a) ? a.fassung : m ? Math.min(m.fassung, a.fassung - 1) : 0;
    // Kennt es die letzte Abgabe, hat den Eintrag aber nicht oder als zurückgezogen, ist er dort nicht angekommen. Dann geht er neu hinaus.
    const fehltDort = kennt(a) && (!m || m.zurueckgezogen) && !a.zurueckgezogen_am && giltFuer(daten, a.eintrag_id, a.teilprojekt_id) && !istAbgeschlossen(daten, e);
    const basis = { id: a.eintrag_id, abgabe: a, fassung: fehltDort ? Math.max(fassung, a.fassung + 1) : fassung, meldung: m, art: a.art, titel: e ? e.titel : a.inhalt.titel, termin: (e ? zusatzMit(daten, e.eintrag_id).faellig_am : a.inhalt.termin) || null, eintrag: e, am: m ? m.am : null, grund: m ? m.grund : null };
    if (!giltFuer(daten, a.eintrag_id, a.teilprojekt_id) || a.zurueckgezogen_am) return { ...basis, was: m && m.zustand === 'erledigt' && a.zurueckgezogen_am && !angekommen(a) ? 'zurueck' : '', neu: true };
    // Eine alte Meldung hebt nie eine neuere Entscheidung auf: Es zählt nur, was die heutige Fassung kennt.
    const gilt = !!m && !m.zurueckgezogen && fassung === a.fassung && !wasOffen(daten, a.eintrag_id, a.teilprojekt_id);
    const hier = meldezustand(daten, e);
    const dann = gilt ? m.zustand : hier;
    return { ...basis, gilt, was: dann, neu: dann !== hier };
  });
}
// Das Teilprojekt hat einen Eintrag von hier, dieses Projekt weiß davon aber nichts mehr, weil eine ältere Sicherung geöffnet wurde. Gilt er hier nicht, muss es das erfahren: Er steht dann als „Zurückgezogen“ zum Abgeben.
function merkeUnbekanntes(daten, teil, jetzt) {
  for (const m of (teil.austausch || {}).eintraege || []) {
    if (m.zurueckgezogen || abgabeZu(daten, m.kennung, teil.teilprojekt_id) || giltFuer(daten, m.kennung, teil.teilprojekt_id)) continue;
    const e = eintragMit(daten, m.kennung);
    if (e && !kannAbgegebenWerden(e)) continue;
    const am = teil.austausch.geholt_am;
    daten.ABGABE = [...(daten.ABGABE || []), { ...neueAbgabe(daten, m.kennung, teil.teilprojekt_id, teil.name, e ? e.art : 'aufgabe'), fassung: m.fassung, neu_fassung: m.fassung, abgegeben_am: ausDerZukunft(am, Date.parse(jetzt)) ? jetzt : am, inhalt: e ? abgabeinhalt(daten, m.kennung) : abgabeSauber('aufgabe', { titel: T('eintrag-nicht-mehr-da') }) }];
  }
}
// Schreibt den gemeldeten Zustand. Liefert, wie viele Einträge sich geändert haben.
// trotzdem: Der Nutzer hat eine ältere Datei ausdrücklich gewählt.
export function uebernimmMeldungen(daten, teil, jetzt = zeitstempel(), trotzdem = false) {
  let zahl = 0;
  merkeUnbekanntes(daten, teil, jetzt);
  for (const x of vergleicheStand(daten, teil)) {
    const { abgabe: a, meldung: m, eintrag: e } = x;
    // Ein älterer Stand darf nichts zurückdrehen.
    if (!trotzdem && a.bestaetigt_am && !ausDerZukunft(a.bestaetigt_am, Date.parse(jetzt)) && Date.parse(teil.erstellt_am) < Date.parse(a.bestaetigt_am)) continue;
    Object.assign(a, { bestaetigt_fassung: x.fassung, bestaetigt_am: teil.erstellt_am, dort: m ? m.zustand : null, dort_am: m ? m.am : null, dort_grund: m ? m.grund : null });
    if (x.was === 'zurueck') merkeVerlauf(daten, 'Geändert', (x.art === 'aufgabe' ? 'Aufgabe „' : 'Änderung „') + x.titel + '“ war bei „' + teil.name + '“ schon erledigt', { eintrag_id: e ? x.id : null, text: tagsatz(m.am) }, jetzt);
    if (!x.gilt || !x.neu) continue;
    zahl += 1;
    const s = x.was === 'offen' ? offenerStatusFuer(daten, e.art) : statusMitName(daten, e.art, x.was === 'verworfen' ? 'Verworfen' : 'Erledigt') || statusListe(daten, e.art).find((y) => y.ist_abschluss);
    if (x.was === 'verworfen') setzeFeld(daten, x.id, 'grund', m.grund || null, jetzt);
    wechsleStatus(daten, x.id, s.status_id, jetzt, true);
  }
  ordneEtappen(daten, jetzt);
  return zahl;
}
const tagsatz = (zeit) => { if (!zeit) return null; const [j, m, t] = heuteTag(new Date(zeit)).split('-'); return 'Dort erledigt am ' + t + '.' + m + '.' + j + '.'; };

// Ein erledigter Eintrag geht wieder auf. Es ist derselbe, kein neuer, und das Teilprojekt erfährt beim nächsten Abgeben den Grund.
export function oeffneFuerTeilprojekt(daten, id, grund = '', jetzt = zeitstempel()) {
  const e = eintragMit(daten, id);
  if (!e || !teilprojektVon(daten, id) || !istAbgeschlossen(daten, e)) return false;
  if (!wechsleStatus(daten, id, offenerStatusFuer(daten, e.art).status_id, jetzt)) return false;
  const a = geltendeAbgabe(daten, id);
  if (a) a.geoeffnet_grund = mehrzeiler(grund).slice(0, 2000) || null;
  return true;
}
export const hauptangaben = (daten, id) => { const g = geholtesZu(daten, id); return g ? { fest: !!vomHauptprojekt(daten, id), inhalt: g.inhalt, seit: g.zustand_seit } : null; };
// Was bei den Teilprojekten noch offen ist, für den Hinweis beim Abschließen
export const offenBeiTeilprojekten = (daten) => (artVon(daten) !== 'haupt' ? [] : daten.EINTRAG.filter((e) => e.ablage === 'aktiv' && kannAbgegebenWerden(e) && teilprojektVon(daten, e.eintrag_id) && !istAbgeschlossen(daten, e)).map((eintrag) => ({ eintrag, name: teilprojektVon(daten, eintrag.eintrag_id).name })));
