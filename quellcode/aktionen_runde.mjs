// Was der Nutzer im Kreislauf beim Bauen tut: Bericht einspielen, Meldungen entscheiden, testen, Gesammeltes entscheiden, Änderungen eintragen.
import { trageErgebnisEin } from './logik/testschritt.mjs';
import { N, T } from './logik/sprache.mjs';
import { antwortLage } from './anzeige/antwort.mjs';
import { berichtLage, fassungsschluessel } from './anzeige/runde.mjs';
import { wasSatz } from './anzeige/aenderungen.mjs';
import { eintragMit, setzeFeld } from './logik/eintraege.mjs';
import { deuteFormulierung, formulierungFehlt, laesstSichFormulieren, uebernimmFormulierung } from './logik/formulieren.mjs';
import { ohneEigenenPrompt } from './logik/mitgabe.mjs';
import { deuteAntwort, ohneWarnung } from './logik/pruefung.mjs';
import { ergebnisVon, etappeDerAenderung, laufendeEtappe, testGesperrt } from './logik/plan.mjs';
import { istErgebnis, offenesIst } from './logik/verknuepfung.mjs';
import { bautKi, zeitstempel } from './logik/projekt.mjs';
import { alsBildliste, testbilder } from './logik/testbilder.mjs';
import { codedateiname, liesCode } from './logik/codedatei.mjs';
import { ladeHerunter } from './speichern/ordner.mjs';
import { gesammelte, zeigtAnwendungsort } from './logik/rueckgabe.mjs';
import { aendereMeldung, durchgangImKreis, entscheideMeldung, entscheideSammelmeldung, etappeZurMeldung, faelligeImKreis, spieleGruppeEin, fehlerOhneEtappe, geheSelbstDurch, meldungsstand, sammelstand, istRundumFertig, neueAenderung, ordneSelbstZu, schleifenort, schleifenstand, ordneEtappen, spieleBerichtEin, spieleSammelpruefungEin, wartendeSammelrunde, zieheSammelrundeZurueck } from './logik/schleife.mjs';
import { suchwort } from './anzeige/liste.mjs';
import { meldungenIn } from './logik/lesbar.mjs';

export function rundenaktionen({ zustand, dienst, tun, aendere, mitRueckweg, zeichne, zeichneMitFokus, zumTitel, hinweis, waehleBildDateien, pruefeBilder }) {
  const daten = () => dienst.p.daten;
  const fokus = (id) => { const f = document.getElementById(id); if (f) f.focus(); };
  const zeige = (reiter, stufe) => {
    zustand.reiter = '';
    zustand.stufe = { ...zustand.stufe, [reiter]: stufe };
    tun.zeigeReiter(reiter);
    zumTitel();
  };

  // ---------- Einen Eintrag zurück ----------
  // Gilt nur, solange seitdem nichts anderes geändert wurde. Sonst ginge das andere mit verloren.
  const stapel = [];
  const marke = () => dienst.p.id + '|' + daten().PROJEKT[0].geaendert_am;
  const kannZurueck = () => { const x = stapel.at(-1); return !!x && x.marke === marke(); };
  // tu entscheidet etwas. Danach steht der Nutzer beim nächsten Eintrag, und „Vorheriger Eintrag“ nimmt es zurück.
  function schritt(schluessel, tu, was = null) {
    if (!kannZurueck()) stapel.length = 0;
    const war = { was, reiter: zustand.reiter, stufe: { ...zustand.stufe } };
    const { ergebnis, zurueck } = mitRueckweg(schluessel, tu);
    if (!ergebnis) return null;
    stapel.push({ zurueck, marke: marke(), war });
    return ergebnis;
  }
  function vorherigerEintrag() {
    if (!kannZurueck()) return;
    const x = stapel.pop();
    const { was } = x.war;
    // Die vorige Wahl bleibt sichtbar und der Text im Feld, auch wenn die Entscheidung zurückgenommen ist.
    if (was && was.text) zustand.meldungstext = { ...zustand.meldungstext, [was.kennung]: was.text };
    Object.assign(zustand, { reiter: x.war.reiter, stufe: x.war.stufe, istOffen: null, wunschKommt: false, zurueckgenommen: was ? { kennung: was.kennung, wahl: was.wahl, antwort: was.text } : null, meldungAuf: was && was.eigener ? was.kennung : null });
    x.zurueck();
    if (stapel.length) stapel.at(-1).marke = marke();
    zeichne();
    zumTitel();
  }

  // ---------- Dorthin, wo es weitergeht ----------
  // Aus dem Stand der Projektdaten, nie aus dem Browser. So geht es auch nach dem Schließen an derselben Stelle weiter.
  // weiter: Der Nutzer hat den Testdurchgang beendet.
  function zurSchleife(weiter = false) {
    const s = schleifenstand(daten());
    if (!s) return istRundumFertig(daten()) ? zeige('Plan', 'schleife') : tun.zeigeReiter('Plan');
    if (!['testen', 'rueckgabe', 'abnehmen'].includes(s.schritt) || weiter) zustand.testlauf = null;
    const ort = schleifenort(s, zustand.auswahl);
    // Der Schritt unter „Änderungen“ ist damit vorbei. Bliebe er gemerkt, fehlte dort „Als Nächstes“.
    if (ort !== 'Änderungen') zustand.stufe = { ...zustand.stufe, 'Änderungen': null };
    if (ort === 'etappe') { tun.zeigeReiter('Plan'); return tun.oeffneEtappe(s.etappe.eintrag_id, true); }
    return zeige(ort, 'schleife');
  }

  // Was der KI-Chat zuletzt gegeben hat, steht im Projekt. Ob diese Fassung schon geholt ist, weiß nur dieses Fenster.
  function merkeFassung(wahl, fertig = false, datei = '') {
    const p = daten().PROJEKT[0];
    zustand.fassung = { von: fassungsschluessel(daten()), wahl, fertig, datei };
    if (p.chat_liefert !== wahl) { p.chat_liefert = wahl; aendere('chat_liefert'); }
  }

  // Ein Plan geht immer denselben Weg: ansehen, übernehmen, freigeben.
  // vonSelbst: nach dem Einfügen ohne Druck auf einen Knopf. Gibt es dann etwas zu warnen, steht der Plan nur im Feld.
  function zumPlanvorschlag(text, warten = false) {
    zustand.roh2 = { ...zustand.roh2, runde: '', plan: text };
    zustand.stufe = { ...zustand.stufe, 'Änderungen': null, Plan: 'ki' };
    tun.uebergabeWeiter('plan', 3);
    zustand.reiter = '';
    if (warten) { zustand.planAuf = false; tun.zeigeReiter('Plan'); return fokus('plandurch'); }
    tun.zeigeReiter('Plan');
    return tun.zeigePlanvorschlag();
  }

  return {
    kannZurueck,
    // Beim Schließen: Die gemerkten Schritte halten Kopien der Projektdaten.
    vergissSchritte: () => { stapel.length = 0; }, vorherigerEintrag, zurSchleife,

    // ---------- Antwort der KI einspielen ----------
    // vorgabe: { runde, fuer }, wenn die Antwort über „Antwort der KI einfügen“ kommt
    // trotzdem: Im Schnellmodus fehlen Berichte, und der Nutzer macht mit den übrigen Etappen weiter.
    // 'ungeprueft': Zu Punkten der Rückgabe steht nichts im Bericht, und der Nutzer testet sie trotzdem.
    nimmRunde: (vorgabe = null, trotzdem = false) => {
      const d = daten();
      const feld = vorgabe ? { dataset: { runde: vorgabe.runde.runde_id, fuer: vorgabe.fuer } } : document.getElementById('rundenergebnis');
      const runde = feld && d.RUNDE.find((r) => r.runde_id === feld.dataset.runde && !r.eingespielt_am);
      const roh = zustand.roh2.runde || '';
      zustand.rundeLeer = !roh.trim();
      const l = berichtLage(d, runde || null, zustand);
      if (l.art === 'teils' && !trotzdem) { zeichne(); return fokus('wartenoch'); }
      if (l.art === 'teils' && l.q.ohneAussage.length) { zustand.ohneRest = roh; zeichne(); return fokus('aussagekopieren'); }
      if (l.art === 'stumm' && trotzdem !== 'ungeprueft') { zeichne(); return fokus('aussagekopieren'); }
      if (!['gut', 'plan', 'teils', 'stumm'].includes(l.art)) { zeichne(); return fokus('runderoh'); }
      const { text } = ohneEigenenPrompt(roh);
      if (l.art === 'plan') { tun.uebergabeVonVorn('paket'); return zumPlanvorschlag(text); }
      const sammel = runde.art === 'sammelprüfung';
      const schluessel = feld.dataset.fuer;
      const stand = zustand.uebergabe.arten[schluessel];
      const { ergebnis, zurueck } = mitRueckweg('runde', () => (sammel ? spieleSammelpruefungEin(d, runde, text) : runde.gruppe_id ? spieleGruppeEin(d, runde, text, trotzdem === true || zustand.ohneRest === roh, undefined, l.art === 'stumm') : spieleBerichtEin(d, runde, text, undefined, l.art === 'stumm')));
      if (!ergebnis) return null;
      stapel.length = 0;
      Object.assign(zustand, { testlauf: null, istOffen: null, meldungAuf: null, ohneRest: null });
      zustand.roh2.runde = '';
      tun.uebergabeVonVorn(schluessel);
      const [reiter, stufe, teil] = [zustand.reiter, { ...zustand.stufe }, zustand.teil];
      zurSchleife();
      return hinweis(() => T('antwort-eingelesen'), () => { zustand.roh2.runde = roh; if (stand) { zustand.uebergabe.arten[schluessel] = stand; tun.uebergabeSichern(); } Object.assign(zustand, { reiter, stufe, teil }); zurueck(); });
    },
    // Es fehlen Berichte: Das Feld wird leer, und die App wartet weiter auf die ganze Antwort.
    warteNoch: () => { const roh = zustand.roh2.runde; zustand.roh2.runde = ''; tun.setzeRoh('runde', ''); zeichne(); fokus(document.getElementById('antwortdatei') ? 'antwortdatei' : 'runderoh'); hinweis(() => T('ich-warte-hinweis'), () => { zustand.roh2.runde = roh; zeichne(); }); },
    // Eine Seite für jeden Block der KI. Was es ist, erkennt die App selbst.
    antwortEinfuegen: () => { zustand.rundeLeer = false; zeige('Änderungen', 'antwort'); fokus('runderoh'); },
    // vonSelbst: nach dem Einfügen. Eine Warnung hält es an, und der Text steht auf der Seite, auf der es weitergeht.
    nimmAntwort: (vonSelbst = false) => {
      const d = daten();
      const l = antwortLage(d, zustand);
      zustand.rundeLeer = l.art === 'leer';
      if (l.art === 'runde') return tun.nimmRunde(l);
      if (l.art === 'plan') return zumPlanvorschlag(l.text, vonSelbst && l.hinweise.length > 0);
      if (l.art === 'pruefung') {
        Object.assign(zustand, { roh: l.text, zuordnung: {}, zuordnen: false });
        zustand.roh2.runde = '';
        const x = deuteAntwort(d, l.text, {});
        zustand.stufe = { ...zustand.stufe, 'Änderungen': null };
        zustand.reiter = 'Vorgaben';
        zustand.teil = 'pruefung';
        tun.uebergabeWeiter('pruefung', 3);
        if (!ohneWarnung(x)) return fokus('verteilen');
        return x.frei.length ? tun.ordneZu(true) : tun.verteile(x);
      }
      if (l.art === 'formulierung') { zustand.roh2.runde = ''; zustand.formuliere = { id: l.id, vorschlag: deuteFormulierung(l.text) }; zeige('Änderungen', 'formulieren'); return fokus('listentitel'); }
      if (l.art === 'bericht') {
        zustand.roh2 = { ...zustand.roh2, runde: '', bericht: l.text };
        zustand.stufe = { ...zustand.stufe, 'Änderungen': null };
        tun.zeigeTests(l.etappe);
        // Nur bis zur Vorschau. Eingetragen wird mit dem Knopf dort.
        zustand.stufe = { ...zustand.stufe, Tests: 'test' };
        zustand.berichtLeer = false;
        tun.uebergabeWeiter('test:' + l.etappe, 3);
        return fokus('berichtuebernehmen');
      }
      zeichne();
      return fokus('runderoh');
    },

    // ---------- Meldungen entscheiden ----------
    meldungAuf: (kennung) => { zustand.meldungAuf = kennung; zeichneMitFokus(); fokus(kennung ? 'eigenes' : 'selbst'); },
    // Von der Rückgabe aus: eine Entscheidung ansehen und ändern, solange der Prompt nicht geholt ist
    aendereEntscheidung: (kennung) => {
      const s = schleifenstand(daten());
      const m = kennung && s && s.etappe && daten().RUNDE.flatMap(meldungenIn).find((x) => x.kennung === kennung);
      zustand.aendern = m ? kennung : null;
      const eigener = !!m && (m.wahl === 'anders' || (m.wahl === 'antwort' && ![m.empfehlung, ...(m.wege || [])].includes(m.antwort)));
      if (eigener || (m && m.art === 'rueckgabe')) zustand.meldungstext = { ...zustand.meldungstext, [kennung]: m.antwort || '' };
      zustand.meldungAuf = eigener ? kennung : null;
      zeichne();
      zumTitel();
    },
    entscheide: (kennung, wahl, text = '') => {
      const s = schleifenstand(daten());
      if (!s) return;
      if (['antwort', 'anders'].includes(wahl) && !text.trim()) { fokus('eigenes'); return; }
      if (zustand.aendern) {
        const { ergebnis, zurueck } = mitRueckweg('runde', () => aendereMeldung(daten(), etappeZurMeldung(daten(), kennung), kennung, wahl, text));
        if (!ergebnis) return;
        Object.assign(zustand, { aendern: null, meldungAuf: null });
        if (zustand.meldungstext) delete zustand.meldungstext[kennung];
        zurSchleife();
        hinweis(() => T('entscheidung-geaendert'), () => { zurueck(); zurSchleife(); });
        return;
      }
      const alle = daten().RUNDE.flatMap(meldungenIn);
      const m = alle.find((x) => x.kennung === kennung);
      const eigener = wahl === 'anders' || (wahl === 'antwort' && ![m.empfehlung, ...(m.wege || [])].includes(text));
      const gut = schritt('runde', () => {
        if (s.schritt === 'sammeln') return entscheideSammelmeldung(daten(), kennung, wahl);
        // „Gesehen“ gilt für alles, was die KI aus der Rückgabe behoben hat.
        const etappeId = etappeZurMeldung(daten(), kennung);
        const auch = m.art === 'rueckgabe' && m.ok ? meldungsstand(daten(), etappeId).offen.filter((x) => x.art === 'rueckgabe' && x.ok).map((x) => x.kennung) : [kennung];
        return auch.map((k) => entscheideMeldung(daten(), etappeId, k, wahl, text)).every(Boolean);
      }, { kennung, wahl, text, eigener });
      if (!gut) return;
      Object.assign(zustand, { meldungAuf: null, zurueckgenommen: null });
      if (s.schritt === 'sammeln' && !sammelstand(daten()).offen.length) Object.assign(zustand, { wunschKommt: true, auswahl: 'weiter' });
      if (zustand.meldungstext) delete zustand.meldungstext[kennung];
      zurSchleife();
      if (wahl === 'verwerfen') hinweis(() => T('verworfen-hinweis'), vorherigerEintrag, true);
    },

    // ---------- Gesammeltes ----------
    // „Wie geht es weiter?“: weiter zum nächsten Prompt oder zurück zur Auswahl
    waehleWeg: (wohin) => { Object.assign(zustand, { auswahl: wohin, wunschKommt: false }); zustand.stufe = { ...zustand.stufe, 'Änderungen': null }; zurSchleife(); },
    // Liefert false, wenn danach nichts mehr zu prüfen ist.
    ordneVorSammeln: () => {
      if (!fehlerOhneEtappe(daten())) return true;
      const { zurueck } = mitRueckweg('runde', () => { ordneEtappen(daten()); return true; });
      const rest = gesammelte(daten()).length > 0;
      if (rest) zeichneMitFokus(); else { zustand.stufe = { ...zustand.stufe, 'Änderungen': null }; zurSchleife(); }
      hinweis(() => T('fehler-zuerst'), zurueck);
      return rest;
    },
    zurSammelpruefung: () => {
      if (!tun.ordneVorSammeln()) return null;
      if (bautKi(daten())) return zeige('Änderungen', 'sammel');
      if (!schleifenstand(daten())) { const { ergebnis } = mitRueckweg('runde', () => geheSelbstDurch(daten())); if (!ergebnis) return null; stapel.length = 0; }
      return zeige('Änderungen', 'schleife');
    },
    sammelnSpaeter: () => {
      zustand.stufe = { ...zustand.stufe, 'Änderungen': null };
      const weg = wartendeSammelrunde(daten()) && mitRueckweg('runde', () => zieheSammelrundeZurueck(daten()));
      zurSchleife();
      if (weg) hinweis(() => T('sammelpruefung-zurueckgezogen'), weg.zurueck);
    },

    abschlussInfoUm: () => { zustand.abschlussInfo = !zustand.abschlussInfo; zeichneMitFokus(); },

    // ---------- Aus Code eine Datei machen ----------
    // Der Code geht nur in die Datei. Danach ist das Feld leer.
    // Die Wahl gilt für alle weiteren Runden, bis der Nutzer sie wechselt.
    waehleFassung: (wahl) => { zustand.code = null; merkeFassung(wahl); zeichne(); fokus(wahl === 'code' ? 'codefeld' : 'istgeoeffnet'); },
    fassungGeoeffnet: () => { merkeFassung('datei', true); zeichne(); fokus('testsstarten'); },
    speichereCode: (roh) => {
      const { art, code } = liesCode(roh);
      if (art !== 'gut') { zustand.code = { text: roh, fund: art }; zeichne(); fokus('codefeld'); return; }
      const name = codedateiname(daten());
      ladeHerunter(name, new TextEncoder().encode(code), 'text/html');
      zustand.code = null;
      merkeFassung('code', true, name);
      zeichne();
      fokus('codetitel');
    },

    // ---------- Testen ----------
    starteTests: () => {
      const { etappe } = schleifenstand(daten());
      // Der Hinweis, wo die Anwendung liegt, kommt nur vor dem ersten Test.
      if (zeigtAnwendungsort(daten())) { daten().PROJEKT[0].anwendung_gezeigt_am = zeitstempel(); aendere('anwendung_gezeigt_am'); }
      Object.assign(zustand, { testlauf: { etappe: etappe.eintrag_id, spaeter: [], zeige: null }, istOffen: null });
      stapel.length = 0;
      zeige('Tests', 'schleife');
    },
    // Zeigt einen Test des Durchgangs, ohne etwas zu ändern. null: dorthin, wo es weitergeht.
    zeigeTest: (id) => {
      const lauf = zustand.testlauf;
      if (!lauf) return;
      const ids = durchgangImKreis(daten(), lauf.etappe).map((t) => t.eintrag_id);
      const offen = new Set(faelligeImKreis(daten(), lauf.etappe).map((t) => t.eintrag_id));
      Object.assign(zustand, { istOffen: null, testlauf: { ...lauf, zeige: ids.includes(id) && !offen.has(id) ? id : null, spaeter: lauf.spaeter.filter((x) => x !== id) } });
      zeichne();
      zumTitel();
    },
    testImLaufSpaeter: (id) => { const lauf = zustand.testlauf; zustand.testlauf = { ...lauf, zeige: null, spaeter: [...lauf.spaeter, id] }; zeichne(); zumTitel(); },
    verwirfIstText: (id) => { const art = !!(zustand.istAendern || {})[id]; const text = (zustand.meldungstext || {})[id]; const bilder = (zustand.istbilder || {})[id]; if (zustand.meldungstext) delete zustand.meldungstext[id]; tun.vergissIstbilder(id); zeichneMitFokus(); hinweis(() => T(String(text || '').trim() ? 'text-verworfen' : 'bilder-verworfen'), () => { tun.merkeIstArt(id, art); if (text) zustand.meldungstext = { ...zustand.meldungstext, [id]: text }; if (bilder) zustand.istbilder = { ...zustand.istbilder, [id]: bilder }; zeichne(); }); },
    // Ohne id: „Abbrechen“. Dann ist alles wie vorher, und „Rückgängig“ holt halb Getipptes wieder.
    // aendern: die Begründung des letzten Versuchs berichtigen. Sonst ist es ein neuer Versuch, und das Feld beginnt leer.
    aendertIst: (id) => !!(zustand.istAendern || {})[id] && !!offenesIst(daten(), id),
    merkeIstArt: (id, an) => { zustand.istAendern = { ...zustand.istAendern, [id]: !!an }; },
    // Wechselt zwischen Ändern und neuem Versuch. Halb Getipptes vom anderen gehört nicht dazu, „Rückgängig“ holt es wieder.
    setzeIstArt: (id, aendern) => {
      if (!!aendern === !!(zustand.istAendern || {})[id]) return;
      if (String((zustand.meldungstext || {})[id] || '').trim() || tun.istbilderNeu(id)) tun.verwirfIstText(id);
      else tun.vergissIstbilder(id);
      if (zustand.meldungstext) delete zustand.meldungstext[id];
      tun.merkeIstArt(id, aendern);
    },
    istbilderNeu: (id) => { const l = (zustand.istbilder || {})[id]; const war = tun.istbilderZuBeginn(id); return !!l && (l.length !== war.length || l.some((b, i) => b.inhalt !== war[i].inhalt)); },
    istAuf: (id, aendern = false) => { if (id) tun.setzeIstArt(id, aendern);
      const war = zustand.istOffen; const bilder = !id && war ? (zustand.istbilder || {})[war] : null; const bilderNeu = !!bilder && tun.istbilderNeu(war);
      if (!id && war) tun.vergissIstbilder(war);
      if (id && !(zustand.istbilder || {})[id]) zustand.istbilder = { ...zustand.istbilder, [id]: tun.istbilderZuBeginn(id) };
      const text = !id && war ? (zustand.meldungstext || {})[war] : ''; if (text !== undefined && zustand.meldungstext && !id) delete zustand.meldungstext[war]; zustand.istOffen = id; if (!id && zustand.testlauf && durchgangImKreis(daten(), zustand.testlauf.etappe).some((t) => t.eintrag_id === war)) zustand.testlauf = { ...zustand.testlauf, zeige: null }; zeichneMitFokus(); fokus(id ? 'istfeld' : document.getElementById('testschlecht') ? 'testschlecht' : 'fehl-' + war); if (bilderNeu || (String(text || '').trim() && !(tun.aendertIst(war) && text.trim() === String((istErgebnis(daten(), war) || {}).notiz || '').trim()))) hinweis(() => T(String(text || '').trim() ? 'text-verworfen' : 'bilder-verworfen'), () => { if (text) zustand.meldungstext = { ...zustand.meldungstext, [war]: text }; if (bilderNeu) zustand.istbilder = { ...zustand.istbilder, [war]: bilder }; zeichne(); }); },
    // Beim Ändern stehen die Bilder des letzten Versuchs schon da. Ein neuer Versuch beginnt leer, im Durchgang wie im Reiter „Tests“.
    istbilderZuBeginn: (id) => (tun.aendertIst(id) ? alsBildliste(dienst.p.anhaenge, testbilder(daten(), id)) : []),
    vergissIstbilder: (id) => { if (zustand.istbilder) delete zustand.istbilder[id]; },
    vergissIstArt: (id) => { if (zustand.istAendern) delete zustand.istAendern[id]; },
    istbilderFuer: (id) => (zustand.istbilder || {})[id] || (ergebnisVon(daten(), id) === 'mit Mangel' ? alsBildliste(dienst.p.anhaenge, testbilder(daten(), id)) : tun.istbilderZuBeginn(id)),
    istbildDazu: async (id, dateien) => {
      const p = dienst.p;
      const { gut, melde } = await pruefeBilder([...dateien]);
      const neu = [];
      for (const f of gut) neu.push({ name: f.name || T('bild'), medientyp: f.type, inhalt: new Uint8Array(await f.arrayBuffer()) });
      if (dienst.p !== p) return;
      if (neu.length) zustand.istbilder = { ...zustand.istbilder, [id]: [...((zustand.istbilder || {})[id] || []), ...neu] };
      zeichneMitFokus('istbildwahl');
      await melde();
    },
    istbildWaehlen: async (id) => { const p = dienst.p; const f = await waehleBildDateien(); if (f.length && dienst.p === p) await tun.istbildDazu(id, f); },
    istbildWeg: (id, i) => { zustand.istbilder = { ...zustand.istbilder, [id]: zustand.istbilder[id].filter((x, k) => k !== i) }; zeichneMitFokus('istbildwahl'); },
    anhanginhalt: (a) => dienst.p.anhaenge.get(a.anhang_id),
    istFehlt: () => { const f = document.getElementById('istfehlt'); if (f) f.textContent = T('ist-fehlt'); fokus('istfeld'); },
    testErgebnis: (id, wort, notiz = '') => {
      if (testGesperrt(daten(), id)) return;
      // In der Liste im Reiter „Tests“ gilt derselbe Weg wie über die Knöpfe am Test.
      if (zustand.reiter === 'Tests' && !zustand.stufe.Tests && !zustand.seite) { tun.setzeErgebnis(id, wort, notiz); return; }
      if (wort === 'nicht' && !notiz.trim()) { tun.istFehlt(); return; }
      const bilder = wort === 'nicht' ? tun.istbilderFuer(id) : [];
      const aendern = tun.aendertIst(id);
      const { ergebnis: { neu, archiviert, wiederAuf }, zurueck } = mitRueckweg('ergebnis:' + id, () => trageErgebnisEin(daten(), dienst.p.anhaenge, id, wort, notiz.trim(), bilder, undefined, aendern));
      zustand.istOffen = null;
      if (zustand.testlauf) zustand.testlauf = { ...zustand.testlauf, zeige: null, spaeter: zustand.testlauf.spaeter.filter((x) => x !== id) };
      if (zustand.meldungstext) delete zustand.meldungstext[id];
      tun.vergissIstbilder(id);
      tun.vergissIstArt(id);
      zeichne();
      zumTitel();
      if (neu) tun.meldeFolge(id, neu, zurueck);
      else if (archiviert) hinweis(() => T('ist-geprueft-archiv', N(archiviert)), zurueck);
      if (wiederAuf) tun.fragWiederAuf(id, wiederAuf, zurueck);
    },

    // ---------- Die KI hilft beim Formulieren ----------
    formuliere: (id) => { if (!laesstSichFormulieren(daten(), id)) return; zustand.roh2.formulierung = ''; zustand.formuliere = { id }; zeige('Änderungen', 'formulieren'); fokus('listentitel'); },
    nimmFormulierung: () => {
      const f = zustand.formuliere;
      const { eigener, text } = ohneEigenenPrompt(zustand.roh2.formulierung || '');
      const vorschlag = eigener ? null : deuteFormulierung(text);
      if (vorschlag) { zustand.roh2.formulierung = ''; zustand.formuliere = { id: f.id, vorschlag }; zeichne(); zumTitel(); return fokus('listentitel'); }
      zustand.formuliere = { id: f.id, fehler: eigener ? 'eigener' : !text.trim() ? 'leer' : formulierungFehlt(text) || 'nicht' };
      return zeichneMitFokus('formulierroh');
    },
    formulierungSelbst: () => { zustand.formuliere = { ...zustand.formuliere, selbst: true }; zeichne(); const x = document.querySelector('textarea.formneu'); if (x) x.focus(); },
    // Zurück zur Änderung. fertig: Der Vorschlag ist entschieden, beim nächsten Mal beginnt es von vorn.
    formulierungZu: (fertig = false) => { const { id } = zustand.formuliere; if (fertig) tun.uebergabeVonVorn('formulieren:' + id); Object.assign(zustand, { formuliere: null }); zustand.wahl['Änderungen'] = id; zeige('Änderungen', null); zustand.wahl['Änderungen'] = id; zeichne(); fokus('formulieren'); },
    formulierungNehmen: () => {
      const { id, vorschlag, selbst } = zustand.formuliere;
      const { ergebnis, zurueck } = mitRueckweg('formulierung:' + id, () => uebernimmFormulierung(daten(), id, vorschlag, !!selbst));
      tun.formulierungZu(true);
      hinweis(() => T(ergebnis ? 'neu-formuliert' : 'text-bleibt'), ergebnis ? zurueck : undefined);
    },
    formulierungBehalten: () => { tun.formulierungZu(true); hinweis(() => T('text-bleibt')); },

    // ---------- Neue Änderung ----------
    neueAenderungAuf: (vorgabe = {}) => {
      if (zustand.reiter !== 'Änderungen' || zustand.ablage || zustand.stufe['Änderungen']) { zustand.stufe = { ...zustand.stufe, 'Änderungen': null }; tun.zeigeReiter('Änderungen'); }
      if (zustand.filter['Änderungen'] === 'changelog') zustand.filter['Änderungen'] = 'offen';
      zustand.formular = { titel: '', klasse: 'wunsch', etappe: (laufendeEtappe(daten()) || {}).eintrag_id || '', mehr: {}, ...(zustand.formular || {}), ...vorgabe };
      zeichne();
      fokus('neuetext');
      const f = document.getElementById('neueaenderung');
      // Ist der Kasten höher als der Platz, tut „nearest“ nichts, und der Anfang bliebe verdeckt.
      if (f) f.scrollIntoView({ block: f.offsetHeight > innerHeight / 2 ? 'start' : 'nearest' });
    },
    neueAenderungAb: () => { zustand.formular = null; zeichne(); fokus('neueaenderungauf'); },
    formularSetze: (feld, wert) => { zustand.formular = { ...zustand.formular, [feld]: wert }; zeichneMitFokus(); },
    trageAenderungEin: () => {
      const { titel, klasse, etappe, mehr } = zustand.formular;
      if (!titel.trim()) { document.getElementById('neuefehlt').textContent = T('schreib-zuerst-was'); return fokus('neuetext'); }
      const satz = wasSatz(daten(), klasse);
      const stelle = tun.merkeStelle();
      const { ergebnis, zurueck } = mitRueckweg('eintrag:neu', () => {
        const x = neueAenderung(daten(), { titel, klasse });
        if (!bautKi(daten()) && !x.etappe) ordneSelbstZu(daten(), x.eintrag.eintrag_id, etappe || null);
        for (const [feld, wert] of Object.entries(mehr)) if (String(wert || '').trim()) setzeFeld(daten(), x.eintrag.eintrag_id, feld, wert);
        return x;
      });
      zustand.formular = null;
      tun.oeffneNeu(ergebnis.eintrag);
      return hinweis(() => T('eingetragen-kurz') + ' ' + satz, () => { stelle(); zurueck(); });
    },
    // Aus einem Wunsch wird ein Fehler oder umgekehrt.
    setzeKlasse: (id, klasse) => {
      const { ergebnis, zurueck } = mitRueckweg('klasse:' + id, () => { const neu = setzeFeld(daten(), id, 'klasse', klasse); if (neu) ordneEtappen(daten()); return neu; });
      zeichneMitFokus();
      if (ergebnis) hinweis(() => wasSatz(daten(), klasse), zurueck);
    },
    // Ohne KI ordnet der Nutzer selbst zu.
    setzeZuEtappe: (id, etappeId) => { if (ordneSelbstZu(daten(), id, etappeId || null)) aendere('etappe_id:' + id); zeichneMitFokus(); },
    zeigeAenderungenZu: (etappeId) => { zustand.gruppen = { ...zustand.gruppen, [etappeId]: true }; tun.zeigeReiter('Änderungen'); fokus('gruppenknopf-' + etappeId); const g = document.getElementById('gruppe-' + etappeId); if (g) g.scrollIntoView({ block: 'nearest' }); },
    gruppeUm: (id, auf) => { const wo = suchwort(zustand) && id !== 'paket' ? 'suchgruppen' : 'gruppen'; zustand[wo] = { ...zustand[wo], [id]: auf }; zeichneMitFokus(); },
    // Die Etappe öffnen und in ihr Feld „Inhalt“ springen. Ohne Inhalt lässt sie sich nicht bauen.
    ergaenzeEtappe: (id) => { tun.zeigeReiter('Plan'); tun.oeffneEtappe(id, true); tun.bearbeite(id); fokus('inhalt'); hinweis(() => T('etappe-braucht-inhalt', N(eintragMit(daten(), id)))); },
  };
}
