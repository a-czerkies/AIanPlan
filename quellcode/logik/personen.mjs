// Personen gibt es nur bei „Projektmanagement“. Wem etwas gehört, sagt immer die Kennung der Person, nie ein Vergleich von Namen.
import { neueKennung, zeitstempel } from './projekt.mjs';
import { T } from './sprache.mjs';
import { teilprojektVon } from './zuordnung.mjs';

const namenSauber = (x) => String(x ?? '').trim().replace(/\s+/g, ' ');
const namenGlatt = (x) => namenSauber(x).toLocaleLowerCase('de');

export const personMit = (daten, id) => (id && daten.PERSON.find((p) => p.person_id === id)) || null;
export const personName = (daten, id) => (personMit(daten, id) || { name: '' }).name;
export const ichPerson = (daten) => daten.PERSON.find((p) => p.bin_ich === true) || null;
// Du zuerst, danach nach Namen
export const personenListe = (daten) => [...daten.PERSON].sort((a, b) => (b.bin_ich === true) - (a.bin_ich === true) || a.name.localeCompare(b.name, 'de'));

// Genau dieser volle Name
export const personHeisst = (daten, name) => daten.PERSON.find((p) => namenGlatt(p.name) === namenGlatt(name)) || null;
// Wer unter diesem Namen bekannt ist, ohne genau so zu heißen: eine Schreibweise, dein Kürzel, der Vor- oder der Nachname. Das ist nur eine Vermutung, die App fragt nach.
export function vielleichtPerson(daten, name) {
  const g = namenGlatt(name);
  if (!g || personHeisst(daten, name)) return [];
  const kuerzel = namenGlatt(daten.PROJEKT[0].ich_kuerzel);
  const teile = (p) => { const t = namenGlatt(p.name).split(' '); return [t[0], t[t.length - 1]]; };
  const genannt = daten.PERSON.filter((p) => (p.schreibweisen || []).some((x) => namenGlatt(x) === g) || (p.bin_ich && kuerzel && kuerzel === g));
  return genannt.length ? genannt : daten.PERSON.filter((p) => teile(p).includes(g.replace(/^(herr|frau|mr\.?|mrs\.?|ms\.?) /, '')));
}

export function neuePerson(daten, name, { schreibweisen = [], fundstelle = null, ich = false } = {}, jetzt = zeitstempel()) {
  const n = namenSauber(name);
  if (!n) return null;
  const da = personHeisst(daten, n);
  if (da) { for (const s of schreibweisen) merkeSchreibweise(daten, da.person_id, s, jetzt); return da; }
  const p = { person_id: neueKennung(), projekt_id: daten.PROJEKT[0].projekt_id, name: n, schreibweisen: [], bin_ich: !!ich && !ichPerson(daten), fundstelle: fundstelle || null, angelegt_am: jetzt };
  daten.PERSON.push(p);
  for (const s of schreibweisen) merkeSchreibweise(daten, p.person_id, s, jetzt);
  daten.PROJEKT[0].geaendert_am = jetzt;
  return p;
}

// Merkt sich, wie jemand in Unterlagen noch genannt wird
export function merkeSchreibweise(daten, id, wort, jetzt = zeitstempel()) {
  const p = personMit(daten, id);
  const s = namenSauber(wort);
  if (!p || !s || namenGlatt(p.name) === namenGlatt(s) || (p.schreibweisen || []).some((x) => namenGlatt(x) === namenGlatt(s))) return false;
  p.schreibweisen = [...(p.schreibweisen || []), s];
  daten.PROJEKT[0].geaendert_am = jetzt;
  return true;
}

export function benennePerson(daten, id, name, jetzt = zeitstempel()) {
  const p = personMit(daten, id);
  const n = namenSauber(name);
  const andere = personHeisst(daten, n);
  if (!p || !n || p.name === n || (andere && andere !== p)) return false;
  p.name = n;
  daten.PROJEKT[0].geaendert_am = jetzt;
  return true;
}

// Dein Name im Projekt. Ohne Vor- und Nachnamen gibt es dich hier nicht als Person, und deine Aufgaben stehen bei denen der anderen.
export function setzeIch(daten, { vorname = '', nachname = '', kuerzel = '' }, jetzt = zeitstempel()) {
  const p = daten.PROJEKT[0];
  const neu = { ich_vorname: namenSauber(vorname) || null, ich_nachname: namenSauber(nachname) || null, ich_kuerzel: namenSauber(kuerzel) || null };
  const name = [neu.ich_vorname, neu.ich_nachname].filter(Boolean).join(' ');
  const ich = ichPerson(daten);
  if (Object.entries(neu).every(([k, w]) => (p[k] ?? null) === w) && !!ich === !!name) return false;
  Object.assign(p, neu, { geaendert_am: jetzt });
  if (!name) { if (ich) ich.bin_ich = false; return true; }
  const da = personHeisst(daten, name);
  if (da) { if (ich && ich !== da) ich.bin_ich = false; da.bin_ich = true; } else if (ich) ich.name = name; else neuePerson(daten, name, { ich: true }, jetzt);
  return true;
}

// Wer einen Eintrag macht, als Wort: die Person oder „Teilprojekt …“, sonst leer
export const werMacht = (daten, id) => { const t = teilprojektVon(daten, id); return t ? T('teilprojekt-name', t.name) : personName(daten, (daten.AUFGABE.find((z) => z.eintrag_id === id) || {}).person_id); };

// Nur Eigenes darf auf „Heute“. Wer keinen Namen eingetragen hat, kann alles ohne Namen vormerken.
export function darfHeute(daten, e) {
  if (teilprojektVon(daten, e.eintrag_id)) return false;
  if (daten.PROJEKT[0].projekttyp !== 'projektmanagement' || e.art !== 'aufgabe') return true;
  const wer = (daten.AUFGABE.find((z) => z.eintrag_id === e.eintrag_id) || {}).person_id || null;
  const ich = ichPerson(daten);
  return ich ? wer === ich.person_id : !wer;
}
