// Eigene Gruppen für Prüfungen, nur bei „Projektmanagement“. Reine Logik. Eine Prüfung ohne Gruppe steht unter „Ohne Gruppe“, gelöscht wird mit einer Gruppe nie eine Prüfung.
import { T } from './sprache.mjs';
import { eintraegeVon, eintragMit, istErledigtAn, istVerworfen, neuerEintrag, setzeFeld, zusatzMit } from './eintraege.mjs';
import { DEIN_TEST, ergebnisVon } from './plan.mjs';
import { istPm, neueKennung, zeitstempel } from './projekt.mjs';
import { STANDFOLGE, teststand } from './testuebersicht.mjs';
import { folgeVon, versucheVon } from './versuche.mjs';

const sauber = (x) => String(x ?? '').trim().replace(/\s+/g, ' ');
const gleich = (a, b) => sauber(a).toLocaleLowerCase('de') === sauber(b).toLocaleLowerCase('de');
export const pruefgruppen = (daten) => [...(daten.PRUEFGRUPPE || [])].sort((a, b) => (a.rang || 0) - (b.rang || 0));
export const gruppeMit = (daten, id) => (id && (daten.PRUEFGRUPPE || []).find((g) => g.gruppe_id === id)) || null;
export const gruppennameVergeben = (daten, name, ausser = null) => pruefgruppen(daten).some((g) => g.gruppe_id !== ausser && gleich(g.name, name));
const geaendertAm = (daten, jetzt) => { daten.PROJEKT[0].geaendert_am = jetzt; };

export function neueGruppe(daten, name, jetzt = zeitstempel()) {
  if (!istPm(daten) || !sauber(name) || gruppennameVergeben(daten, name)) return null;
  const g = { gruppe_id: neueKennung(), projekt_id: daten.PROJEKT[0].projekt_id, name: sauber(name), rang: Math.max(0, ...pruefgruppen(daten).map((x) => x.rang || 0)) + 1 };
  daten.PRUEFGRUPPE = [...(daten.PRUEFGRUPPE || []), g];
  geaendertAm(daten, jetzt);
  return g;
}
export function benenneGruppe(daten, id, name, jetzt = zeitstempel()) {
  const g = gruppeMit(daten, id);
  if (!g || !sauber(name) || gruppennameVergeben(daten, name, id) || g.name === sauber(name)) return false;
  g.name = sauber(name);
  geaendertAm(daten, jetzt);
  return true;
}
// Ihre Prüfungen bleiben, auch die im Archiv und im Papierkorb. Liefert, wie viele davon zu sehen sind.
export function loescheGruppe(daten, id, jetzt = zeitstempel()) {
  if (!gruppeMit(daten, id)) return null;
  const n = eintraegeVon(daten, 'test').filter((t) => zusatzMit(daten, t.eintrag_id).gruppe_id === id).length;
  for (const z of daten.TEST) if (z.gruppe_id === id) z.gruppe_id = null;
  daten.PRUEFGRUPPE = daten.PRUEFGRUPPE.filter((g) => g.gruppe_id !== id);
  geaendertAm(daten, jetzt);
  return n;
}
export const verschiebePruefung = (daten, testId, gruppeId, jetzt = zeitstempel()) => (!gruppeId || gruppeMit(daten, gruppeId) ? setzeFeld(daten, testId, 'gruppe_id', gruppeId || null, jetzt) : false);
export const neuePruefung = (daten, gruppeId, titel, { vorgehen = null, erwartet = null } = {}, jetzt = zeitstempel()) => neuerEintrag(daten, 'test', titel, { oben: false, zusatz: { bereich: DEIN_TEST, vorgehen, erwartet, gruppe_id: gruppeMit(daten, gruppeId) ? gruppeId : null } }, jetzt);

// [{ gruppe, tests }], die eigenen in ihrer Reihenfolge, zuletzt { gruppe: null } für alles ohne Gruppe. Darin gilt dieselbe Reihenfolge wie bei „Anwendung bauen“.
export function nachGruppen(daten) {
  const alle = eintraegeVon(daten, 'test');
  const geordnet = (id) => { const l = alle.filter((t) => ((gruppeMit(daten, zusatzMit(daten, t.eintrag_id).gruppe_id) || {}).gruppe_id || null) === id); return STANDFOLGE.flatMap((art) => l.filter((t) => teststand(daten, t.eintrag_id) === art)); };
  return [...pruefgruppen(daten).map((gruppe) => ({ gruppe, tests: geordnet(gruppe.gruppe_id) })), { gruppe: null, tests: geordnet(null) }];
}
// Was rechts am Kopf steht: { text, art: gut | gelb | '' }. gut: ganz bestanden
export function gruppenstand(daten, tests) {
  const n = tests.length;
  const gut = tests.filter((t) => teststand(daten, t.eintrag_id) === 'gut').length;
  if (!n) return { text: '', art: '' };
  if (gut === n) return { text: n === 1 ? T('eine-bestanden') : T('alle-n-bestanden', n), art: 'gut' };
  if (tests.every((t) => teststand(daten, t.eintrag_id) === 'offen')) return { text: T('n-offen', n), art: '' };
  return { text: T('n-von-n-bestanden', gut, n), art: 'gelb' };
}

// ---------- Nicht bestanden: Was passiert jetzt? ----------

// Der Nutzer hat noch nicht gewählt, was aus dem letzten Fehlversuch wird, und nichts Offenes ist damit verknüpft.
export function fragtWasJetzt(daten, testId) {
  if (!istPm(daten) || ergebnisVon(daten, testId) !== 'nicht') return false;
  if (folgeVon(daten, versucheVon(daten, testId).at(-1))) return false;
  return !offenVerknuepft(daten, testId);
}
// Die offene Aufgabe oder Änderung, die schon an der Prüfung hängt
export function offenVerknuepft(daten, testId) {
  const e = eintragMit(daten, zusatzMit(daten, testId).traeger_id);
  return e && e.ablage === 'aktiv' && !istErledigtAn(daten, e) && !istVerworfen(daten, e) ? e : null;
}
