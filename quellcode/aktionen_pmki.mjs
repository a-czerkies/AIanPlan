// Was der Nutzer bei „Projektmanagement“ mit der KI tut: Stand holen, Neues abgleichen und die Funde einzeln entscheiden.
import { N, T, mitSprache, oberflaechensprache, sprache } from './logik/sprache.mjs';
import { pruefeAdresse } from './logik/adresse.mjs';
import { eingabe, el, frage } from './anzeige/bau.mjs';
import { frischeKalender } from './anzeige/kalender.mjs';
import { liesKalenderdatei, uebernimmKalender, vergleicheKalender } from './logik/kalender.mjs';
import { ausgabespracheVon } from './anzeige/uebergabe.mjs';
import { FUNDREITER } from './anzeige/pmdurchgang.mjs';
import { gruppenkarten } from './anzeige/pmneues.mjs';
import { ladeHerunter } from './speichern/ordner.mjs';
import { etappenVon } from './logik/plan.mjs';
import { neuePerson, personHeisst } from './logik/personen.mjs';
import { dateinamePm, gibAbgleichAus } from './logik/pmprompts.mjs';
import { STAND_HOLEN, offeneVorschlaege } from './logik/pmweg.mjs';
import { FUNDARTEN, aendereVorschlag, alsFrage, beidesStimmt, fundkarten, istDasselbe, klaerePerson, klaereWiderspruch, letzterSammelschritt, liesPmEin, nimmAlleZurueck, nimmZurueck, offenerAbgleich, pruefePmAntwort, rueckwegMitVerlauf, uebernimm, uebernimmAlle, uebernimmGeaendert, uebernimmPerson, uebernimmVorgabe, verwirfVorschlag, vorschlaegeZu, vorschlagMit } from './logik/pmvorschlag.mjs';
import { gibPmPlanAus, liesPmPlanEin, nimmPmPlan, planDa, pruefePmPlan, verwirfPmPlan } from './logik/pmplanvorschlag.mjs';
import { eintragMit } from './logik/eintraege.mjs';
import { bestaetigeEntwurf, legeEntwurfAn } from './logik/pmentwurf.mjs';
import { MAX_ANHANG, groesseAlsText, setzeInhalt, textVon, vorgabenListe, zeitstempel } from './logik/projekt.mjs';

// Diese Schritte gehören zu der Seite, die gerade zu sehen ist.
const BRAUCHT_SEITE = ['pmUebergabeVorne', 'holePmPrompt', 'pmAusZwischenablage', 'pmAntwortdatei', 'pmEinlesen', 'kalenderWahl', 'kalenderSerie', 'kalenderUebernehmen', 'gleichesZeigen', 'fundWeiter', 'fundUebernehmen', 'alleUebernehmen', 'fundVerwerfen', 'fundAendern', 'fundGeaendert', 'fundKlaeren', 'fundBeides', 'fundAlsFrage', 'fundPerson', 'personenStimmen'];

export function pmkiaktionen({ zustand, dienst, tun, aendere, mitRueckweg, zeichne, zeichneMitFokus, zumTitel, hinweis, kopiere, waehleTextdatei, waehleKalenderdateien, waehleDateien }) {
  const daten = () => dienst.p.daten;
  const inSprache = (tu) => mitSprache(ausgabespracheVon(zustand.uebergabe) || oberflaechensprache(), tu);
  // Diese Seiten liegen in einem Reiter, so wie „Vorgaben prüfen“ oder „Ergebnisse festhalten“.
  const zeigePm = (seite, reiter) => {
    const woher = zustand.pmseite && zustand.pmseite.woher ? zustand.pmseite.woher : zustand.reiter;
    Object.assign(zustand, { reiter, ablage: null, fragenOffen: false, gesucht: null, pmDanach: null, seite: null, pmseite: { woher, auf: null, ...seite } });
    if (reiter === 'Vorgaben') zustand.teil = 'pm'; else zustand.stufe = { ...zustand.stufe, [reiter]: 'pm' };
    zeichne();
    zumTitel();
  };
  const verlasse = () => { for (const r of Object.keys(zustand.stufe)) if (zustand.stufe[r] === 'pm') zustand.stufe[r] = null; if (zustand.teil === 'pm') zustand.teil = 'punkt'; zustand.pmseite = null; zustand.pmfehler = null; };
  const abgleich = () => offenerAbgleich(daten(), zustand.pmseite && zustand.pmseite.wo === 'neues' ? 'neues' : 'stand');
  const funde = (art) => vorschlaegeZu(daten(), abgleich().abgleich_id).filter((v) => v.art === art);
  const seiteZu = (teil) => { const nr = teil === 'widerspruch' ? Math.max(0, funde(teil).findIndex((v) => !v.entschieden_am)) : 0; zeigePm({ wo: 'gefunden', teil, nr }, FUNDREITER[teil]); };
  // Ein Schritt mit Rückweg, der auch nach dem Schließen der App noch geht
  function entscheide(id, tu, { fokus = 'fundzurueck-' + id, meldung = null } = {}) {
    const { ergebnis } = mitRueckweg('fund:' + id, tu);
    if (!ergebnis) return false;
    zustand.pmseite.auf = null;
    const w = vorschlagMit(daten(), id);
    if (zustand.pmseite.teil === 'widerspruch') { const l = funde('widerspruch'); const n = l.findIndex((v) => !v.entschieden_am); if (n < 0) naechster(); else { zustand.pmseite.nr = n; zeichne(); zumTitel(); } } else zeichneMitFokus(fokus);
    if (meldung || zustand.pmseite && w.art === 'widerspruch') hinweis(() => (meldung ? meldung() : T('widerspruch-geklaert')), () => tun.fundZurueck(id));
    return true;
  }
  // Mehrere Vorschläge auf einmal. Auch was die App dabei selbst in den Projektverlauf schreibt, geht mit zurück.
  function zusammen(schluessel, tu, fokus) {
    const vorher = new Set(daten().VERLAUF.map((z) => z.verlauf_id));
    const { ergebnis: v } = mitRueckweg(schluessel, tu);
    if (!v) return;
    rueckwegMitVerlauf(daten(), v, vorher);
    zustand.pmseite.auf = null;
    zeichneMitFokus(fokus);
  }
  // Die Karten einer Gruppe beim Abgleich, sonst alle auf der Seite
  const kartenVon = (wo) => { const s = zustand.pmseite; if (s.wo !== 'neues') return fundkarten(daten(), funde(s.teil)); const g = gruppenkarten(daten(), abgleich(), zustand); return (wo === 'alle' ? g : g.filter((x) => x.name === wo)).flatMap((x) => x.karten); };
  function naechster() {
    const jetzt = zustand.pmseite.teil;
    const da = FUNDARTEN.filter((a) => funde(a).length);
    const danach = da.slice(da.indexOf(jetzt) + 1);
    const ziel = danach.find((a) => funde(a).some((v) => !v.entschieden_am)) || danach[0];
    if (ziel) return seiteZu(ziel);
    if (offeneVorschlaege(daten(), 'stand').length) return tun.zumGefundenen();
    verlasse();
    return etappenVon(daten()).length ? tun.zeigeReiter('Plan') : tun.zumPmPlan();
  }

  const aktionen = {
    pmZurueck: () => { const woher = (zustand.pmseite || {}).woher || 'Vorgaben'; verlasse(); zustand.reiter = woher; zeichne(); zumTitel(); },
    pmUebergabeVorne: (an) => { const s = zustand.pmseite; s.vorne = an; if (an) tun.suchangabenZurueck(); else Object.assign(s, { neu: false, liste: false, runde: undefined }); zustand.pmfehler = null; zeichne(); zumTitel(); },
    zumStand: () => { zustand.pmfehler = null; zustand.nichtsDa = null; zeigePm({ wo: 'uebergabe', art: 'stand' }, 'Vorgaben'); },
    zumAbgleich: (terminId = null) => { zustand.pmfehler = null; zustand.nichtsDa = null; if (offeneVorschlaege(daten(), 'neues').length && !terminId) return tun.zumGefundenen(); zeigePm({ wo: 'uebergabe', art: 'neues', termin_id: terminId || null }, ['Plan', 'Termine', 'Aufgaben'].includes(zustand.reiter) ? zustand.reiter : 'Plan'); },
    zumGefundenen: () => { const a = offenerAbgleich(daten()); if (a && a.art === 'neues') return zeigePm({ wo: 'neues' }, ['Plan', 'Termine', 'Aufgaben'].includes(zustand.reiter) ? zustand.reiter : 'Plan'); zeigePm({ wo: 'gefunden', teil: null }, 'Vorgaben'); },
    fangeNeuAn: () => { const { zurueck } = mitRueckweg('neuanfang', () => { const p = daten().PROJEKT[0]; p.uebersprungene_schritte = [...(p.uebersprungene_schritte || []), STAND_HOLEN]; }); zeichne(); zumTitel(); hinweis(() => T('du-faengst-neu-an'), zurueck); },

    // ---------- Hin ----------
    holePmPrompt: async (art, wie = 'text') => {
      const p = dienst.p;
      const seite = zustand.pmseite;
      if (art === 'plan') return tun.holePmPlan(wie);
      const x = inSprache(() => ({ ...gibAbgleichAus(p.daten, art, { termin_id: seite.termin_id || null }), datei: dateinamePm(art), sprache: sprache() }));
      aendere('abgleich');
      if (wie === 'datei') ladeHerunter(x.datei, new TextEncoder().encode(x.text), 'text/markdown');
      else if (!await kopiere(x.text, { still: true })) { await kopiere(x.text); if (dienst.p !== p) return; }
      if (dienst.p !== p || zustand.pmseite !== seite) return;
      Object.assign(seite, { vorne: false, neu: false, datei: wie === 'datei' ? { name: x.datei, sprache: x.sprache } : null });
      zustand.pmfehler = null;
      zeichne();
      const f = document.getElementById('schritttitel');
      if (f) f.focus({ preventScroll: true });
      scrollTo(0, 0);
      hinweis(() => (wie === 'datei' ? T('liegt-in-downloads', x.datei) : T('kopiert')));
    },

    // Eine Adresse aus der Antwort der KI: erst ganz zeigen, dann auf Klick öffnen
    unterlageOeffnen: async (link) => {
      let x = null;
      try { x = pruefeAdresse(link); } catch { return; }
      // Einen Dateipfad öffnet der Browser nur, wenn die App selbst als Datei läuft.
      const geht = x.art !== 'pfad' || location.protocol === 'file:';
      const wahl = await frage({ titel: T('unterlage-oeffnen-frage'), text: [x.rechner ? el('p', { klasse: 'zielrechner', id: 'zielrechner' }, x.rechner) : null, el('p', { klasse: 'adressentext', id: 'zieladresse' }, geht ? x.ziel : x.adresse), T('unterlage-oeffnen-was')].filter(Boolean), knoepfe: [geht ? { text: T('oeffnen-2'), wert: 'auf', klasse: 'blau' } : null, x.art === 'pfad' ? { text: T('pfad-kopieren'), wert: 'pfad' } : null, { text: T('abbrechen'), wert: null }].filter(Boolean) });
      if (wahl === 'auf') window.open(x.ziel, '_blank', 'noopener,noreferrer');
      if (wahl === 'pfad') kopiere(x.adresse);
    },

    // ---------- Zurück ----------
    setzePmAntwort: (text) => { zustand.roh2.pm = text; if (zustand.pmfehler && !['offen', 'suchnummer'].includes(zustand.pmfehler)) { zustand.pmfehler = null; const k = document.getElementById('pmfehler'); if (k) k.remove(); } },
    pmAusZwischenablage: async () => {
      const p = dienst.p;
      const feld = document.getElementById('pmantwort');
      if (feld && feld.value.trim()) return tun.pmEinlesen();
      let text = '';
      try { text = await navigator.clipboard.readText(); } catch { /* Der Browser fragt oder verbietet es. Dann fügt der Nutzer selbst ein. */ }
      if (dienst.p !== p || !zustand.pmseite) return;
      if (!text.trim()) { if (feld) feld.focus(); return hinweis(() => T('fueg-selbst-ein')); }
      zustand.roh2.pm = text;
      return tun.pmEinlesen();
    },
    pmAntwortdatei: async (datei = null) => {
      const p = dienst.p;
      const text = await waehleTextdatei(datei);
      if (text === null || dienst.p !== p || !zustand.pmseite) return;
      zustand.roh2.pm = zustand.pmfehler === 'offen' && zustand.roh2.pm ? zustand.roh2.pm + '\n' + text : text;
      tun.pmEinlesen();
    },
    pmEinlesen: (trotzdem = false) => {
      const seite = zustand.pmseite;
      const roh = zustand.roh2.pm || '';
      if (seite.art === 'plan') return tun.liesPmPlan(trotzdem);
      if (tun.suchrunde() !== null) return tun.liesSuche(trotzdem);
      const x = pruefePmAntwort(daten(), roh, seite.art);
      if (x.fehler && !(x.fehler === 'offen' && trotzdem)) { zustand.pmfehler = x.fehler; zeichneMitFokus('pmantwort'); const k = document.getElementById('pmfehler'); if (k) k.scrollIntoView({ block: 'nearest' }); return; }
      mitRueckweg('abgleich', () => liesPmEin(daten(), x.abgleich, x.gelesen, roh));
      zustand.roh2.pm = '';
      zustand.pmfehler = null;
      tun.zumGefundenen();
    },

    // ---------- Entwürfe ----------
    entwurfsdateienWaehlen: async (id = null) => { const l = await waehleDateien(); if (l.length) await tun.entwurfsdateien(l, id); },
    entwurfsdateien: async (dateien, id = null) => {
      const p = dienst.p;
      const [gelesen, punkte] = [[], []];
      for (const f of dateien) {
        if (f.size > MAX_ANHANG) { punkte.push({ stelle: f.name, text: T('gross-erlaubt-sind-10-mb', groesseAlsText(f.size)) }); continue; }
        try { gelesen.push({ name: f.name, medientyp: f.type, inhalt: new Uint8Array(await f.arrayBuffer()) }); } catch { punkte.push({ stelle: f.name, text: T('liess-sich-nicht-lesen') }); }
      }
      if (dienst.p !== p || (id && !eintragMit(p.daten, id))) return;
      if (gelesen.length) {
        const { ergebnis: l, zurueck } = mitRueckweg('varianten', () => gelesen.map((x) => legeEntwurfAn(p.daten, p.anhaenge, x, id)));
        zeichneMitFokus('bild-' + l[0].variante_id);
        hinweis(() => (l.length === 1 ? T('entwurf-dazu', N(eintragMit(p.daten, l[0].ansicht_id))) : T('n-entwuerfe-dazu', l.length)), zurueck);
      }
      if (punkte.length) await frage({ titel: T('zu-gross-fuer-hier'), text: T('zu-gross-satz'), punkte });
    },
    bestaetigeEntwurf: (id) => {
      const { ergebnis, zurueck } = mitRueckweg('varianten', () => bestaetigeEntwurf(daten(), id));
      if (!ergebnis) return;
      zeichneMitFokus('bild-' + id);
      hinweis(() => T('entwurf-ist-bestaetigt', N(eintragMit(daten(), daten().VARIANTE.find((v) => v.variante_id === id).ansicht_id))), zurueck);
    },

    // ---------- Kalenderdatei ----------
    kalenderWaehlen: async () => { const l = await waehleKalenderdateien(); if (l.length) await tun.liesKalender(l); },
    liesKalender: async (dateien) => {
      const p = dienst.p;
      const l = [...dateien];
      if (!l.length) return;
      const melde = (titel, text) => frage({ titel, text });
      const [termine, namen] = [[], []];
      let [unlesbar, fehler, fremd] = [0, '', ''];
      for (const f of l) {
        if (f.size > MAX_ANHANG) { fremd = f.name; fehler = 'gross'; continue; }
        const x = liesKalenderdatei(new Uint8Array(await f.arrayBuffer()));
        if (dienst.p !== p) return;
        if (x.fehler) { fehler = x.fehler; fremd = f.name; continue; }
        termine.push(...x.termine);
        unlesbar += x.unlesbar;
        namen.push(f.name);
      }
      if (fehler && !(namen.length && fehler === 'leer')) await (fehler === 'keinkalender' ? melde(T('keine-kalenderdatei'), T('keine-kalenderdatei-satz', fremd)) : fehler === 'gross' ? melde(T('die-datei-ist-zu-gross'), T('kalender-zu-gross', fremd)) : melde(fehler === 'leer' ? T('kalender-leer') : T('kalender-beschaedigt'), T('kalender-leer-satz')));
      if (!namen.length || dienst.p !== p) return;
      const liste = vergleicheKalender(p.daten, termine);
      zeigePm({ wo: 'kalender', kalender: { name: namen.join(', '), liste, unlesbar, suche: '', gewaehlt: new Set(liste.filter((t) => t.stand === 'geaendert').map((t) => t.nr)) } }, 'Termine');
    },
    // Nur der Knopf ändert sich. Die Liste bleibt stehen, wo sie ist.
    kalenderWahl: (nr, an) => { const k = zustand.pmseite.kalender; if (an) k.gewaehlt.add(nr); else k.gewaehlt.delete(nr); frischeKalender(k, tun); },
    kalenderSerie: (nummern, an) => { const k = zustand.pmseite.kalender; for (const nr of nummern) if (an) k.gewaehlt.add(nr); else k.gewaehlt.delete(nr); frischeKalender(k, tun); },
    kalenderUebernehmen: () => {
      const k = zustand.pmseite.kalender;
      if (!k.gewaehlt.size) return;
      const { ergebnis: n, zurueck } = mitRueckweg('kalender', () => uebernimmKalender(daten(), k.liste, k.gewaehlt, T('ohne-thema')));
      verlasse();
      Object.assign(zustand, { reiter: 'Termine', gesucht: null });
      zustand.filter.Termine = 'alle';
      zeichne();
      zumTitel();
      hinweis(() => T('kalender-uebernommen', n.neu, n.geaendert, n.abgesagt), zurueck);
    },
    kalenderNichts: () => { verlasse(); zustand.reiter = 'Termine'; zeichne(); zumTitel(); },

    // ---------- Planvorschlag ----------
    zumPmPlan: () => { zustand.pmfehler = null; zustand.nichtsDa = null; zeigePm(planDa(daten()) ? { wo: 'plan' } : { wo: 'uebergabe', art: 'plan' }, 'Plan'); },
    holePmPlan: async (wie) => {
      const p = dienst.p;
      const x = inSprache(() => ({ text: gibPmPlanAus(p.daten).text, datei: dateinamePm('plan'), sprache: sprache() }));
      aendere('abgleich');
      if (wie === 'datei') ladeHerunter(x.datei, new TextEncoder().encode(x.text), 'text/markdown');
      else if (!await kopiere(x.text, { still: true })) { await kopiere(x.text); if (dienst.p !== p) return; }
      if (dienst.p !== p || !zustand.pmseite) return;
      zeigePm({ wo: 'uebergabe', art: 'plan', datei: wie === 'datei' ? { name: x.datei, sprache: x.sprache } : null }, 'Plan');
      hinweis(() => (wie === 'datei' ? T('liegt-in-downloads', x.datei) : T('kopiert')));
    },
    liesPmPlan: (trotzdem = false) => {
      const roh = zustand.roh2.pm || '';
      const x = pruefePmPlan(daten(), roh);
      if (x.fehler && !(x.fehler === 'offen' && trotzdem)) { zustand.pmfehler = x.fehler; zeichneMitFokus('pmantwort'); const k = document.getElementById('pmfehler'); if (k) k.scrollIntoView({ block: 'nearest' }); return; }
      const { zurueck } = mitRueckweg('plan', () => liesPmPlanEin(daten(), x.runde, roh));
      zustand.roh2.pm = '';
      zustand.pmfehler = null;
      zeigePm({ wo: 'plan' }, 'Plan');
      hinweis(() => T('antwort-eingelesen'), () => { zustand.roh2.pm = roh; zurueck(); zeigePm({ wo: 'uebergabe', art: 'plan' }, 'Plan'); }, true);
    },
    nimmPmPlan: () => {
      const { ergebnis, zurueck } = mitRueckweg('plan', () => nimmPmPlan(daten()));
      if (!ergebnis) return;
      zustand.wahl.Plan = undefined;
      zeigePm({ wo: 'plan', teil: 'steht' }, 'Plan');
      const f = document.getElementById('weiterzumplan');
      if (f) f.focus({ preventScroll: true });
      hinweis(() => T('pmplan-uebernommen'), () => { zurueck(); zeigePm({ wo: 'plan' }, 'Plan'); });
    },
    verwirfPmPlan: () => { const { zurueck } = mitRueckweg('plan', () => verwirfPmPlan(daten())); zeigePm({ wo: 'uebergabe', art: 'plan', vorne: true }, 'Plan'); hinweis(() => T('der-vorschlag-ist'), () => { zurueck(); zeigePm({ wo: 'plan' }, 'Plan'); }); },

    // ---------- Durchgehen ----------
    fundteil: (teil) => seiteZu(teil),
    gleichesZeigen: () => { zustand.pmseite.gleiches = !zustand.pmseite.gleiches; zeichneMitFokus('gelesenezeigen'); },
    fundeDurchgehen: () => { const da = FUNDARTEN.filter((a) => funde(a).length); const offen = da.find((a) => funde(a).some((v) => !v.entschieden_am)); if (offen) return seiteZu(offen); verlasse(); return etappenVon(daten()).length ? tun.zeigeReiter('Plan') : tun.zumPmPlan(); },
    fundWeiter: () => { if (zustand.pmseite.teil === 'widerspruch') { const l = funde('widerspruch'); const n = l.findIndex((v, i) => i > (zustand.pmseite.nr || 0)); if (n >= 0) { zustand.pmseite.nr = n; zeichne(); return zumTitel(); } } return naechster(); },
    fundUebernehmen: (id, weg) => { const v = vorschlagMit(daten(), id); entscheide(id, () => (v.art === 'vorgabe' ? uebernimmVorgabe(daten(), id, weg || 'neu') : v.art === 'person' ? uebernimmPerson(daten(), id) : v.inhalt.ziel ? uebernimmGeaendert(daten(), id, typeof weg === 'number' ? weg : null) : uebernimm(daten(), id))); },
    alleUebernehmen: (wo) => zusammen('fund:alle', () => uebernimmAlle(daten(), kartenVon(wo)), wo === 'alle' ? 'allezurueck' : 'allezurueck-' + wo),
    alleZurueck: (wo) => { const s = letzterSammelschritt(kartenVon(wo)); if (!s) return; nimmAlleZurueck(daten(), s.karten, s.am); aendere('fund:alle'); zeichneMitFokus(wo === 'alle' ? 'alleuebernehmen' : 'alle-' + wo); hinweis(() => T('zurueckgenommen-2')); },
    // Eine Karte beim Abgleich mit allen Feldern darauf. was: ja, nein, frage oder zurueck
    fundkarte: (ids, was) => {
      const da = ids.map((id) => vorschlagMit(daten(), id));
      if (was === 'zurueck') { for (const v of [...da].reverse()) if (v.entschieden_am) nimmZurueck(daten(), v.vorschlag_id); aendere('fund:' + ids[0]); zeichneMitFokus('fundja-' + ids[0]); return hinweis(() => T('zurueckgenommen-2')); }
      const offen = da.filter((v) => !v.entschieden_am).map((v) => v.vorschlag_id);
      const jetzt = zeitstempel();
      zusammen('fund:' + ids[0], () => { let letzter = null; if (was === 'frage') { if (alsFrage(daten(), offen[0], jetzt, offen.slice(1))) letzter = vorschlagMit(daten(), offen[0]); } else for (const id of offen) if (was === 'ja' ? uebernimmGeaendert(daten(), id, null, jetzt) : verwirfVorschlag(daten(), id, jetzt)) letzter = vorschlagMit(daten(), id); return letzter; }, 'fundzurueck-' + ids[0]);
      if (was === 'frage') hinweis(() => T('steht-bei-noch-offen'), () => tun.fundkarte(ids, 'zurueck'));
    },
    fundVerwerfen: (id) => entscheide(id, () => verwirfVorschlag(daten(), id)),
    fundZurueck: (id) => {
      if (!nimmZurueck(daten(), id)) return;
      aendere('fund:' + id);
      const v = vorschlagMit(daten(), id);
      if (!zustand.pmseite || (zustand.pmseite.wo === 'gefunden' && zustand.pmseite.teil !== v.art)) { if (offenerAbgleich(daten()).art === 'stand') seiteZu(v.art); else tun.zumGefundenen(); }
      if (v.art === 'widerspruch' && zustand.pmseite.teil) { zustand.pmseite.nr = funde('widerspruch').indexOf(v); zeichne(); zumTitel(); } else zeichneMitFokus(document.getElementById('fundja-' + id) ? 'fundja-' + id : 'fundaendern-' + id);
      hinweis(() => T('zurueckgenommen-2'));
    },
    fundAendern: (id, von = null) => { zustand.pmseite.auf = id; zeichneMitFokus(id ? (vorschlagMit(daten(), id).art === 'vorgabe' ? 'fund-text' : 'fund-titel') : 'fundaendern-' + von); },
    fundGeaendert: (id, werte, nur) => {
      const v = vorschlagMit(daten(), id);
      if (nur === 'person') { aendereVorschlag(daten(), id, werte); aendere('fund:' + id); zustand.pmseite.auf = null; zeichneMitFokus('fundaendern-' + id); return; }
      entscheide(id, () => { aendereVorschlag(daten(), id, werte); return v.art === 'vorgabe' ? uebernimmVorgabe(daten(), id, 'neu') : uebernimm(daten(), id); });
    },
    fundKlaeren: (id, wahl, text = '') => entscheide(id, () => klaereWiderspruch(daten(), id, wahl, text)),
    fundBeides: (id) => entscheide(id, () => beidesStimmt(daten(), id)),
    fundAlsFrage: (id) => entscheide(id, () => alsFrage(daten(), id), { meldung: () => T('steht-bei-noch-offen') }),
    fundDasselbe: (id, ja) => { if (ja) entscheide(id, () => istDasselbe(daten(), id, true)); else { istDasselbe(daten(), id, false); aendere('fund:' + id); zeichneMitFokus('fundja-' + id); } },
    fundPerson: (id, name) => entscheide(id, () => klaerePerson(daten(), id, name)),
    fundPersonAnders: async (id) => {
      const p = dienst.p;
      const name = await eingabe({ titel: T('wer-ist-name', vorschlagMit(daten(), id).titel), feld: T('vor-und-nachname'), knopfText: T('eintragen'), zeile: true, pruefe: (x) => (x.trim() ? null : T('schreib-zuerst-namen')) });
      if (dienst.p !== p) return;
      if (name === null) { const f = document.getElementById('person-anders-' + id); if (f) f.focus(); return; }
      tun.fundPerson(id, name.trim());
    },
    fundPersonDazu: async () => {
      const p = dienst.p;
      const name = await eingabe({ titel: T('wer-gehoert-dazu'), feld: T('vor-und-nachname'), knopfText: T('hinzufuegen'), zeile: true, pruefe: (x) => (!x.trim() ? T('schreib-zuerst-namen') : personHeisst(daten(), x) ? T('gibt-es-schon', x.trim()) : null) });
      if (dienst.p !== p) return;
      if (name === null) { const f = document.getElementById('persondazu'); if (f) f.focus(); return; }
      const { zurueck } = mitRueckweg('person:neu', () => neuePerson(daten(), name));
      zeichneMitFokus('persondazu');
      hinweis(() => T('person-eingetragen', name.trim()), zurueck);
    },
    // „Stimmt, weiter“ bestätigt alle Personen auf dieser Seite, die nicht verworfen sind.
    personenStimmen: () => {
      const offen = funde('person').filter((v) => !v.entschieden_am && !v.inhalt.unklar);
      if (offen.length) mitRueckweg('fund:personen', () => { for (const v of offen) uebernimmPerson(daten(), v.vorschlag_id); });
      naechster();
    },
  };
  // Beim Sperren und beim Verlassen ist die Seite sofort leer. Ein Klick oder ein Schritt, der dann noch kommt, tut nichts mehr.
  return Object.fromEntries(Object.entries(aktionen).map(([name, tu]) => [name, (...werte) => (!dienst.p || (BRAUCHT_SEITE.includes(name) && !zustand.pmseite) ? undefined : tu(...werte))]));
}
