// Was der Nutzer bei „Projektmanagement“ tut: Termine, Ergebnisse, Aufgaben mit Personen und Etappen mit Zeitraum. Dazu selbst eingetragene Entscheidungen, die es in beiden Projekttypen gibt.
import { N, T } from './logik/sprache.mjs';
import { eingabe, formular, frage } from './anzeige/bau.mjs';
import { ERGEBNISWORTE } from './anzeige/termine.mjs';
import { entscheidungsdialog, istDasPerson, waehleTermin, waehleVorhandenes } from './anzeige/pmdialoge.mjs';
import { eintragMit, neuerEintrag, setzeFeld, zusatzMit } from './logik/eintraege.mjs';
import { setzeTeilprojekt, teilwahl } from './logik/abgabe.mjs';
import { etappenName, neuerTest } from './logik/plan.mjs';
import { neuePerson, merkeSchreibweise, personHeisst, personName, vielleichtPerson } from './logik/personen.mjs';
import { ergebnisseZu, loeseTermin, neuerTermin, schliesseTermin, setzeTerminzeit, tagWort, termineZu, terminName, verknuepfeTermin } from './logik/termine.mjs';
import { benenneGruppe, gruppeMit, gruppennameVergeben, loescheGruppe, neueGruppe, neuePruefung, verschiebePruefung } from './logik/pruefgruppen.mjs';
import { offenGrund, offenIn, schliesseEtappe } from './logik/pmplan.mjs';
import { aendereEntscheidung, entferneEntscheidung, entscheidungsangaben, neueEntscheidung } from './logik/verlauf.mjs';

export function pmaktionen({ zustand, dienst, tun, aendere, mitRueckweg, zeichne, zeichneMitFokus, zumTitel, hinweis }) {
  const daten = () => dienst.p.daten;
  const name = (id) => T('zeichen', N(eintragMit(daten(), id)));
  const fokus = (id) => { const f = document.getElementById(id); if (f) f.focus(); };

  const gegenGruppe = (d, x, ausser = null) => (!x.trim() ? T('gruppe-braucht-namen') : gruppennameVergeben(d, x, ausser) ? T('gruppe-doppelt', x.trim().replace(/\s+/g, ' ')) : null);

  // Wer ist gemeint? Bekannte Namen gelten sofort, bei einer Schreibweise fragt die App. Liefert eine Funktion, die die Kennung liefert und die Person bei Bedarf anlegt, oder null für Abbrechen.
  // wer: { id } aus der Liste, { neu } oder ein Name.
  async function personZu(wer) {
    const p = dienst.p;
    if (wer && wer.id) return () => wer.id;
    const wort = String((wer && wer.neu) || (typeof wer === 'string' ? wer : '')).trim();
    if (!wort) return () => null;
    const genau = personHeisst(p.daten, wort);
    if (genau) return () => genau.person_id;
    const vielleicht = vielleichtPerson(p.daten, wort);
    const wahl = vielleicht.length ? await istDasPerson(wort, vielleicht) : 'neu';
    if (!wahl || dienst.p !== p) return null;
    return wahl === 'neu' ? () => neuePerson(daten(), wort).person_id : () => { merkeSchreibweise(daten(), wahl.person_id, wort); return wahl.person_id; };
  }

  return {
    setzePmfilter: (feld, wert) => { zustand.pmfilter = { ...zustand.pmfilter, [feld]: wert }; zustand.wahl[zustand.reiter] = null; zeichneMitFokus(); },
    pmgruppeUm: (id, an) => { zustand.gruppen = { ...zustand.gruppen, [id]: an }; zeichneMitFokus(); },

    // ---------- Gruppen für Prüfungen ----------
    zeigeGruppe: (id) => { Object.assign(zustand, { reiter: 'Tests', ablage: null, bearbeitet: null, gesucht: null, gruppen: { ...zustand.gruppen, ['pgruppe-' + id]: true } }); zustand.wahl.Tests = 'gruppen'; zeichne(); fokus('gruppenknopf-pgruppe-' + id); const f = document.getElementById('gruppe-pgruppe-' + id); if (f) f.scrollIntoView({ block: 'start' }); },
    neueGruppe: async () => {
      const p = dienst.p;
      const text = await eingabe({ titel: T('neue-gruppe'), feld: T('name-der-gruppe'), knopfText: T('hinzufuegen'), zeile: true, platzhalter: T('zum-beispiel-fluchtwege'), pruefe: (x) => gegenGruppe(p.daten, x) });
      if (dienst.p !== p) return;
      if (!text) { fokus('gruppeneu'); return; }
      const { ergebnis: g, zurueck } = mitRueckweg('gruppe:neu', () => neueGruppe(p.daten, text));
      if (!g) return;
      zeichne();
      fokus('testdazu-' + g.gruppe_id);
      hinweis(() => T('gruppe-angelegt', g.name), zurueck);
    },
    gruppeUmbenennen: async (id) => {
      const p = dienst.p;
      const g = gruppeMit(p.daten, id);
      const text = await eingabe({ titel: T('gruppe-umbenennen'), feld: T('neuer-name'), knopfText: T('umbenennen'), text: g.name, zeile: true, pruefe: (x) => gegenGruppe(p.daten, x, id) });
      if (dienst.p !== p) return;
      const { ergebnis, zurueck } = text ? mitRueckweg('gruppe:' + id, () => benenneGruppe(p.daten, id, text)) : {};
      zeichne();
      fokus('gruppename-' + id);
      if (ergebnis) hinweis(() => T('gruppe-heisst-jetzt', text.trim().replace(/\s+/g, ' ')), zurueck);
    },
    gruppeLoeschen: (id) => {
      const alt = (gruppeMit(daten(), id) || {}).name;
      const { ergebnis: n, zurueck } = mitRueckweg('gruppe:' + id, () => loescheGruppe(daten(), id));
      if (n === null) return;
      zeichne();
      fokus('gruppeneu');
      hinweis(() => T(n === 0 ? 'gruppe-geloescht' : n === 1 ? 'gruppe-geloescht-1' : 'gruppe-geloescht-n', alt, n), zurueck);
    },
    // Die Prüfung bleibt offen und geht mit in die andere Gruppe.
    setzeGruppe: (id, gruppeId) => {
      const { ergebnis, zurueck } = mitRueckweg('gruppe_id:' + id, () => verschiebePruefung(daten(), id, gruppeId));
      if (!ergebnis) return;
      Object.assign(zustand, { testAuf: id, gruppen: { ...zustand.gruppen, ['pgruppe-' + (gruppeId || 'ohne')]: true } });
      zeichneMitFokus();
      const f = document.getElementById('karte-' + id);
      if (f) f.scrollIntoView({ block: 'center' });
      fokus('gruppenwahl');
      hinweis(() => T('steht-jetzt-in-gruppe', name(id), (gruppeMit(daten(), gruppeId) || { name: T('ohne-gruppe') }).name), zurueck);
    },
    neuePruefung: async (gruppeId) => {
      const p = dienst.p;
      const x = await formular({ titel: T('eigener-test'), knopfText: T('hinzufuegen'), fehlt: T('test-braucht-namen'), felder: [{ id: 'name', name: T('was-soll-geprueft-werden'), platz: T('beispiel-pruefung') }, { id: 'vorgehen', name: T('testablauf-das-machst-du'), platz: T('schritt-fuer-schritt'), hoch: true }, { id: 'erwartet', name: T('soll-das-muss-passieren'), hoch: true }] });
      if (dienst.p !== p) return;
      if (!x) { fokus('testdazu-' + (gruppeId || 'ohne')); return; }
      const { ergebnis: e, zurueck } = mitRueckweg('eintrag:neu', () => neuePruefung(p.daten, gruppeId, x.name.trim(), { vorgehen: x.vorgehen.trim() || null, erwartet: x.erwartet.trim() || null }));
      if (!e) return;
      Object.assign(zustand, { testAuf: e.eintrag_id, gruppen: { ...zustand.gruppen, ['pgruppe-' + (gruppeId || 'ohne')]: true } });
      zeichne();
      fokus('testauf-' + e.eintrag_id);
      hinweis(() => T('eintrag-angelegt', N(e)), zurueck);
    },

    // ---------- Termine ----------
    neuerTermin: (titel, datum, uhrzeit) => {
      const { ergebnis: e, zurueck } = mitRueckweg('eintrag:neu', () => neuerTermin(daten(), titel, { datum, uhrzeit }));
      if (!e) return;
      Object.assign(zustand, { gesucht: e.eintrag_id, pmDanach: null });
      zustand.filter.Termine = 'alle';
      zustand.pmfilter = { ...zustand.pmfilter, etappe: '' };
      zeichne();
      fokus('neuereintrag');
      hinweis(() => T('termin-eingetragen', N(e), tagWort(datum)), zurueck);
    },
    setzeTermin: (id, feld, wert) => { if (setzeTerminzeit(daten(), id, feld, wert)) { aendere(feld + ':' + id); zeichneMitFokus(); } },
    setzePmEtappe: (id, etappeId) => { if (setzeFeld(daten(), id, 'etappe_id', etappeId)) { aendere('etappe_id:' + id); zeichneMitFokus(); } },
    terminDazu: async (id) => {
      const p = dienst.p;
      const t = await waehleTermin(p.daten, new Set(termineZu(p.daten, id).map((e) => e.eintrag_id)));
      if (dienst.p !== p) return;
      if (!t) { fokus('termindazu'); return; }
      const { zurueck } = mitRueckweg('termin:' + id, () => verknuepfeTermin(p.daten, t, id));
      zeichneMitFokus('termindazu');
      hinweis(() => T('mit-termin-verknuepft', terminName(p.daten, eintragMit(p.daten, t))), zurueck);
    },
    terminLoesen: (terminId, id) => {
      const { zurueck } = mitRueckweg('termin:' + id, () => loeseTermin(daten(), terminId, id));
      zeichneMitFokus('termindazu');
      hinweis(() => T('verknuepfung-geloest-beide'), zurueck);
    },

    // ---------- Was kam heraus? ----------
    zuErgebnissen: (id, art = 'aufgabe') => {
      Object.assign(zustand, { reiter: 'Termine', ablage: null, fragenOffen: false, gesucht: null, ergebnisart: art, pmDanach: null, stufe: { ...zustand.stufe, Termine: 'ergebnisse' } });
      zustand.wahl.Termine = id;
      zeichne();
      zumTitel();
    },
    setzeErgebnisart: (art) => { zustand.ergebnisart = art; zeichneMitFokus('ergebnisart-' + art); },
    neuesErgebnis: async (terminId, art, x, leere) => {
      const p = dienst.p;
      const wer = art === 'aufgabe' ? await personZu(x.wer) : () => null;
      if (!wer || dienst.p !== p) return;
      const { ergebnis: neu, zurueck } = mitRueckweg('ergebnis:' + terminId, () => {
        const d = daten();
        if (art === 'entscheidung') return neueEntscheidung(d, { titel: x.titel, wer: x.wer, grund: x.grund, am: zusatzMit(d, terminId).datum, termin_id: terminId });
        const e = art === 'test' ? neuerTest(d, x.zu || x.etappe || terminId, x.titel) : neuerEintrag(d, art, x.titel, { zusatz: art === 'aufgabe' ? { person_id: wer(), faellig_am: x.bis, etappe_id: x.etappe } : art === 'aenderung' ? { klasse: 'wunsch', betrifft: [], etappe_id: x.etappe, betrifft_etappe_id: x.etappe } : { von_ki: false } });
        if (e && art === 'test') Object.assign(zusatzMit(d, e.eintrag_id), { etappe_id: x.etappe || null });
        if (e) verknuepfeTermin(d, terminId, e.eintrag_id);
        return e;
      });
      if (!neu) return;
      leere();
      zeichneMitFokus('ergebnis-titel');
      hinweis(() => T('ergebnis-steht-da', ERGEBNISWORTE[art], neu.titel), zurueck);
    },
    vorhandenesVerknuepfen: async (terminId) => {
      const p = dienst.p;
      const id = await waehleVorhandenes(p.daten, new Set(ergebnisseZu(p.daten, terminId).map((x) => x.id)));
      if (dienst.p !== p) return;
      if (!id) { fokus('vorhandenes'); return; }
      const v = p.daten.VERLAUF.find((x) => x.verlauf_id === id);
      const { zurueck } = mitRueckweg('ergebnis:' + terminId, () => (v ? aendereEntscheidung(p.daten, id, { termin_id: terminId }) : verknuepfeTermin(p.daten, terminId, id)));
      zeichneMitFokus('vorhandenes');
      hinweis(() => T('mit-termin-verknuepft', terminName(p.daten, eintragMit(p.daten, terminId))), zurueck);
    },
    // Nur die Verknüpfung geht weg. Der Eintrag selbst bleibt in seinem Reiter.
    ergebnisLoesen: (terminId, id) => {
      const d = daten();
      const v = d.VERLAUF.find((x) => x.verlauf_id === id);
      const { zurueck } = mitRueckweg('ergebnis:' + terminId, () => (v ? aendereEntscheidung(d, id, { termin_id: null }) : loeseTermin(d, terminId, id)));
      zeichneMitFokus('ergebnis-titel');
      hinweis(() => T('verknuepfung-geloest-eintrag', v ? v.titel : N(eintragMit(d, id))), zurueck);
    },
    terminFertig: (id, ohne) => {
      if (!ohne && !ergebnisseZu(daten(), id).length) { hinweis(() => T('noch-nichts-festgehalten')); fokus('nichtsheraus'); return; }
      const { zurueck } = mitRueckweg('ergebnis:' + id, () => schliesseTermin(daten(), id, ohne));
      Object.assign(zustand, { pmDanach: id, stufe: { ...zustand.stufe, Termine: null } });
      zustand.wahl.Termine = null;
      zeichne();
      zumTitel();
      hinweis(() => (ohne ? T('termin-ohne-ergebnis') : T('ergebnisse-sind-festgehalten')), () => { zustand.pmDanach = null; zurueck(); });
    },

    // ---------- Aufgaben ----------
    neuePmAufgabe: async ({ titel, wer, bis }, leere) => {
      const p = dienst.p;
      const person = await personZu(wer);
      if (!person || dienst.p !== p) return;
      const teil = wer && wer.teil ? teilwahl(daten(), zustand.projekte).find((t) => 'teil:' + t.id === wer.teil) : null;
      const { ergebnis: e, zurueck } = mitRueckweg('eintrag:neu', () => { const neu = neuerEintrag(daten(), 'aufgabe', titel, { zusatz: { person_id: person(), faellig_am: bis } }); if (neu && teil) setzeTeilprojekt(daten(), neu.eintrag_id, teil); return neu; });
      if (!e) return;
      leere();
      const { person_id } = zusatzMit(daten(), e.eintrag_id);
      Object.assign(zustand, { gesucht: e.eintrag_id, bleibt: e.eintrag_id, pmfilter: { wer: '', etappe: '' } });
      zeichne();
      fokus('neuereintrag');
      hinweis(() => (teil ? T('macht-jetzt-teilprojekt', N(e), teil.name) : person_id ? T('aufgabe-fuer', N(e), personName(daten(), person_id)) : T('eintrag-angelegt', N(e))), zurueck);
    },
    setzeWer: async (id, wert) => {
      if (wert.startsWith('teil:')) { tun.setzeMacher(id, wert, 'werwahl'); return; }
      const p = dienst.p;
      let person = () => wert || null;
      if (wert === 'neu') {
        const text = await eingabe({ titel: T('wer-macht-es'), feld: T('vor-und-nachname'), knopfText: T('hinzufuegen'), zeile: true, pruefe: (x) => (x.trim() ? null : T('schreib-zuerst-namen')) });
        person = text === null || dienst.p !== p ? null : await personZu(text);
        if (dienst.p !== p) return;
        if (!person) { zeichneMitFokus('werwahl'); return; }
      }
      if (!eintragMit(p.daten, id)) return;
      const { zurueck } = mitRueckweg('person_id:' + id, () => { setzeTeilprojekt(daten(), id, null); return setzeFeld(daten(), id, 'person_id', person()); });
      zeichneMitFokus('werwahl');
      const da = personName(daten(), zusatzMit(daten(), id).person_id);
      hinweis(() => (da ? T('aufgabe-fuer', N(eintragMit(daten(), id)), da) : T('aufgabe-ohne-namen', N(eintragMit(daten(), id)))), zurueck);
    },

    // ---------- Plan ----------
    setzeZeitraum: (id, feld, wert) => {
      const war = zusatzMit(daten(), id)[feld] || null;
      if (war === (wert || null)) return;
      mitRueckweg('zeitraum:' + feld + id, () => setzeFeld(daten(), id, feld, wert || null));
      zeichneMitFokus();
    },
    neuZurEtappe: async (art, etappeId) => {
      const p = dienst.p;
      const x = await formular({ titel: art === 'termin' ? T('neuer-termin') : T('neue-aufgabe'), knopfText: T('hinzufuegen'), fehlt: T('schreib-zuerst-etwas'), nachsatz: T('gehoert-dann-zu', etappenName(p.daten, eintragMit(p.daten, etappeId))), felder: [{ id: 'name', name: art === 'termin' ? T('worum-geht-es-2') : T('was-ist-zu-tun') }] });
      if (dienst.p !== p) return;
      if (!x) { fokus('plus' + art); return; }
      const { ergebnis: e, zurueck } = mitRueckweg('eintrag:neu', () => (art === 'termin' ? neuerTermin(p.daten, x.name, { etappe_id: etappeId }) : neuerEintrag(p.daten, 'aufgabe', x.name, { zusatz: { etappe_id: etappeId } })));
      const stelle = tun.merkeStelle();
      tun.oeffneNeu(e, { feld: art === 'termin' ? 'termindatum' : 'werwahl' });
      hinweis(() => T('eintrag-angelegt', N(e)), () => { stelle(); zurueck(); });
    },
    // Abschließen geht immer und in jeder Reihenfolge. Was offen ist, nennt die App vorher mit Namen, und es bleibt offen.
    pmEtappeZu: async (id, an) => {
      const p = dienst.p;
      const offen = an ? offenIn(p.daten, id) : [];
      if (offen.length && !await frage({ titel: offen.length === 1 ? T('noch-1-offen-darin') : T('noch-n-offen-darin', offen.length), text: T('offenes-bleibt-offen'), punkte: offen.map((e) => ({ stelle: N(e), text: offenGrund(p.daten, e) })), knoepfe: [{ text: T('trotzdem-abschliessen'), wert: true, klasse: 'blau' }, { text: T('abbrechen'), wert: null }] })) { fokus('etappezu'); return; }
      if (dienst.p !== p || !eintragMit(p.daten, id)) return;
      const { zurueck } = mitRueckweg('etappe:' + id, () => schliesseEtappe(p.daten, id, an));
      zeichneMitFokus('gruppenknopf-' + id);
      hinweis(() => (an ? T('etappe-ist-zu', name(id)) : T('etappe-ist-auf', name(id))), zurueck);
    },

    // ---------- Selbst eingetragene Entscheidungen, in beiden Projekttypen ----------
    entscheidungFesthalten: async () => {
      const p = dienst.p;
      const x = await entscheidungsdialog();
      if (dienst.p !== p) return;
      if (!x) { fokus('entscheidungneu'); return; }
      const { ergebnis: v, zurueck } = mitRueckweg('verlauf:neu', () => neueEntscheidung(p.daten, x));
      if (zustand.verlaufsfilter !== 'Entschieden') zustand.verlaufsfilter = 'alles';
      zustand.verlaufssuche = '';
      zeichne();
      const z = document.getElementById('verlauf-' + v.verlauf_id);
      if (z) { z.tabIndex = -1; z.focus({ preventScroll: true }); z.scrollIntoView({ block: 'center' }); }
      hinweis(() => T('entscheidung-steht-im'), zurueck);
    },
    entscheidungAendern: async (id) => {
      const p = dienst.p;
      const x = await entscheidungsdialog(entscheidungsangaben(p.daten, id), false);
      if (!x || dienst.p !== p) return;
      const { ergebnis, zurueck } = mitRueckweg('verlauf:' + id, () => aendereEntscheidung(p.daten, id, x));
      zeichneMitFokus('entscheidungaendern-' + id);
      if (ergebnis) hinweis(() => T('entscheidung-geaendert'), zurueck);
    },
    entscheidungLoeschen: async (id) => {
      const p = dienst.p;
      const { titel } = entscheidungsangaben(p.daten, id);
      if (!await frage({ titel: T('entscheidung-loeschen-frage'), text: T('zeichen', titel), knoepfe: [{ text: T('loeschen'), wert: true, klasse: 'rot' }, { text: T('abbrechen'), wert: null }] }) || dienst.p !== p) return;
      const { zurueck } = mitRueckweg('verlauf:' + id, () => entferneEntscheidung(p.daten, id));
      zeichneMitFokus('entscheidungneu');
      hinweis(() => T('entscheidung-geloescht'), zurueck);
    },
  };
}
