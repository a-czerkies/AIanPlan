// Prüft die Daten eines Projekts gegen das Datenmodell. Meldet nur, ändert nie etwas.
import { T, jeSprache } from './sprache.mjs';
import { istErlaubteAdresse, istVerdeckteAdresse } from './adresse.mjs';
import { DATENTABELLEN, ZUSATZ } from './datenmodell.mjs';
import { istSkizze } from './skizze.mjs';
import { abdruckLesbar, abgabeLesbar, abgleichFehler, auswahlLesbar, berichtUnbeschaedigt, istDing, istZeit, linksLesbar, standLesbar, vorschlagLesbar } from './lesbar.mjs';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TAG = /^\d{4}-\d\d-\d\d$/;
const istLeer = (x) => x === undefined || x === null || x === '';

const PASST = {
  uuid: (x) => typeof x === 'string' && UUID.test(x),
  zahl: (x) => typeof x === 'number' && Number.isFinite(x),
  janein: (x) => typeof x === 'boolean',
  zeit: istZeit,
  tag: (x) => typeof x === 'string' && TAG.test(x) && !Number.isNaN(Date.parse(x)),
  liste: (x) => Array.isArray(x) && new Set(x).size === x.length,
  frei: () => true,
  text: (x) => typeof x === 'string',
};
const ART_NAME = jeSprache(() => ({ uuid: T('keine-gueltige-kennung'), zahl: T('keine-zahl'), janein: T('weder-ja-noch-nein'), zeit: T('keine-gueltige-zeitangabe'), tag: T('kein-gueltiges-datum'), text: T('kein-text'), liste: T('keine-liste-ohne-doppeltes') }));

// Verweise, die auf einen Eintrag einer bestimmten Art zeigen müssen.
const NUR_ART = { 'VARIANTE.ansicht_id': 'ansicht' };

function schluesselVon(tabelle) {
  return tabelle.felder.filter((f) => f.s.includes('PK')).map((f) => f.a);
}

// anhaenge: Map von anhang_id auf Inhalt, oder null, wenn die Inhalte nicht geprüft werden sollen.
export function pruefeDaten(daten, anhaenge = null) {
  const fehler = [];
  const zeilen = (name) => daten[name] || [];
  const stelle = (name, i) => {
    const z = zeilen(name)[i];
    const titel = z.titel || z.name || (zeilen('EINTRAG').find((e) => e.eintrag_id === z.eintrag_id) || {}).titel;
    return T('zeile', name, i + 1, titel ? T('zeichen-5', titel) : '');
  };
  // Der Schlüssel bleibt gleich, auch wenn sich Zeilen verschieben oder Titel ändern.
  const kennung = new Map(DATENTABELLEN.map((t) => [t.name, schluesselVon(t)]));
  const melde = (name, i, text) => fehler.push({ stelle: stelle(name, i), text, schluessel: JSON.stringify([name, ...kennung.get(name).map((a) => zeilen(name)[i][a] ?? ''), text]) });
  const kennungen = new Map(DATENTABELLEN.map((t) => {
    const pk = schluesselVon(t);
    return [t.name, new Set(pk.length === 1 ? zeilen(t.name).map((z) => z[pk[0]]) : [])];
  }));
  const eintrag = new Map(zeilen('EINTRAG').map((e) => [e.eintrag_id, e]));
  const projekt = (zeilen('PROJEKT')[0] || {}).projekt_id;
  const pm = (zeilen('PROJEKT')[0] || {}).projekttyp === 'projektmanagement';

  for (const t of DATENTABELLEN) {
    const pk = schluesselVon(t);
    const gesehen = new Set();
    zeilen(t.name).forEach((z, i) => {
      for (const f of t.felder) {
        const x = z[f.a];
        if (istLeer(x) || (typeof x === 'string' && f.pflicht && !x.trim())) {
          if (f.pflicht) melde(t.name, i, T('das-pflichtfeld-ist-leer', f.a));
          continue;
        }
        const typ = f.typ || 'text';
        if (!PASST[typ](x)) { melde(t.name, i, T('ist-3', f.a, ART_NAME[typ])); continue; }
        const fremd = f.werte ? [x].flat().filter((w) => !f.werte.includes(w)) : [];
        if (fremd.length) melde(t.name, i, T('hat-den-unbekannten-wert', f.a, fremd.join(', ')));
        if (f.ref && !kennungen.get(f.ref).has(x)) melde(t.name, i, T('verweist-auf-eine-zeile-in', f.a, f.ref, x));
        else if (f.a === 'projekt_id' && x !== projekt) melde(t.name, i, T('gehoert-zu-einem-anderen'));
        const art = NUR_ART[t.name + '.' + f.a];
        if (art && eintrag.has(x) && eintrag.get(x).art !== art) melde(t.name, i, T('verweist-auf-einen-eintrag', f.a));
      }
      const k = JSON.stringify(pk.map((a) => z[a]));
      if (gesehen.has(k)) melde(t.name, i, T('diese-kennung-gibt-es'));
      gesehen.add(k);
    });
  }

  const einmalig = (name, felder, text, nur = () => true) => {
    const gesehen = new Set();
    zeilen(name).forEach((z, i) => {
      if (!nur(z)) return;
      const k = JSON.stringify(felder.map((a) => z[a]));
      if (gesehen.has(k)) melde(name, i, text(z));
      gesehen.add(k);
    });
  };
  einmalig('VORGABE', ['nummer'], (z) => T('die-vorgabennummer-gibt-es', z.nummer), (z) => !istLeer(z.nummer));
  einmalig('PRUEFUNG', ['export_nr'], (z) => T('die-exportnummer-gibt-es', z.export_nr), (z) => !istLeer(z.export_nr));
  einmalig('VERSION', ['nummer'], (z) => T('die-versionsnummer-gibt-es', z.nummer), (z) => !istLeer(z.nummer));
  einmalig('STATUS', ['art', 'name'], (z) => T('den-status-gibt-es-fuer', z.name));
  einmalig('LOESUNGSWEG', ['entscheidung_id'], () => T('zu-dieser-entscheidung'), (z) => z.empfohlen === true);
  einmalig('LOESUNGSWEG', ['entscheidung_id'], () => T('zu-dieser-entscheidung-2'), (z) => z.gewaehlt === true);
  einmalig('BEZIEHUNG', ['von_id'], () => T('diese-aenderung-hat'), (z) => z.typ === 'Aufgabe zu');
  einmalig('BEZIEHUNG', ['nach_id'], () => T('diese-aufgabe-hat-mehrere'), (z) => z.typ === 'Aufgabe zu');
  einmalig('VARIANTE', ['ansicht_id'], () => T('zu-dieser-ansicht-sind'), (z) => z.gewaehlt === true);

  einmalig('RUNDE', ['art', 'etappe_id', 'nummer'], (z) => T('diese-runde-gibt-es', z.nummer), (z) => !istLeer(z.nummer) && !(z.art === 'etappe' && istLeer(z.etappe_id)));
  const objekte = (x) => Array.isArray(x) && x.every(istDing);
  // Beim Plan für „Projektmanagement“ stehen dort die Nummer und die Kennungen aus dem Prompt.
  const abdruckGut = (x) => istDing(x) && (typeof x.export === 'string' ? Object.keys(x).length === 2 && istDing(x.kennungen) && Object.values(x.kennungen).every((k) => istDing(k) && typeof k.id === 'string') : Object.values(x).every((art) => istDing(art) && Object.values(art).every(istDing)));
  zeilen('RUNDE').forEach((r, i) => {
    if (!istLeer(r.ausgegeben) && !objekte(r.ausgegeben)) melde('RUNDE', i, T('runde-keine-liste', 'ausgegeben'));
    if (!istLeer(r.meldungen) && !(objekte(r.meldungen) && r.meldungen.every((m) => (['tests', 'ungetestet'].includes(m.art) ? objekte(m.liste) : istLeer(m.wege) || Array.isArray(m.wege))))) melde('RUNDE', i, T('runde-keine-liste', 'meldungen'));
    if (!istLeer(r.nicht_dabei) && !(objekte(r.nicht_dabei) && r.nicht_dabei.every((x) => typeof x.titel === 'string' && [x.bilder, x.dateien].every((n) => istLeer(n) || (Number.isInteger(n) && n >= 0))))) melde('RUNDE', i, T('runde-keine-liste', 'nicht_dabei'));
    if (!istLeer(r.abdruck) && !abdruckGut(r.abdruck)) melde('RUNDE', i, T('runde-abdruck-falsch'));
  });
  zeilen('VARIANTE').forEach((v, i) => { if (v.gewaehlt === true && !istLeer(v.verworfen_am)) melde('VARIANTE', i, T('bild-gewaehlt-und-verworfen')); });

  zeilen('PROJEKT').forEach((q, i) => {
    if (q.projektart === 'teil' && istLeer(q.hauptprojekt_id)) melde('PROJEKT', i, T('bei-einem-teilprojekt'));
    if (q.projektart !== 'teil' && !istLeer(q.hauptprojekt_id)) melde('PROJEKT', i, T('nur-ein-teilprojekt-darf'));
    if (!istLeer(q.hauptprojekt_id) && q.hauptprojekt_id === q.projekt_id) melde('PROJEKT', i, T('das-projekt-gehoert-zu'));
  });
  einmalig('PERSON', ['bin_ich'], () => T('mehrere-sind-ich'), (z) => z.bin_ich === true);
  einmalig('ABGLEICH', ['nummer'], (z) => T('die-exportnummer-gibt-es', z.nummer), (z) => !istLeer(z.nummer));
  zeilen('TERMIN').forEach((z, i) => { if (!istLeer(z.uhrzeit) && !/^([01]\d|2[0-3]):[0-5]\d$/.test(z.uhrzeit)) melde('TERMIN', i, T('uhrzeit-falsch', z.uhrzeit)); });
  zeilen('PERSON').forEach((z, i) => { if (!istLeer(z.schreibweisen) && !z.schreibweisen.every?.((x) => typeof x === 'string')) melde('PERSON', i, T('schreibweisen-falsch')); });
  zeilen('ABGLEICH').forEach((z, i) => { for (const f of abgleichFehler(z)) melde('ABGLEICH', i, T('runde-keine-liste', f)); });
  zeilen('VORSCHLAG').forEach((z, i) => { if (!vorschlagLesbar(z)) melde('VORSCHLAG', i, T('runde-keine-liste', 'inhalt')); });
  zeilen('BERICHT').forEach((z, i) => { if (!berichtUnbeschaedigt(z)) melde('BERICHT', i, T('runde-keine-liste', 'stand')); });
  zeilen('PRUEFERGEBNIS').forEach((z, i) => { if (!istLeer(z.auswahl) && !auswahlLesbar(z.auswahl)) melde('PRUEFERGEBNIS', i, T('runde-keine-liste', 'auswahl')); });
  const gruppen = new Set();
  zeilen('PRUEFGRUPPE').forEach((z, i) => { const name = String(z.name || '').trim().replace(/\s+/g, ' ').toLocaleLowerCase('de'); if (name && gruppen.has(name)) melde('PRUEFGRUPPE', i, T('gruppe-doppelt', z.name)); gruppen.add(name); });
  einmalig('TEILSTAND', ['teilprojekt_id'], (z) => T('teilstand-doppelt', z.name));
  zeilen('PROJEKT').forEach((z, i) => { if (!istLeer(z.hauptprojekt_abdruck) && !abdruckLesbar(z.hauptprojekt_abdruck)) melde('PROJEKT', i, T('runde-keine-liste', 'hauptprojekt_abdruck')); });
  zeilen('TEILSTAND').forEach((z, i) => { if (!standLesbar(z)) melde('TEILSTAND', i, T('stand-nicht-lesbar')); });
  einmalig('ABGABE', ['eintrag_id', 'teilprojekt_id'], () => T('abgabe-doppelt'));
  einmalig('GEHOLT', ['quelle_id', 'hauptprojekt_id'], () => T('geholt-doppelt'));
  einmalig('GEHOLT', ['eintrag_id'], () => T('geholt-doppelt'), (z) => !istLeer(z.eintrag_id));
  for (const name of ['ABGABE', 'GEHOLT']) zeilen(name).forEach((z, i) => { if (!abgabeLesbar(z.art, z.inhalt)) melde(name, i, T('runde-keine-liste', 'inhalt')); if (typeof z.fassung === 'number' && (!Number.isInteger(z.fassung) || z.fassung < 1)) melde(name, i, T('fassung-falsch')); });
  zeilen('GEHOLT').forEach((z, i) => { const e = eintrag.get(z.eintrag_id); if (e && e.art !== z.art) melde('GEHOLT', i, T('gehoert-zu-einem-eintrag', e.art, z.art)); });
  for (const name of ['AUFGABE', 'AENDERUNG']) zeilen(name).forEach((z, i) => { if (!linksLesbar(z.teil_links)) melde(name, i, T('runde-keine-liste', 'teil_links')); });
  const status = new Map(zeilen('STATUS').map((s) => [s.status_id, s]));
  zeilen('EINTRAG').forEach((e, i) => {
    if (['vorgabe', 'termin', 'bericht'].includes(e.art) && !istLeer(e.status_id)) melde('EINTRAG', i, e.art === 'vorgabe' ? T('eine-vorgabe-darf-keinen') : T('darf-keinen-status-haben'));
    else if (status.has(e.status_id) && status.get(e.status_id).art !== e.art) melde('EINTRAG', i, T('der-status-passt-nicht-zur', e.art));
    if (e.ablage !== 'aktiv' && istLeer(e.abgelegt_am)) melde('EINTRAG', i, T('abgelegt-aber-ohne-datum'));
    const zusatz = Object.hasOwn(ZUSATZ, e.art) ? ZUSATZ[e.art] : '';
    if (zusatz && !kennungen.get(zusatz).has(e.eintrag_id)) melde('EINTRAG', i, T('die-zugehoerige-zeile-in', zusatz));
  });
  for (const [art, name] of Object.entries(ZUSATZ)) {
    zeilen(name).forEach((z, i) => {
      const e = eintrag.get(z.eintrag_id);
      if (e && e.art !== art) melde(name, i, T('gehoert-zu-einem-eintrag', e.art, art));
    });
  }
  zeilen('VORGABE').forEach((z, i) => {
    if (typeof z.nummer === 'number' && (!Number.isInteger(z.nummer) || z.nummer < 1)) melde('VORGABE', i, T('die-nummer-ist-keine-ganze'));
  });
  zeilen('BAUSTEIN').forEach((z, i) => {
    if (z.typ === 'text' && !istLeer(z.inhalt) && typeof z.inhalt !== 'string') melde('BAUSTEIN', i, T('der-inhalt-ist-kein-text'));
    if (z.typ === 'liste' && !istLeer(z.inhalt) && !(Array.isArray(z.inhalt) && z.inhalt.every((x) => typeof x === 'string'))) melde('BAUSTEIN', i, T('der-inhalt-ist-keine-liste'));
    if (z.typ === 'skizze' && !istLeer(z.inhalt) && !istSkizze(z.inhalt)) melde('BAUSTEIN', i, T('teile-der-skizze-sind'));
  });
  const baustein = new Map(zeilen('BAUSTEIN').map((b) => [b.baustein_id, b]));
  zeilen('ANHANG').forEach((a, i) => {
    const b = baustein.get(a.baustein_id);
    if (b && b.eintrag_id !== a.eintrag_id) melde('ANHANG', i, T('das-bild-die-skizze-die'));
    if (a.typ === 'link' && istLeer(a.adresse)) melde('ANHANG', i, T('der-link-hat-keine-adresse'));
    else if (a.typ === 'link' && !istErlaubteAdresse(a.adresse) && !istVerdeckteAdresse(a.adresse)) melde('ANHANG', i, T('die-adresse-ist-nicht'));
    if (a.ist_bild === true && (!b || b.typ !== 'bild')) melde('ANHANG', i, T('das-bild-gehoert-zu-keiner'));
    if (!istLeer(a.ergebnis_id) && zeilen('TESTERGEBNIS').some((x) => x.ergebnis_id === a.ergebnis_id && x.test_id !== a.eintrag_id)) melde('ANHANG', i, T('bild-gehoert-zu-anderem-test'));
    if (a.typ === 'datei' && anhaenge) {
      const inhalt = anhaenge.get(a.anhang_id);
      if (!inhalt) melde('ANHANG', i, T('der-inhalt-der-datei-fehlt'));
      else if (typeof a.groesse_bytes === 'number' && inhalt.length !== a.groesse_bytes) melde('ANHANG', i, T('die-groesse-stimmt-nicht'));
    }
  });
  zeilen('TEST').forEach((z, i) => {
    if (!pm && istLeer(z.etappe_id) && istLeer(z.traeger_id)) melde('TEST', i, T('der-test-gehoert-weder-zu'));
    const t = eintrag.get(z.traeger_id);
    if (t && !['aenderung', 'aufgabe'].includes(t.art)) melde('TEST', i, T('der-test-haengt-an-einem'));
  });
  zeilen('TESTERGEBNIS').forEach((z, i) => {
    if (istLeer(z.ergebnis) && istLeer(z.notiz)) melde('TESTERGEBNIS', i, T('ohne-ergebnis-muss-eine'));
    const folge = eintrag.get(z.folge_id);
    if (folge && (z.ergebnis !== 'nicht' || !['aenderung', 'aufgabe'].includes(folge.art))) melde('TESTERGEBNIS', i, T('folge-passt-nicht'));
  });
  zeilen('BEZIEHUNG').forEach((z, i) => {
    if (!istLeer(z.von_id) && z.von_id === z.nach_id) melde('BEZIEHUNG', i, T('der-eintrag-ist-mit-sich'));
    if (z.typ === 'Termin zu' && eintrag.has(z.von_id) && eintrag.get(z.von_id).art !== 'termin') melde('BEZIEHUNG', i, T('termin-zu-falsch'));
    if (z.typ !== 'Aufgabe zu') return;
    const [von, nach] = [eintrag.get(z.von_id), eintrag.get(z.nach_id)];
    if (!von || !nach) return;
    if (von.art !== 'aenderung' || nach.art !== 'aufgabe') { melde('BEZIEHUNG', i, T('aufgabe-zu-muss-von-einer')); return; }
    const name = T('und-5', von.titel, nach.titel);
    const [a, b] = [zeilen('AENDERUNG').find((x) => x.eintrag_id === z.von_id) || {}, zeilen('AUFGABE').find((x) => x.eintrag_id === z.nach_id) || {}];
    if ((a.prioritaet || null) !== (b.prioritaet || null)) melde('BEZIEHUNG', i, T('die-aenderung-und-ihre', name));
    if ((a.faellig_am || null) !== (b.faellig_am || null)) melde('BEZIEHUNG', i, T('die-aenderung-und-ihre-2', name));
  });
  return fehler;
}
