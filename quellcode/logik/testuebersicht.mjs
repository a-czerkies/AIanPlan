// Was an einem Test steht: sein Stand heute, die Zeile unter dem Namen, der Verlauf und die Übersicht im Testprotokoll. Reine Logik.
import { istPm } from './projekt.mjs';
import { N, T, alsTyp, gebiet } from './sprache.mjs';
import { eintragMit, istErledigtAn, istVerworfen, zusatzMit } from './eintraege.mjs';
import { ERGEBNISWORT, ergebnisVon, etappenWort, verlaufVon } from './plan.mjs';
import { istWiederDran, kiSagteNichts } from './rueckgabe.mjs';
import { fehlversuche, folgeVon, versucheVon } from './versuche.mjs';

// „erneut“: nicht bestanden, und was daraus wurde, ist erledigt. Das zählt als noch zu prüfen.
export const teststand = (daten, testId) => { const e = ergebnisVon(daten, testId); return e === 'nicht' && istWiederDran(daten, testId) ? 'erneut' : { bestanden: 'gut', 'mit Mangel': 'mangel', nicht: 'fehl' }[e] || 'offen'; };
export const STANDFOLGE = ['fehl', 'erneut', 'offen', 'mangel', 'gut'];
export const teststandname = (art) => ({ gut: ERGEBNISWORT.bestanden, mangel: ERGEBNISWORT['mit Mangel'], fehl: ERGEBNISWORT.nicht, erneut: T('erneut-pruefen') }[art] || T('noch-offen-3'));

export const langerTag = (zeit, mitJahr = true) => new Date(zeit).toLocaleDateString(gebiet(), { day: 'numeric', month: 'long', ...(mitJahr ? { year: 'numeric' } : {}) });
export const langeZeit = (zeit) => langerTag(zeit) + ', ' + new Date(zeit).toLocaleTimeString(gebiet(), { hour: '2-digit', minute: '2-digit' });

// Was aus einem Versuch wurde: { eintrag, art: offen | erledigt | verworfen, am }. Meldet die KI die Änderung als erledigt, gilt sie für den Test als erledigt.
export function folgestand(daten, x) {
  const eintrag = folgeVon(daten, x);
  if (!eintrag) return null;
  if (istVerworfen(daten, eintrag)) return { eintrag, art: 'verworfen', am: null };
  const alle = verlaufVon(daten, x.test_id);
  const danach = alle.slice(alle.indexOf(x) + 1);
  const bis = danach.findIndex((y) => y.ergebnis);
  const letzter = bis < 0;
  const gemeldet = !(letzter && kiSagteNichts(daten, x.test_id)) && (letzter ? danach : danach.slice(0, bis)).find((y) => y.gemeldet_von === 'KI' && !y.ergebnis);
  if (istErledigtAn(daten, eintrag)) { const v = daten.VERLAUF.filter((y) => y.eintrag_id === eintrag.eintrag_id && /(erledigt|übernommen)$/.test(y.titel || '')).pop(); return { eintrag, art: 'erledigt', am: (gemeldet || {}).getestet_am || (v || {}).zeit || eintrag.geaendert_am }; }
  return gemeldet && letzter && istWiederDran(daten, x.test_id) ? { eintrag, art: 'erledigt', am: gemeldet.getestet_am } : { eintrag, art: 'offen', am: null };
}
export const folgewort = (f) => (f.art === 'erledigt' ? T('erledigt-am-tag', langerTag(f.am, new Date(f.am).getFullYear() !== new Date().getFullYear())) : f.art === 'offen' ? T('offen-klein') : T('verworfen-klein'));

// Die Zeile unter dem Namen: { rot, rest }. rot steht auch nach „Bestanden“ rot da. null, solange es keinen Versuch gibt.
export function testzeile(daten, testId) {
  const alle = versucheVon(daten, testId);
  if (!alle.length) return null;
  const x = alle.at(-1);
  const n = fehlversuche(daten, testId);
  const rot = n ? T('n-mal-nicht-bestanden', n) : '';
  if (x.ergebnis === 'bestanden') return { rot, rest: n ? T('dann-bestanden-im', alle.length) : T('bestanden-im', alle.length) };
  if (x.ergebnis === 'mit Mangel') return n ? { rot, rest: T('dann-mit-mangel') } : null;
  const f = folgestand(daten, x);
  const aufgabe = f && f.eintrag.art === 'aufgabe';
  return { rot, rest: !f || f.art === 'verworfen' ? '' : ' · ' + T((aufgabe ? 'aufgabe-ist-' : 'aenderung-ist-') + f.art) };
}
export const testzeileText = (daten, testId) => { const z = testzeile(daten, testId); return z ? z.rot + z.rest : ''; };

// Der Verlauf, das Neueste zuerst: { zeilen, frueher, alleNicht }. Zu sehen sind die letzten drei nicht bestandenen Versuche und alles danach.
export function verlaufsteile(daten, testId, alles = false) {
  const versuche = versucheVon(daten, testId);
  const zeilen = verlaufVon(daten, testId).map((x) => ({ x, nr: x.ergebnis ? versuche.indexOf(x) + 1 : 0, folge: x.ergebnis === 'nicht' ? folgestand(daten, x) : null }));
  const nicht = versuche.filter((x) => x.ergebnis === 'nicht');
  const ab = nicht.length > 3 ? versuche.indexOf(nicht.at(-3)) : 0;
  const frueher = alles ? [] : versuche.slice(0, ab);
  return { zeilen: (frueher.length ? zeilen.slice(zeilen.findIndex((z) => z.x === versuche[ab])) : zeilen).reverse(), frueher: frueher.length, alleNicht: frueher.length > 0 && frueher.every((x) => x.ergebnis === 'nicht') };
}
export const frueherText = (v) => (v.frueher === 1 ? T(v.alleNicht ? 'frueher-1-nicht' : 'frueher-1') : T(v.alleNicht ? 'frueher-n-nicht' : 'frueher-n', v.frueher));

// Die Übersicht im Testprotokoll: { zeilen, tests, versuche, nicht, mehrfach }. Was am häufigsten durchgefallen ist, steht oben, was nie geprüft wurde, unten.
export function testuebersicht(daten) {
  const zeilen = daten.EINTRAG.filter((e) => e.art === 'test' && e.ablage !== 'papierkorb').map((test) => {
    const id = test.eintrag_id;
    const z = zusatzMit(daten, id);
    const wo = eintragMit(daten, z.etappe_id) || eintragMit(daten, z.traeger_id);
    const alle = versucheVon(daten, id);
    const gruppe = (istPm(daten) && z.gruppe_id && (daten.PRUEFGRUPPE || []).find((g) => g.gruppe_id === z.gruppe_id) || {}).name || '';
    const mit = (ort) => [gruppe, ort].filter(Boolean).join(' · ');
    return { id, name: N(test), wo: mit(wo ? (wo.art === 'etappe' ? etappenWort(daten, wo) : N(wo)) : ''), woLang: mit(wo ? N(wo) : ''), nicht: fehlversuche(daten, id), versuche: alle.length, stand: teststand(daten, id), am: (alle.at(-1) || {}).getestet_am || null, archiv: test.ablage === 'archiv' };
  }).sort((a, b) => !!b.versuche - !!a.versuche || b.nicht - a.nicht || (a.am === b.am ? 0 : a.am < b.am ? 1 : -1));
  const summe = (k) => zeilen.reduce((n, z) => n + z[k], 0);
  return { zeilen, tests: zeilen.length, versuche: summe('versuche'), nicht: summe('nicht'), mehrfach: zeilen.filter((z) => z.nicht > 1).length };
}
export const summensatz = (u) => T('protokoll-summe', u.tests + ' ' + (u.tests === 1 ? T('test-klein') : T('tests-klein')), u.versuche + ' ' + (u.versuche === 1 ? T('versuch-wort') : T('versuche-klein')), u.nicht);

// Für Menschen: die Übersicht und je Test der ganze Verlauf. null, solange nichts geprüft ist.
export const protokollText = (daten) => alsTyp(istPm(daten), () => baueProtokoll(daten));
function baueProtokoll(daten) {
  const u = testuebersicht(daten);
  if (!u.versuche) return null;
  const glatt = (x) => String(x ?? '').replace(/\s+/g, ' ').trim();
  const zelle = (x) => glatt(x).replace(/\|/g, '\\|');
  const tabelle = ['| ' + [T('test-wort'), T('nicht-bestanden'), T('versuche-wort'), T('stand-heute'), T('zuletzt-geprueft')].join(' | ') + ' |', '|---|---|---|---|---|', ...u.zeilen.map((z) => '| ' + [z.name + (z.woLang ? ' (' + z.woLang + ')' : '') + (z.archiv ? ', ' + T('archiv', '') : ''), z.nicht, z.versuche, teststandname(z.stand), z.am ? langerTag(z.am) : '–'].map(zelle).join(' | ') + ' |')].join('\n');
  const verlauf = u.zeilen.filter((z) => z.versuche).map((z) => '## ' + glatt(z.name) + (z.woLang ? ' (' + glatt(z.woLang) + ')' : '') + '\n\n' + verlaufsteile(daten, z.id, true).zeilen.map(({ x, nr, folge }) => ['- **' + (x.ergebnis ? T('versuch-ergebnis', nr, ERGEBNISWORT[x.ergebnis]) : T('notiz')) + '**, ' + langeZeit(x.getestet_am) + (x.gemeldet_von === 'KI' ? ', ' + T('von-der-ki-gemeldet') : ''),
    x.ergebnis === 'nicht' ? '  - ' + T('begruendung-wort') + ': ' + (glatt(x.notiz) || T('ohne-begruendung')) : x.notiz ? '  - ' + (x.ergebnis === 'mit Mangel' ? T('mangel-wort') + ': ' : '') + glatt(x.notiz) : '', folge ? '  - ' + T(folge.eintrag.art === 'aufgabe' ? 'aufgabe' : 'aenderung') + ': ' + T('zeichen', glatt(N(folge.eintrag))) + ', ' + folgewort(folge) : ''].filter(Boolean).join('\n')).join('\n'));
  return ['# ' + T('testprotokoll'), glatt(daten.PROJEKT[0].name), summensatz(u), tabelle, ...verlauf].join('\n\n') + '\n';
}
