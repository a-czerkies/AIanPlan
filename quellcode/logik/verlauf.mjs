// Projektverlauf: Er entsteht aus dem Vergleich vorher und nachher, damit keine Stelle das Mitschreiben vergessen kann.
import { eintragMit, istAbgeschlossen, partnerVon, statusName, statusZu, umbenanntSatz, zusatzMit } from './eintraege.mjs';
import { istPm, neueKennung, zeitstempel } from './projekt.mjs';
import { heuteTag } from './heute.mjs';
import { satzVonEntscheidung } from './pmsatz.mjs';
import { tagpaar, terminName } from './termine.mjs';
import { eintraegeBei } from './teilereignisse.mjs';
import { teilprojektVon, teilprojektname } from './zuordnung.mjs';
import { N, T, W, zeigeText } from './sprache.mjs';

export const VERLAUFSFILTER = { alles: 'Alles', Entschieden: 'Entschieden', 'Geändert': 'Geändert', Verworfen: 'Verworfen', Ausgegeben: 'Ausgegeben' };
const VERLAUFSWORT = { aufgabe: 'Aufgabe', aenderung: 'Änderung', idee: 'Idee' };

export function merkeVerlauf(daten, art, titel, mehr = {}, jetzt = zeitstempel()) {
  const v = { verlauf_id: neueKennung(), projekt_id: daten.PROJEKT[0].projekt_id, eintrag_id: null, rueckfrage_id: null, zeit: jetzt, art, titel, text: null, grund: null, von: 'du', selbst: false, wer: null, termin_id: null, fundstelle: null, ...mehr };
  daten.VERLAUF.push(v);
  return v;
}

// Bis 0.17.1 stand auf Wunsch dabei, von welcher KI die Antwort kam. Alte Einträge und das Feld ki_name bleiben, neue nennen keine mehr.
export const merkeAntwort = (daten, art, was, mehr = {}, jetzt = zeitstempel()) => merkeVerlauf(daten, art, was + ' übernommen', mehr, jetzt);

export function setzeVerlaufsgrund(daten, id, grund, jetzt = zeitstempel()) {
  const v = daten.VERLAUF.find((x) => x.verlauf_id === id);
  const neu = String(grund).trim() || null;
  if (!v || (v.grund || null) === neu) return false;
  v.grund = neu;
  daten.PROJEKT[0].geaendert_am = jetzt;
  return true;
}

// ---------- Selbst eingetragene Entscheidungen ----------
// am: Tag der Entscheidung. Bei heute gilt die Uhrzeit, sonst der Mittag dieses Tages, die Anzeige nennt dann keine Uhrzeit.
const zeitAmTag = (am, jetzt) => { const heute = heuteTag(new Date(jetzt)); if (!am || am === heute) return jetzt; const [j, m, t] = am.split('-').map(Number); return zeitstempel(new Date(j, m - 1, t, 12)); };
const wortOderNull = (x) => String(x ?? '').trim() || null;
export function neueEntscheidung(daten, { titel, wer = '', am = null, grund = '', termin_id = null, fundstelle = null }, jetzt = zeitstempel()) {
  const text = wortOderNull(titel);
  if (!text) return null;
  daten.PROJEKT[0].geaendert_am = jetzt;
  return merkeVerlauf(daten, 'Entschieden', text.replace(/\s+/g, ' '), { zeit: zeitAmTag(am, jetzt), selbst: true, wer: wortOderNull(wer), grund: wortOderNull(grund), termin_id: termin_id || null, fundstelle: wortOderNull(fundstelle) }, jetzt);
}
const selbstMit = (daten, id) => daten.VERLAUF.find((v) => v.verlauf_id === id && v.selbst) || null;
export function entscheidungsangaben(daten, id) { const v = selbstMit(daten, id); return v ? { titel: v.titel, wer: v.wer || '', am: v.zeit ? heuteTag(new Date(v.zeit)) : '', grund: v.grund || '' } : null; }
// Was die App selbst mitgeschrieben hat, lässt sich weder ändern noch löschen.
export function aendereEntscheidung(daten, id, x, jetzt = zeitstempel()) {
  const v = selbstMit(daten, id);
  if (!v || (x.titel !== undefined && !wortOderNull(x.titel))) return false;
  const neu = { ...(x.titel !== undefined ? { titel: wortOderNull(x.titel).replace(/\s+/g, ' ') } : {}), ...(x.wer !== undefined ? { wer: wortOderNull(x.wer) } : {}), ...(x.grund !== undefined ? { grund: wortOderNull(x.grund) } : {}), ...(x.termin_id !== undefined ? { termin_id: x.termin_id } : {}), ...(x.am && x.am !== entscheidungsangaben(daten, id).am ? { zeit: zeitAmTag(x.am, jetzt) } : {}) };
  if (Object.entries(neu).every(([k, w]) => (v[k] ?? null) === w)) return false;
  Object.assign(v, neu);
  daten.PROJEKT[0].geaendert_am = jetzt;
  return true;
}
export function entferneEntscheidung(daten, id, jetzt = zeitstempel()) {
  if (!selbstMit(daten, id)) return false;
  daten.VERLAUF = daten.VERLAUF.filter((v) => v.verlauf_id !== id);
  daten.PROJEKT[0].geaendert_am = jetzt;
  return true;
}

// Trägt ein, was sich zwischen vorher und jetzt an Ereignissen getan hat. Einzelne Eingaben gehören nicht dazu.
export function schreibeVerlauf(vorher, daten, jetzt = zeitstempel()) {
  // Steht zu einem Eintrag schon eine Zeile mit Quelle da, kommt keine zweite dazu.
  const kannte = new Set(vorher.VERLAUF.map((v) => v.verlauf_id));
  // Dasselbe gilt, wenn das Hauptprojekt ihn wieder geöffnet hat. Dort steht auch der Grund.
  const mitQuelle = new Set(daten.VERLAUF.filter((v) => !kannte.has(v.verlauf_id) && (v.fundstelle || String(v.titel).endsWith('“ vom Hauptprojekt wieder geöffnet')) && v.eintrag_id && !v.selbst).map((v) => v.eintrag_id));
  const neu = (art, titel, mehr) => (mehr && mitQuelle.has(mehr.eintrag_id) ? null : merkeVerlauf(daten, art, titel, mehr, jetzt));
  const [alt, p] = [vorher.PROJEKT[0], daten.PROJEKT[0]];
  // Beim Übernehmen steht die Freigabe schon in der Zeile zum Plan.
  const schonDa = new Set(vorher.VERLAUF.map((v) => v.verlauf_id));
  const imPlan = daten.VERLAUF.some((v) => !schonDa.has(v.verlauf_id) && /^Plan übernommen(,|$)/.test(v.titel));
  if (p.plan_frei_am && p.plan_frei_am !== alt.plan_frei_am && !imPlan && !istPm(daten)) neu('Entschieden', 'Plan freigegeben');
  if (p.abgenommen_am && p.abgenommen_am !== alt.abgenommen_am) neu('Entschieden', 'Das Ganze abgenommen');
  if (!p.abgenommen_am && alt.abgenommen_am) neu('Geändert', 'Abnahme des Ganzen zurückgenommen');
  for (const s of p.uebersprungene_schritte || []) if (!(alt.uebersprungene_schritte || []).includes(s)) { if (s === 'Bauen') neu('Entschieden', 'Als fertig gebaut bestätigt'); else neu('Geändert', 'Schritt „' + s + '“ übersprungen'); }
  const war = new Map(vorher.EINTRAG.map((e) => [e.eintrag_id, e]));
  const wechsel = daten.EINTRAG.filter((e) => war.has(e.eintrag_id) && VERLAUFSWORT[e.art] && war.get(e.eintrag_id).status_id !== e.status_id);
  for (const e of daten.EINTRAG) {
    const v = war.get(e.eintrag_id);
    if (!v || e.art !== 'vorgabe') continue;
    if (v.titel !== e.titel) neu('Geändert', umbenanntSatz(v.titel, e.titel), { eintrag_id: e.eintrag_id });
    if (v.ablage === e.ablage) continue;
    if (e.ablage === 'archiv') neu('Geändert', 'Punkt „' + e.titel + '“ archiviert', { eintrag_id: e.eintrag_id });
    if (e.ablage === 'aktiv') neu('Geändert', 'Punkt „' + e.titel + '“ zurückgeholt', { eintrag_id: e.eintrag_id });
  }
  for (const e of wechsel) {
    // Änderung und verknüpfte Aufgabe wechseln gemeinsam. Eine Zeile genügt.
    const paar = e.art === 'aufgabe' ? partnerVon(daten, e.eintrag_id) : null;
    if (paar && wechsel.includes(paar)) continue;
    const zu = istAbgeschlossen(daten, e);
    const teil = teilprojektVon(daten, e.eintrag_id);
    const vorStatus = statusZu(vorher, war.get(e.eintrag_id));
    const warZu = !!(vorStatus && vorStatus.ist_abschluss);
    const name = statusName(daten, e);
    const mehr = { eintrag_id: e.eintrag_id, text: teil ? 'Macht das Teilprojekt „' + teil.name + '“.' : partnerVon(daten, e.eintrag_id) ? 'Gilt auch für die verknüpfte ' + (e.art === 'aufgabe' ? 'Änderung' : 'Aufgabe') + '.' : null };
    if (name === 'Verworfen') neu('Verworfen', e.titel, { ...mehr, text: VERLAUFSWORT[e.art] + ' verworfen.' + (teil ? ' ' + mehr.text : '') });
    else if (zu) neu('Geändert', VERLAUFSWORT[e.art] + ' „' + e.titel + '“ ' + (name === 'Übernommen' ? 'übernommen' : 'erledigt'), mehr);
    else if (warZu) neu('Geändert', VERLAUFSWORT[e.art] + ' „' + e.titel + '“ wieder geöffnet', mehr);
  }
  const spalte = (d, t, k) => new Map(d[t].map((z) => [z[k], z]));
  const vorgaben = spalte(vorher, 'VORGABE', 'eintrag_id');
  for (const z of daten.VORGABE) if (z.uebersprungen_am && !(vorgaben.get(z.eintrag_id) || {}).uebersprungen_am) neu('Geändert', 'Punkt „' + eintragMit(daten, z.eintrag_id).titel + '“ übersprungen', { eintrag_id: z.eintrag_id, text: p.mit_ki === false ? 'Der Punkt bleibt offen.' : 'Die KI soll etwas vorschlagen.' });
  const varianten = spalte(vorher, 'VARIANTE', 'variante_id');
  for (const v of daten.VARIANTE) if (v.gewaehlt && !(varianten.get(v.variante_id) || {}).gewaehlt) neu('Entschieden', 'Entwurf für „' + (eintragMit(daten, v.ansicht_id) || {}).titel + '“ bestätigt', { eintrag_id: v.ansicht_id });
  const etappen = spalte(vorher, 'ETAPPE', 'eintrag_id');
  for (const z of daten.ETAPPE) if (z.abgenommen_am && !(etappen.get(z.eintrag_id) || {}).abgenommen_am) neu('Entschieden', '„' + eintragMit(daten, z.eintrag_id).titel + '“ ' + (istPm(daten) ? 'abgeschlossen' : 'abgenommen'), { eintrag_id: z.eintrag_id });
  for (const z of daten.ETAPPE) if (!z.abgenommen_am && (etappen.get(z.eintrag_id) || {}).abgenommen_am) neu('Geändert', '„' + eintragMit(daten, z.eintrag_id).titel + '“ wieder geöffnet', { eintrag_id: z.eintrag_id, text: istPm(daten) ? null : 'Die Abnahme ist zurückgenommen. Testergebnisse bleiben.' });
  verschobenes(vorher, daten, neu);
  // Ein Test wird zur Änderung, und eine Änderung wechselt die Etappe
  const paarwort = (b) => b.von_id + '/' + b.nach_id;
  const schonGemeldet = new Set(vorher.BEZIEHUNG.filter((b) => b.typ === 'gemeldet als').map(paarwort));
  for (const b of daten.BEZIEHUNG) if (b.typ === 'gemeldet als' && !schonGemeldet.has(paarwort(b)) && !war.has(b.nach_id) && eintragMit(daten, b.nach_id)) neu('Geändert', 'Test „' + eintragMit(daten, b.von_id).titel + (eintragMit(daten, b.nach_id).art === 'aufgabe' ? '“ als Aufgabe aufgenommen' : '“ als Änderung aufgenommen'), { eintrag_id: b.nach_id });
  const aenderungen = spalte(vorher, 'AENDERUNG', 'eintrag_id');
  for (const z of daten.AENDERUNG) {
    const v = aenderungen.get(z.eintrag_id);
    if (!v || (v.etappe_id || null) === (z.etappe_id || null) || (v.etappe_id && !eintragMit(daten, v.etappe_id))) continue;
    const etappe = eintragMit(daten, z.etappe_id);
    neu('Geändert', 'Änderung „' + eintragMit(daten, z.eintrag_id).titel + '“ ' + (etappe ? 'gehört jetzt zu „' + etappe.titel + '“' : 'gehört zu keiner Etappe mehr'), { eintrag_id: z.eintrag_id });
  }
  // Nur wenn Etappen die Plätze getauscht haben. Neue und abgelegte allein ändern keine Reihenfolge.
  const reihe = (d, nur) => d.EINTRAG.filter((e) => e.art === 'etappe' && e.ablage === 'aktiv' && nur.has(e.eintrag_id)).sort((a, b) => (a.rang || 0) - (b.rang || 0)).map((e) => e.eintrag_id);
  const aktiv = (d) => new Set(d.EINTRAG.filter((e) => e.art === 'etappe' && e.ablage === 'aktiv').map((e) => e.eintrag_id));
  const beide = new Set([...aktiv(vorher)].filter((id) => aktiv(daten).has(id)));
  if (reihe(vorher, beide).join() !== reihe(daten, beide).join()) neu('Geändert', 'Reihenfolge der Etappen geändert');
  const versionen = spalte(vorher, 'VERSION', 'version_id');
  for (const v of daten.VERSION) if (!versionen.has(v.version_id) && !daten.VERLAUF.some((x) => x.art === 'Ausgegeben' && x.titel.startsWith(ausgabetitel(v, '').replace(/ ausgegeben$/, ' ')))) neu('Ausgegeben', ausgabetitel(v, ''), { text: v.art === 'komplett' ? umfangstext(daten) : null });
}

// Bei „Projektmanagement“: Verschobene Termine, Etappen und Fristen. Der Bericht macht daraus „verschoben“.
function verschobenes(vorher, daten, neu) {
  if (!istPm(daten)) return;
  const alt = (t, id) => vorher[t].find((z) => z.eintrag_id === id);
  const wann = (wort, tag, uhr) => (tag ? wort(tag) + (uhr ? ', ' + uhr : '') : 'ohne Datum');
  for (const [tabelle, feld, vorne] of [['ETAPPE', 'bis_am', 'Ende von „'], ['TERMIN', 'datum', 'Termin „'], ['AUFGABE', 'faellig_am', 'Frist von „']]) for (const z of daten[tabelle]) {
    const v = alt(tabelle, z.eintrag_id);
    if (!v || !v[feld] || ((v[feld] || null) === (z[feld] || null) && (tabelle !== 'TERMIN' || (v.uhrzeit || null) === (z.uhrzeit || null)))) continue;
    const wort = tagpaar(v[feld], z[feld]);
    neu('Geändert', vorne + (eintragMit(daten, z.eintrag_id) || {}).titel + '“ verschoben', { eintrag_id: z.eintrag_id, text: 'Von ' + wann(wort, v[feld], v.uhrzeit) + ' auf ' + wann(wort, z[feld], z.uhrzeit) + '.' });
  }
  for (const z of daten.TERMIN) { const v = alt('TERMIN', z.eintrag_id); if (v && z.ergebnisse_am && !v.ergebnisse_am) neu('Geändert', 'Termin „' + (eintragMit(daten, z.eintrag_id) || {}).titel + '“ ' + (z.ohne_ergebnis ? 'ohne Ergebnis abgeschlossen' : 'abgeschlossen, Ergebnisse festgehalten'), { eintrag_id: z.eintrag_id }); }
  const [a, b] = [vorher.PROJEKT[0], daten.PROJEKT[0]];
  if (b.archiviert_am && !a.archiviert_am) neu('Entschieden', 'Projekt abgeschlossen');
  if (!b.archiviert_am && a.archiviert_am) neu('Geändert', 'Projekt aus dem Archiv zurückgeholt');
}

export const ausgabetitel = (v, fuer) => (v.art === 'komplett' ? 'Gesamtausgabe ' : 'Änderungspaket ') + v.nummer + (fuer ? ' für ' + fuer : '') + ' ausgegeben';
export function umfangstext(daten) {
  const verworfen = new Set(daten.VARIANTE.filter((v) => v.verworfen_am).map((v) => v.anhang_id));
  const [punkte, bilder] = [daten.EINTRAG.filter((e) => e.art === 'vorgabe' && e.ablage === 'aktiv').length, daten.ANHANG.filter((a) => !verworfen.has(a.anhang_id) && String(a.medientyp).startsWith('image/') && (eintragMit(daten, a.eintrag_id) || {}).ablage === 'aktiv').length];
  return 'Mit ' + punkte + (punkte === 1 ? ' Vorgabe' : ' Vorgaben') + ' und ' + bilder + (bilder === 1 ? ' Bild.' : ' Bildern.');
}

// Der ersetzte Text eines Punkts der Vorgaben, oder null. Er steht nur im Projektverlauf und geht nie an eine KI.
export function alterText(daten, v) {
  const e = v.eintrag_id ? eintragMit(daten, v.eintrag_id) : null;
  if (e && e.art !== 'vorgabe') return null;
  const genommen = ['Entschieden', 'Ersetzt'].includes(v.art) && /^Vorschlag zu „[^]*“ genommen$/.test(v.titel);
  const text = String(v.text || '');
  if (text.startsWith('Vorher: ')) {
    if (genommen || /^Text zu „[^]*“ ersetzt$/.test(v.titel)) return text.slice(8).trim() || null;
    const m = e && /“: Inhalt geändert$/.test(v.titel) ? text.match(/^Vorher: ([^]*?)\nJetzt: /) : null;
    return m && m[1] !== 'nichts eingetragen' ? m[1].trim() || null : null;
  }
  // Bis 0.18.2 stand der alte Text hier nicht dabei. Dann gilt, was beim Prüfen ausgegeben wurde.
  const alt = genommen && e ? daten.PRUEFERGEBNIS.find((x) => x.vorgabe_id === e.eintrag_id && x.eingetragen_am === v.zeit) : null;
  return alt ? String(alt.original || '').trim() || null : null;
}

// Was ein Eintrag im Projektverlauf zeigt, Zeile für Zeile. Die Seite zeigt genau das, und die Suche durchsucht genau das.
// Steht der alte Text dabei, ersetzt er den Text. Er und der Satz aus den Unterlagen sind zugeklappt und gehen auf, wenn die Suche darin etwas findet.
export const verlaufanzeige = (daten, z) => ({
  schild: W(z.art),
  selbst: z.selbst ? (z.fundstelle ? T('aus-unterlagen') : T('selbst-eingetragen')) : '',
  titel: z.entscheidung ? z.titel : zeigeText(z.titel),
  text: z.alt ? '' : zeigeText(z.text) || '',
  alt: z.alt || '',
  wer: z.wer ? T('von-wem-ist', z.wer) : '',
  termin: z.termin ? T('termin-doppelpunkt', terminName(daten, z.termin)) : '',
  fundstelle: z.fundstelle ? T('quelle-ist', z.fundstelle) : '',
  satz: z.fundstelle && z.selbst ? satzVonEntscheidung(daten, z) : '',
  andere: z.andere && z.andere.length ? T('andere-moeglichkeiten', z.andere.join(' · ')) : '',
  grund: z.grund ? T('grund-2', z.grund) : '',
});

// Alle Zeilen, neueste zuerst. Entscheidungen aus früheren Versionen stehen in ihrer eigenen Tabelle und kommen hier dazu.
// wort: Was im Suchfeld steht. Alle Wörter müssen in dem vorkommen, was der Eintrag zeigt.
// filter: eine Art oder „teil:“ mit der Kennung eines Teilprojekts
export function verlaufszeilen(daten, filter = 'alles', wort = '') {
  const beiTeil = filter.startsWith('teil:') ? eintraegeBei(daten, filter.slice(5)) : null;
  const teilname = beiTeil ? '„' + teilprojektname(daten, filter.slice(5)) + '“' : '';
  const zeilen = daten.VERLAUF.map((v) => {
    const e = v.eintrag_id ? eintragMit(daten, v.eintrag_id) : null;
    // Den Grund einer verworfenen Änderung oder Idee trägt man dort ein, nicht zweimal.
    const eigen = e && v.art === 'Verworfen' ? zusatzMit(daten, e.eintrag_id).grund : null;
    const f = v.rueckfrage_id ? daten.RUECKFRAGE.find((x) => x.rueckfrage_id === v.rueckfrage_id) : null;
    return { id: v.verlauf_id, zeit: v.zeit, art: v.art, titel: v.titel, text: v.text, alt: alterText(daten, v), grund: v.grund || eigen || '', eintrag: e && e.ablage !== 'papierkorb' ? e : null, frage: v.art === 'Entschieden' && f && f.erledigt_am ? f.rueckfrage_id : null, entscheidung: null, selbst: !!v.selbst, wer: v.wer || '', fundstelle: v.fundstelle || '', termin: v.termin_id ? eintragMit(daten, v.termin_id) : null };
  });
  for (const z of daten.ENTSCHEIDUNG) {
    const e = eintragMit(daten, z.eintrag_id);
    const name = e ? statusName(daten, e) : '';
    if (!e || e.ablage === 'papierkorb' || (name === 'Offen' && e.ablage !== 'archiv')) continue;
    const wege = daten.LOESUNGSWEG.filter((w) => w.entscheidung_id === z.eintrag_id);
    const weg = wege.find((w) => w.gewaehlt);
    zeilen.push({ id: z.eintrag_id, zeit: z.entschieden_am || null, art: name === 'Offen' ? 'Im Archiv' : name, titel: e.titel, text: weg ? weg.text : name === 'Offen' ? 'Diese Frage hast du nie beantwortet. Sie liegt im Archiv.' : 'Ohne festgehaltene Antwort.', grund: z.grund || '', eintrag: null, frage: null, entscheidung: z.eintrag_id, andere: wege.filter((w) => w !== weg).map((w) => w.text + (w.verworfen_weil ? ' (verworfen: ' + w.verworfen_weil + ')' : '')) });
  }
  // Ein nicht bestandener Test mit Bildern. Die Bilder bleiben auch dann sichtbar, wenn er später besteht.
  for (const x of daten.TESTERGEBNIS) {
    const bilder = daten.ANHANG.filter((a) => a.ergebnis_id === x.ergebnis_id);
    const e = bilder.length ? eintragMit(daten, x.test_id) : null;
    const titel = e ? T('test-nicht-bestanden-verlauf', N(e)) : '';
    if (e && e.ablage !== 'papierkorb') zeilen.push({ id: x.ergebnis_id, zeit: x.getestet_am, art: 'Geändert', titel, text: x.notiz, grund: '', eintrag: e, frage: null, entscheidung: null, bilder });
  }
  const worte = String(wort || '').trim().toLocaleLowerCase('de').split(/\s+/).filter(Boolean);
  const texte = (z) => Object.values(verlaufanzeige(daten, z)).filter(Boolean).join('\n').toLocaleLowerCase('de');
  const passt = (z) => (!worte.length || (() => { const t = texte(z); return worte.every((w) => t.includes(w)); })()) && (beiTeil ? (z.eintrag && beiTeil.has(z.eintrag.eintrag_id)) || (!z.eintrag && /^(Aufgabe|Änderung|Stand) /.test(z.titel) && z.titel.includes(teilname)) : filter === 'alles' || z.art === filter || (filter === 'Entschieden' && z.art === 'Ersetzt'));
  return zeilen.map((z, i) => ({ z, i })).filter(({ z }) => passt(z)).sort((a, b) => (a.z.zeit === b.z.zeit ? b.i - a.i : !a.z.zeit ? 1 : !b.z.zeit ? -1 : a.z.zeit < b.z.zeit ? 1 : -1)).map(({ z }) => z);
}
