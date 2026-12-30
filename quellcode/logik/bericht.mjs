// Der Bericht zum Projektstand: der Stand als Liste, der Vergleich mit dem letzten Bericht und die Dateien für die KI. Reine Logik, für beide Projekttypen.
// Die App vergleicht selbst, die KI formuliert nur. Ohne Notizen, Links, Archiv und Papierkorb.
import { ersetztVon, fehlversuche, versucheVon } from './versuche.mjs';
import { N, ST, T, dateiname, alsTyp } from './sprache.mjs';
import { eintraegeVon, eintragMit, istAbgeschlossen, loescheEndgueltig, neuerEintrag, statusName, zusatzMit } from './eintraege.mjs';
import { ergebnisVon, etappenStand, etappenVon, verlaufVon } from './plan.mjs';
import { istZu, laufendePm } from './pmplan.mjs';
import { heuteTag } from './heute.mjs';
import { werMacht } from './personen.mjs';
import { istPm, textVon, vorgabenListe, zeitstempel } from './projekt.mjs';
import { istTagwert, nachZeit, tagpaar, terminStand } from './termine.mjs';
import { antwortVon, tagFuerKi } from './pmstand.mjs';
import { pmVorlage } from './vorlagen_pm.mjs';
import { alsDateiteil } from './pruefung.mjs';
import { entwurfsPlan, sammleDateien, versionenVon } from './paket.mjs';
import { tafelplan } from './gesamt.mjs';
import { ereignistext, teilereignisse } from './teilereignisse.mjs';
import { berichtLesbar } from './lesbar.mjs';

export const BERICHTSFORMEN = ['PDF', 'Word', 'PowerPoint'];
const HOECHSTENS_DATEIEN = 10;

// ---------- Stand ----------

// Alles, was in einen Bericht gehört, als Liste. Titel stehen darin im Wortlaut, damit der Stand von damals lesbar bleibt, auch wenn ein Eintrag weg ist.
export function berichtsstand(daten, jetzt = new Date()) {
  const p = daten.PROJEKT[0];
  const pm = istPm(daten);
  const titelZu = (id) => { const e = eintragMit(daten, id); return e && e.ablage !== 'papierkorb' ? N(e) : null; };
  // Erledigtes im Archiv zählt für den Vergleich mit, steht aber nicht im Stand.
  const mitErledigtem = (art) => daten.EINTRAG.filter((e) => e.art === art && (e.ablage === 'aktiv' || (e.ablage === 'archiv' && istAbgeschlossen(daten, e)))).sort((a, b) => (a.rang || 0) - (b.rang || 0));
  const archiv = (e) => (e.ablage === 'archiv' ? { archiv: true } : {});
  const laeuft = pm ? laufendePm(daten, heuteTag(jetzt)) : [];
  const beiTeilen = teilereignisse(daten);
  return {
    ...(beiTeilen.length ? { teilprojekte: beiTeilen } : {}),
    typ: pm ? 'pm' : 'bauen', tag: heuteTag(jetzt), name: String(p.name).replace(/\s+/g, ' '), version: (versionenVon(daten)[0] || {}).nummer || null,
    vorgaben: vorgabenListe(daten).map(({ eintrag }) => ({ id: eintrag.eintrag_id, titel: N(eintrag), text: textVon(daten, eintrag.eintrag_id).trim() })),
    etappen: etappenVon(daten).map((e) => { const z = zusatzMit(daten, e.eintrag_id); const zu = pm ? istZu(daten, e) : etappenStand(daten, e) === 'Abgenommen'; return { id: e.eintrag_id, titel: e.titel, von: z.von_am || null, bis: z.bis_am || null, inhalt: z.inhalt || null, fertig: z.fertig_wenn || null, zu, laeuft: !zu && (pm ? laeuft.includes(e) : etappenStand(daten, e) === 'Läuft') }; }),
    termine: nachZeit(daten, eintraegeVon(daten, 'termin')).map((e) => { const z = zusatzMit(daten, e.eintrag_id); return { id: e.eintrag_id, titel: e.titel, datum: z.datum || null, uhrzeit: z.uhrzeit || null, ort: z.ort || null, etappe: titelZu(z.etappe_id), vorbei: terminStand(daten, e, jetzt) !== 'kommt' }; }),
    aufgaben: mitErledigtem('aufgabe').map((e) => { const z = zusatzMit(daten, e.eintrag_id); return { id: e.eintrag_id, titel: e.titel, wer: werMacht(daten, e.eintrag_id) || null, bis: z.faellig_am || null, etappe: titelZu(z.etappe_id), zu: istAbgeschlossen(daten, e), ...archiv(e) }; }),
    // Was nicht geholfen hat, gilt nicht als erledigt. Es ging mit einer neuen Änderung weiter.
    aenderungen: mitErledigtem('aenderung').filter((e) => !ersetztVon(daten, e.eintrag_id)).map((e) => { const z = zusatzMit(daten, e.eintrag_id); return { id: e.eintrag_id, titel: e.titel, fehler: z.klasse === 'fehler', etappe: titelZu(z.etappe_id), zu: istAbgeschlossen(daten, e), stand: statusName(daten, e), ...archiv(e) }; }),
    tests: eintraegeVon(daten, 'test').map((e) => { const letztes = verlaufVon(daten, e.eintrag_id).pop() || {}; return { id: e.eintrag_id, titel: e.titel, etappe: titelZu(zusatzMit(daten, e.eintrag_id).etappe_id), ergebnis: ergebnisVon(daten, e.eintrag_id) || null, mangel: ergebnisVon(daten, e.eintrag_id) === 'mit Mangel' ? letztes.notiz || null : null, ...(fehlversuche(daten, e.eintrag_id) ? { versuche: versucheVon(daten, e.eintrag_id).length, nicht: fehlversuche(daten, e.eintrag_id) } : {}) }; }),
    entscheidungen: [...daten.VERLAUF.filter((v) => v.art === 'Entschieden' && (v.selbst || v.rueckfrage_id)).sort((a, b) => (a.zeit < b.zeit ? -1 : 1)).map((v) => ({ id: v.verlauf_id, titel: v.titel, text: antwortVon(v) || null, von: v.wer || null, am: v.zeit ? heuteTag(new Date(v.zeit)) : null, grund: v.grund || null })),
      ...eintraegeVon(daten, 'entscheidung').filter((e) => statusName(daten, e) === 'Entschieden').map((e) => ({ id: e.eintrag_id, titel: N(e), text: (daten.LOESUNGSWEG.find((w) => w.entscheidung_id === e.eintrag_id && w.gewaehlt) || {}).text || null, von: null, am: null, grund: zusatzMit(daten, e.eintrag_id).grund || null }))],
    fragen: daten.RUECKFRAGE.map((f) => ({ id: f.rueckfrage_id, titel: f.text, zu: !!f.erledigt_am, antwort: f.erledigt_am ? f.antwort || null : null })),
  };
}

const glattzeile = (x) => String(x ?? '').replace(/\s+/g, ' ').trim();
// Die Teile des Stands als Text mit Überschriften und Listen, in der Sprache der Ausgabe. Leeres sagt es, null fällt weg.
export const standteile = (s) => alsTyp(s.typ === 'pm', () => baueStandteile(s));
function baueStandteile(s) {
  const pm = s.typ === 'pm';
  const feld = (name, wert) => (wert ? name + ': ' + glattzeile(wert) : null);
  const zeile = (...x) => '- ' + x.filter(Boolean).join(' | ');
  const zuEtappe = (x) => feld(T('etappe-wort'), x.etappe);
  const da = (liste) => liste.filter((x) => !x.archiv);
  const ueber = (x) => !x.zu && istTagwert(x.bis) && x.bis < s.tag;
  const teil = (titel, zeilen) => '## ' + titel + '\n\n' + (zeilen.length ? zeilen.join('\n') : T('nichts-eingetragen'));
  const etappen = s.etappen.map((e) => [zeile(glattzeile(e.titel), feld(T('status-wort'), e.zu ? (pm ? T('abgeschlossen') : T('abgenommen-klein')) : e.laeuft ? T('laeuft') : T('kommt-spaeter')), pm ? feld(T('von-wort'), tagFuerKi(e.von)) : null, pm ? feld(T('bis'), tagFuerKi(e.bis)) : null, pm && e.zu === false && istTagwert(e.bis) && e.bis < s.tag ? T('zeitraum-vorbei') : null), feld('  ' + T('inhalt-wort'), e.inhalt), feld('  ' + T('fertig-wenn-wort'), e.fertig)].filter(Boolean).join('\n'));
  const aufgaben = da(s.aufgaben).map((a) => zeile(glattzeile(a.titel), feld(T('wer-wort'), a.wer || (pm ? T('niemand-genannt') : null)), feld(T('bis'), tagFuerKi(a.bis)), zuEtappe(a), feld(T('status-wort'), a.zu ? T('erledigt-klein') : ueber(a) ? T('ueberfaellig-klein') : T('offen-2'))));
  const wort = { bestanden: T('bestanden'), nicht: T('nicht-bestanden'), 'mit Mangel': T('mit-mangel-angenommen') };
  const tests = s.tests.map((t) => zeile(glattzeile(t.titel), zuEtappe(t), feld(T('ergebnis-wort'), wort[t.ergebnis] || T('noch-nicht-geprueft')), t.nicht ? feld(T('versuche-wort'), t.versuche) : null, t.nicht ? feld(T('nicht-bestanden'), t.nicht) : null, feld(T('mangel-wort'), t.mangel)));
  const aenderung = (l) => l.map((a) => zeile(glattzeile(a.titel), zuEtappe(a), feld(T('status-wort'), ST(a.stand))));
  const [fehler, wuensche] = [da(s.aenderungen).filter((a) => a.fehler), da(s.aenderungen).filter((a) => !a.fehler)];
  const entscheidungen = s.entscheidungen.map((e) => zeile(glattzeile(e.titel), feld(T('antwort-wort'), e.text), feld(T('von-wort'), e.von), e.am ? feld(T('am-wort'), tagFuerKi(e.am)) : null, feld(T('grund-wort'), e.grund)));
  const fragen = s.fragen.filter((f) => !f.zu).map((f) => zeile(glattzeile(f.titel)));
  return { vorgaben: '## ' + T('vorgaben') + '\n\n' + s.vorgaben.map((v) => '### ' + v.titel + '\n\n' + (v.text ? v.text.replace(/^(\s{0,3})(#{1,6}\s)/gm, '$1\\$2') : T('nicht-angegeben'))).join('\n\n'),
    etappen: teil(T('etappen-gross'), etappen), termine: pm ? teil(T('termine-wort'), s.termine.map((t) => zeile(glattzeile(t.titel), feld(T('datum-wort'), tagFuerKi(t.datum)), feld(T('uhrzeit-wort'), t.uhrzeit), feld(T('ort-wort'), t.ort), zuEtappe(t), feld(T('status-wort'), t.vorbei ? T('vorbei') : T('kommt'))))) : null,
    tests: pm && !tests.length ? null : teil(T('tests'), tests), aufgaben: teil(T('aufgaben-wort'), aufgaben), fehler: pm ? null : teil(T('fehler-wort'), aenderung(fehler)), aenderungen: pm && !da(s.aenderungen).length ? null : teil(T('aenderungen-wort'), aenderung(pm ? da(s.aenderungen) : wuensche)),
    ...(s.teilprojekte ? { teilprojekte: '## ' + T('aufgaben-bei-teilprojekten') + '\n\n' + ereignistext(s.teilprojekte, '###') } : {}),
    entscheidungen: teil(T('entscheidungen-wort'), entscheidungen), fragen: teil(T('offene-fragen'), fragen) };
}
export const standtext = (s) => ['# ' + T('stand-kopf', s.name, tagFuerKi(s.tag)) + (s.typ !== 'pm' && s.version ? '\n\n' + T('version', s.version) : ''), ...Object.values(standteile(s))].filter(Boolean).join('\n\n') + '\n';

// ---------- Vergleich ----------

// Reihenfolge und Farbe der Zeilen. Der Satz steht in den Texten unter „br-…-1“ und „br-…-n“.
const ZEILENFARBE = { 'aufgabe-erledigt': 'gut', 'etappe-zu': 'gut', 'etappe-abgenommen': 'gut', 'test-bestanden': 'gut', 'test-nicht': 'rot', 'test-mangel': 'gelb', 'fehler-erledigt': 'gut', 'aenderung-erledigt': 'gut', 'fehler-neu': 'rot', 'aenderung-neu': 'neu', 'termin-vorbei': 'gut', 'termin-verschoben': 'gelb', 'aufgabe-verschoben': 'gelb', 'etappe-verschoben': 'gelb', 'aufgabe-ueberfaellig': 'rot', 'termin-neu': 'neu', 'aufgabe-neu': 'neu', entscheidung: 'neu', 'vorgabe-geaendert': 'gelb', 'frage-beantwortet': 'gut' };
const NUR_PM = new Set(['termin-vorbei', 'termin-verschoben', 'aufgabe-verschoben', 'etappe-verschoben', 'aufgabe-ueberfaellig', 'termin-neu', 'aufgabe-neu', 'frage-beantwortet', 'etappe-zu']);
const NUR_BAUEN = new Set(['etappe-abgenommen', 'test-bestanden', 'test-nicht', 'test-mangel', 'fehler-erledigt', 'fehler-neu', 'aenderung-erledigt', 'aenderung-neu']);
// Liefert [{ art, farbe, eintraege: [{ titel, von, auf }] }]. von und auf stehen nur bei Verschobenem, als Paar aus Tag und Uhrzeit.
export function berichtsvergleich(alt, neu) {
  const aus = Object.fromEntries(Object.keys(ZEILENFARBE).map((k) => [k, []]));
  const finde = (liste) => { const m = new Map((alt[liste] || []).map((x) => [x.id, x])); return (x) => m.get(x.id); };
  const dazu = (art, x, mehr = {}) => aus[art].push({ titel: glattzeile(x.titel), ...mehr });
  const verschoben = (art, x, von, auf) => dazu(art, x, { von, auf });
  let war = finde('aufgaben');
  for (const a of neu.aufgaben) {
    const w = war(a);
    if (a.zu) { if (!w || !w.zu) dazu('aufgabe-erledigt', a); continue; }
    if (!w) dazu('aufgabe-neu', a); else if (w.bis && w.bis !== a.bis) verschoben('aufgabe-verschoben', a, [w.bis], [a.bis]);
    if (istTagwert(a.bis) && a.bis < neu.tag) dazu('aufgabe-ueberfaellig', a);
  }
  war = finde('termine');
  for (const t of neu.termine) {
    const w = war(t);
    if (!w && !t.vorbei) dazu('termin-neu', t);
    if (w && w.datum && (w.datum !== t.datum || (w.uhrzeit || null) !== (t.uhrzeit || null))) verschoben('termin-verschoben', t, [w.datum, w.uhrzeit], [t.datum, t.uhrzeit]);
    if (t.vorbei && (!w || !w.vorbei)) dazu('termin-vorbei', t);
  }
  war = finde('etappen');
  for (const e of neu.etappen) {
    const w = war(e);
    if (e.zu && !(w && w.zu)) dazu(neu.typ === 'pm' ? 'etappe-zu' : 'etappe-abgenommen', e);
    else if (!e.zu && w && w.bis && w.bis !== e.bis) verschoben('etappe-verschoben', e, [w.bis], [e.bis]);
    else if (!e.zu && w && w.von && w.von !== e.von) verschoben('etappe-verschoben', e, [w.von], [e.von]);
  }
  war = finde('tests');
  for (const t of neu.tests) if (t.ergebnis && t.ergebnis !== (war(t) || {}).ergebnis) dazu({ bestanden: 'test-bestanden', nicht: 'test-nicht' }[t.ergebnis] || 'test-mangel', t);
  war = finde('aenderungen');
  for (const a of neu.aenderungen) { const w = war(a); const art = a.fehler ? 'fehler' : 'aenderung'; if (a.zu && !(w && w.zu)) { if (a.stand !== 'Verworfen') dazu(art + '-erledigt', a); } else if (!a.zu && !w) dazu(art + '-neu', a); }
  war = finde('entscheidungen');
  for (const e of neu.entscheidungen) if (!war(e)) dazu('entscheidung', e);
  war = finde('vorgaben');
  for (const v of neu.vorgaben) { const w = war(v); if (w ? w.text !== v.text : v.text) dazu('vorgabe-geaendert', v); }
  war = finde('fragen');
  for (const f of neu.fragen) if (f.zu && !(war(f) || {}).zu) dazu('frage-beantwortet', f);
  const weg = neu.typ === 'pm' ? NUR_BAUEN : NUR_PM;
  return Object.keys(ZEILENFARBE).filter((k) => aus[k].length && !weg.has(k)).map((art) => ({ art, farbe: ZEILENFARBE[art], eintraege: aus[art] }));
}
// Wie viel sich seitdem geändert hat. Was damals schon überfällig war, ist keine Änderung.
export function aenderungenSeit(alt, neu) {
  const n = berichtsvergleich(alt, neu).filter((z) => z.art !== 'aufgabe-ueberfaellig').reduce((s, z) => s + z.eintraege.length, 0);
  if (neu.typ !== 'pm') return n;
  const war = new Map((alt.aufgaben || []).map((x) => [x.id, x]));
  return n + neu.aufgaben.filter((a) => { const w = war.get(a.id); return !a.zu && w && !w.zu && istTagwert(a.bis) && w.bis === a.bis && a.bis < neu.tag && !(a.bis < alt.tag); }).length;
}
// wort: wie ein Tag geschrieben wird, auf der Seite anders als für die KI
export function vergleichssatz(art, n) {
  const eins = n === 1;
  return { 'aufgabe-erledigt': eins ? T('br-aufgabe-erledigt-1') : T('br-aufgabe-erledigt-n', n), 'aufgabe-neu': eins ? T('br-aufgabe-neu-1') : T('br-aufgabe-neu-n', n), 'aufgabe-ueberfaellig': eins ? T('br-aufgabe-spaet-1') : T('br-aufgabe-spaet-n', n), 'aufgabe-verschoben': eins ? T('br-frist-1') : T('br-frist-n', n),
    'termin-neu': eins ? T('br-termin-neu-1') : T('br-termin-neu-n', n), 'termin-vorbei': eins ? T('br-termin-vorbei-1') : T('br-termin-vorbei-n', n), 'termin-verschoben': eins ? T('br-termin-verschoben-1') : T('br-termin-verschoben-n', n),
    'etappe-zu': eins ? T('br-etappe-zu-1') : T('br-etappe-zu-n', n), 'etappe-abgenommen': eins ? T('br-etappe-abgenommen-1') : T('br-etappe-abgenommen-n', n), 'etappe-verschoben': eins ? T('br-etappe-verschoben-1') : T('br-etappe-verschoben-n', n),
    'test-bestanden': eins ? T('br-test-bestanden-1') : T('br-test-bestanden-n', n), 'test-nicht': eins ? T('br-test-nicht-1') : T('br-test-nicht-n', n), 'test-mangel': eins ? T('br-test-mangel-1') : T('br-test-mangel-n', n),
    'fehler-erledigt': eins ? T('br-fehler-erledigt-1') : T('br-fehler-erledigt-n', n), 'fehler-neu': eins ? T('br-fehler-neu-1') : T('br-fehler-neu-n', n), 'aenderung-erledigt': eins ? T('br-aenderung-erledigt-1') : T('br-aenderung-erledigt-n', n), 'aenderung-neu': eins ? T('br-aenderung-neu-1') : T('br-aenderung-neu-n', n),
    entscheidung: eins ? T('br-entscheidung-1') : T('br-entscheidung-n', n), 'vorgabe-geaendert': eins ? T('br-vorgabe-1') : T('br-vorgabe-n', n), 'frage-beantwortet': eins ? T('br-frage-1') : T('br-frage-n', n) }[art];
}
export function vergleichseintrag(x, fuerKi = null) {
  if (!x.von) return x.titel;
  const wort = fuerKi || tagpaar(x.von[0], x.auf[0]);
  const wann = ([tag, uhr]) => (tag ? wort(tag) + (uhr ? ', ' + uhr : '') : T('kein-datum'));
  return T('vom-auf', x.titel, wann(x.von), wann(x.auf));
}
export function seittext(alt, neu) {
  const zeilen = berichtsvergleich(alt, neu);
  return '# ' + T('seit-kopf', tagFuerKi(alt.tag)) + '\n\n' + T('app-hat-verglichen') + '\n\n' + (zeilen.length ? zeilen.map((z) => '## ' + vergleichssatz(z.art, z.eintraege.length) + '\n\n' + z.eintraege.map((x) => '- ' + vergleichseintrag(x, tagFuerKi)).join('\n')).join('\n\n') : T('seitdem-nichts-geaendert')) + '\n';
}

// ---------- Merken ----------

const zeileZu = (daten, z) => ({ eintrag: eintragMit(daten, z.eintrag_id), ...z });
export const berichteVon = (daten) => daten.BERICHT.filter((z) => z.gemerkt_am).map((z) => zeileZu(daten, z)).filter((x) => x.eintrag && x.eintrag.ablage === 'aktiv').sort((a, b) => (a.geholt_am < b.geholt_am ? 1 : -1));
// Verglichen wird mit dem letzten Bericht, dessen Stand sich lesen lässt.
export const letzterBericht = (daten) => berichteVon(daten).find(berichtLesbar) || null;
export const wartenderBericht = (daten) => { const z = daten.BERICHT.filter((x) => !x.gemerkt_am && x.geholt_am).pop(); return z && eintragMit(daten, z.eintrag_id) ? zeileZu(daten, z) : null; };
export const berichtsdatei = (daten, id) => daten.ANHANG.find((a) => a.eintrag_id === id && a.typ === 'datei') || null;
// Geholt heißt noch nicht gemerkt. Wer noch einmal holt, bekommt den Stand von jetzt.
export function gibBerichtAus(daten, { art = 'zwischenbericht', form = 'PDF' } = {}, jetzt = new Date()) {
  const wann = zeitstempel(jetzt);
  const stand = { ...berichtsstand(daten, jetzt), form };
  const da = wartenderBericht(daten);
  if (da) { const z = zusatzMit(daten, da.eintrag_id); Object.assign(z, { art, geholt_am: wann, stand }); return da.eintrag_id; }
  return neuerEintrag(daten, 'bericht', 'Bericht zum Projektstand', { zusatz: { art, geholt_am: wann, gemerkt_am: null, stand } }, wann).eintrag_id;
}
export function merkeBericht(daten, id, jetzt = zeitstempel()) {
  const z = zusatzMit(daten, id);
  if (!z.eintrag_id || z.gemerkt_am) return false;
  z.gemerkt_am = jetzt;
  daten.PROJEKT[0].geaendert_am = jetzt;
  return true;
}
export const entferneBericht = (daten, anhaenge, id) => !!eintragMit(daten, id) && (loescheEndgueltig(daten, anhaenge, [id]), true);

// ---------- Dateien für die KI ----------

const FORMDATEI = { PDF: () => T('form-pdf'), Word: () => T('form-word'), PowerPoint: () => T('form-powerpoint') };
export function berichtsauftrag(daten, { art, form, stand, alt = null, bilder = [], jetzt = new Date() }) {
  const pm = stand.typ === 'pm';
  const schluss = art === 'abschlussbericht';
  const werte = { Projektname: stand.name, Heute: tagFuerKi(heuteTag(jetzt)), Version: stand.version || T('noch-keine-version'), Form: form, Art: schluss ? T('art-abschlussbericht') : T('art-zwischenbericht'), Seit: alt ? T('datei-seit', tagFuerKi(alt.tag)) + '\n' : '', Entwuerfe: bilder.map((b) => '- ' + b.zeile + '\n').join(''),
    Stil: form === 'PowerPoint' ? T('frage-stil') : T('frage-vorlage'), Inhalt: pmVorlage(schluss ? 'INHALT_ABSCHLUSS' : 'INHALT_ZWISCHEN'),
    // Der Satz steht nur da, wenn es solche Tests gibt. Sonst bleibt der Prompt, wie er war.
    Mehrfach: stand.tests.some((t) => t.nicht > 1) ? '- ' + T('bericht-mehrfach-nicht') + '\n' : '', Datei: FORMDATEI[form]() };
  return pmVorlage(pm ? 'BERICHT_PM' : 'BERICHT_BAUEN', werte);
}

// Liefert { name, dateien: [{ name, daten }], ohnePlatz: [Namen], text }. text: alles in einem, für „Nur den Prompt kopieren“
export async function baueBericht(daten, anhaenge, { art, form, stand, alt = null }, { macheBild = null, masse = null, macheTafel = null, weiter = () => '' } = {}, jetzt = new Date()) {
  const schluss = art === 'abschlussbericht';
  const vergleich = alt && !schluss ? alt : null;
  const alsBytes = (x) => new TextEncoder().encode(x);
  const texte = [[dateiname('STAND.md'), standtext(stand)], ...(vergleich ? [[dateiname('SEIT_DEM_LETZTEN_BERICHT.md'), seittext(vergleich, stand)]] : [])];
  const bilder = [];
  const ohnePlatz = [];
  if (stand.typ === 'bauen' && macheBild) {
    const plan = entwurfsPlan(daten);
    const { bilder: roh } = await sammleDateien(daten, anhaenge, plan, macheBild);
    const platz = HOECHSTENS_DATEIEN - texte.length - 2;
    const kurz = (n) => n.split('/').pop();
    const titel = (b) => N(eintragMit(daten, b.von));
    const einzeln = (b) => bilder.push({ name: kurz(b.name), daten: b.daten, zeile: T('entwurf-der-seite', kurz(b.name), titel(b)) });
    if (roh.length <= platz) roh.forEach(einzeln);
    else {
      const mass = [];
      for (const b of roh) { const m = await masse(b.daten); mass.push({ name: b.name, breite: m ? m.breite : 0, hoehe: m ? m.hoehe : 0 }); }
      let p = tafelplan(mass);
      for (const k of [0.5, 0.35, 0.2]) if (p.tafeln.length + p.einzeln.length > platz) p = tafelplan(mass, k);
      for (const [i, t] of p.tafeln.entries()) {
        const drauf = t.felder.map((f, k) => ({ ...f, titel: k + 1 + '  ' + titel(roh.find((b) => b.name === f.name)) }));
        const name = T('bildtafel-png', T('entwuerfe-datei'), i + 1);
        bilder.push({ name, daten: await macheTafel({ ...t, felder: drauf }, roh), zeile: T('tafel-der-seiten', name, drauf.map((f) => f.titel.replace(/^\d+ {2}/, '')).join(', ')) });
      }
      for (const n of p.einzeln) { const b = roh.find((x) => x.name === n); if (bilder.length < platz) einzeln(b); else ohnePlatz.push(titel(b)); }
    }
  }
  const auftrag = (mitBildern) => berichtsauftrag(daten, { art, form, stand, alt: vergleich, bilder: mitBildern ? bilder : [], jetzt });
  const name = T('bericht-zip', alsDateiteil(stand.name), stand.tag);
  const dateien = [[dateiname('AUFTRAG.md'), auftrag(true)], ...texte, [dateiname('SO_GEHT_ES_WEITER.txt'), weiter(name + '.zip')]].map(([n, x]) => ({ name: n, daten: alsBytes(x) }));
  return { name, dateien: [...dateien.slice(0, -1), ...bilder.map(({ name: n, daten: x }) => ({ name: n, daten: x })), dateien[dateien.length - 1]], ohnePlatz, text: [auftrag(false).trimEnd(), ...texte.map(([n, x]) => '---\n\n# ' + n + '\n\n' + x.trimEnd())].join('\n\n') + '\n' };
}
export const berichtsanleitung = (zip) => [T('so-geht-es-weiter-kopf'), T('jetzt-ganz-neuer-chat'), '1. ' + T('zieh-zip-hinein') + ' ' + T('chat-nimmt-keine-zip-einzeln') + ' (' + zip + ')', '2. ' + T('schick-alles-ab') + '. ' + T('ki-fragt-fuer-wen'), '3. ' + T('lade-bericht-herunter'), T('danach-bericht-merken')].join('\n\n') + '\n';
