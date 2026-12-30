// Was der Nutzer in „Entwürfe“, „Plan“ und „Tests“ tun kann.
import { istPm, bautKi } from './logik/projekt.mjs';
import { gibPmPlanFrei } from './logik/pmvorschlag.mjs';
import { N, T } from './logik/sprache.mjs';
import { formular, frage, mehrzahl } from './anzeige/bau.mjs';
import { kopiereTestbilder } from './logik/testbilder.mjs';
import { nachOben } from './anzeige/geruest.mjs';
import { merkeAntwort } from './logik/verlauf.mjs';
import { aenderungssatz } from './anzeige/entwuerfe.mjs';
import { wasSatz } from './anzeige/aenderungen.mjs';
import { eintraegeVon, eintragMit, neuerEintrag } from './logik/eintraege.mjs';
import { oeffnePaarWieder } from './logik/paar.mjs';
import { testImPrompt, wartendeRunde } from './logik/rueckgabe.mjs';
import { allesGetestet, fehlerZuTest, nimmGruppeAb, ordneEtappen, schliesseWieder, testkreis } from './logik/schleife.mjs';
import { nachGruppen } from './logik/pruefgruppen.mjs';
import { aufgabeAusPruefung, merkeFolge, neueFolge, trageErgebnisEin } from './logik/testschritt.mjs';
import { DEIN_TEST, ERGEBNISWORT, TECHNIK, abnahmeGrund, aenderungZuTest, beginneNaechste, bestaetigeEntwuerfe, ersetzeBild, ergebnisVon, etappeDerAenderung, etappeGesperrt, etappenName, etappenVon, gibPlanFrei, holeVariante, laufendeEtappe, naechsteEtappe, neueVariante, neuerTest, neuesErgebnis, nimmAb, oeffneEtappeWieder, schnellgruppe, setzeSchritt, testGesperrt, testsVon, uebernimmBericht, deutePlan, uebernimmPlan, variantenVon, verschiebeEtappe, verwirfVariante } from './logik/plan.mjs';

export function planaktionen({ zustand, dienst, tun, aendere, mitRueckweg, zeichne, zeichneMitFokus, frische, hinweis, kopiere, waehleBildDateien, pruefeBilder, zeigeBildGross }) {
  const daten = () => dienst.p.daten;
  const titel = (id) => T('zeichen', N(eintragMit(daten(), id)));
  const fokus = (id) => { const f = document.getElementById(id); if (f) f.focus(); };

  const mitTestbildern = (testId, e) => { if (e) kopiereTestbilder(daten(), dienst.p.anhaenge, testId, e.eintrag_id); return e; };

  const rolleZu = (id) => { const k = document.getElementById(id); if (k) k.scrollIntoView({ block: 'nearest' }); };

  // Leert das Feld und liefert, was darin stand.
  const nimmFeld = (id) => { const f = document.getElementById(id); const text = f ? f.value.trim() : ''; if (f) f.value = ''; return text; };

  const wuensche = () => zustand.uebergabe.bildwunsch || {};
  const setzeWunsch = (id, w) => { const alle = { ...wuensche() }; if (w) alle[id] = w; else delete alle[id]; zustand.uebergabe.bildwunsch = alle; tun.uebergabeSichern(); };

  const legeAn = (art, reiter, name, zusatz = {}) => {
    const da = eintraegeVon(daten(), art).find((e) => N(e).toLowerCase() === String(name).trim().replace(/\s+/g, ' ').toLowerCase());
    zustand.namensfeld = false;
    if (da) { zustand.wahl[reiter] = da.eintrag_id; zeichne(); hinweis(() => T('gibt-es-schon', N(da))); return null; }
    const e = neuerEintrag(daten(), art, name, { oben: false, zusatz });
    if (art === 'etappe') { if (istPm(daten())) gibPmPlanFrei(daten()); else beginneNaechste(daten()); }
    aendere('eintrag:' + e.eintrag_id);
    zustand.wahl[reiter] = e.eintrag_id;
    return e;
  };

  return {
    bearbeite: (id) => { const alt = zustand.bearbeitet; zustand.bearbeitet = id; zeichneMitFokus(); fokus(id ? 'titel-' + id : document.getElementById('bearbeiten-' + alt) ? 'bearbeiten-' + alt : 'bearbeiten'); },
    setzeRoh: (was, text) => { zustand.roh2[was] = text; frische(); },


    // ---------- Entwürfe ----------
    neueAnsicht: (name) => { zustand.stufe = { ...zustand.stufe, 'Entwürfe': null }; if (legeAn('ansicht', 'Entwürfe', name)) { zeichne(); fokus('hinzufuegen'); } },
    neueVarianten: async (id, dateien) => {
      const p = dienst.p;
      const { gut, melde, ausZip, uebergangen } = await pruefeBilder([...dateien]);
      // Eine ZIP mit mehreren Bildern gehört zu mehreren Seiten. Dann fragt die App nach den Namen.
      if (ausZip > 1) return tun.bilderDazu(dateien);
      const gelesen = [];
      for (const f of gut) gelesen.push({ name: f.name, medientyp: f.type, inhalt: new Uint8Array(await f.arrayBuffer()) });
      if (dienst.p !== p || !eintragMit(p.daten, id)) return;
      if (gelesen.length) {
        const { zurueck } = mitRueckweg('varianten:' + id, () => { for (const b of gelesen) neueVariante(p.daten, p.anhaenge, id, b).herkunft = 'selbst'; return true; });
        zeichneMitFokus();
        hinweis(() => (gelesen.length === 1 ? T('das-bild-ist-gespeichert') : T('bilder-sind-gespeichert', gelesen.length)) + (uebergangen ? ' ' + uebergangen() : ''), zurueck);
      } else if (uebergangen) hinweis(() => uebergangen());
      await melde();
    },
    variantenWaehlen: async (id) => { const f = await waehleBildDateien(); if (f.length) await tun.neueVarianten(id, f); },
    alleSeiten: () => { zustand.wahl['Entwürfe'] = null; zustand.ablage = null; tun.stufe2('Entwürfe', null); },
    verwirfVariante: (id) => {
      const v = daten().VARIANTE.find((x) => x.variante_id === id);
      // Ein Feld dafür hat die Datei nicht. Deshalb merkt es sich der Browser.
      if (v.gewaehlt) { zustand.uebergabe.bestaetigt = { ...zustand.uebergabe.bestaetigt, [id]: true }; tun.uebergabeSichern(); }
      const { zurueck } = mitRueckweg('varianten:' + v.ansicht_id, () => verwirfVariante(daten(), id));
      zeichne();
      const naechste = variantenVon(daten(), v.ansicht_id)[0];
      fokus(naechste ? 'bild-' + naechste.variante_id : zustand.wahl['Entwürfe'] ? 'bildwahl' : 'leer-' + v.ansicht_id);
      hinweis(() => T(istPm(daten()) ? 'datei-verworfen' : 'bild-verworfen', N(eintragMit(daten(), v.ansicht_id))), zurueck);
    },
    holeVariante: (id) => {
      const v = daten().VARIANTE.find((x) => x.variante_id === id);
      const { ergebnis, zurueck } = mitRueckweg('varianten:' + v.ansicht_id, () => holeVariante(daten(), id, undefined, !!(zustand.uebergabe.bestaetigt || {})[id]));
      if (!ergebnis) return;
      zeichne();
      fokus('bild-' + id);
      const allein = variantenVon(daten(), v.ansicht_id).length === 1;
      hinweis(() => (istPm(daten()) ? T('datei-wieder-da') : ergebnis === 'offen' && allein ? T('bild-wieder-da-bestaetigen') : T('bild-ist-wieder-da')), zurueck);
    },
    // Ein Bild ändern lassen: Der Wunsch bleibt stehen, bis das neue Bild da ist oder das alte bleiben soll.
    bildAendern: (id) => { const alt = wuensche()[id]; setzeWunsch(id, { ...alt, text: alt ? alt.text : '', stand: 'auf' }); zeichne(); fokus('wunsch-' + id); },
    bildwunschText: (id, text) => setzeWunsch(id, { ...wuensche()[id], text, stand: 'auf' }),
    bildwunschWeg: (id) => { const alt = wuensche()[id]; setzeWunsch(id, null); const v = daten().VARIANTE.find((x) => x.variante_id === id); if (alt && alt.war && v && variantenVon(daten(), v.ansicht_id).length === 1) { v.gewaehlt = true; daten().PROJEKT[0].entwuerfe_am = alt.war.am; aendere('varianten:' + v.ansicht_id); } zeichne(); fokus('aendern-' + id); if (alt && alt.text.trim()) hinweis(() => T('altes-bild-bleibt'), () => { setzeWunsch(id, alt); if (alt.war && v) { v.gewaehlt = false; daten().PROJEKT[0].entwuerfe_am = null; aendere('varianten:' + v.ansicht_id); } zeichne(); }); },
    bildSatz: async (id, nochmal = false) => {
      const p = dienst.p;
      const w = wuensche()[id];
      const v = p.daten.VARIANTE.find((x) => x.variante_id === id);
      if (!w || !w.text.trim()) return fokus('wunsch-' + id);
      const gut = await kopiere(aenderungssatz(N(eintragMit(p.daten, v.ansicht_id)), w.text));
      if (dienst.p !== p || nochmal) return null;
      // Ist ein neues Bild bestellt, gilt das alte nicht mehr als bestätigt. Behält der Nutzer es, gilt wieder, was vorher galt.
      setzeWunsch(id, { ...w, stand: 'warte', selbst: !gut, war: w.war || (v.gewaehlt ? { am: p.daten.PROJEKT[0].entwuerfe_am } : null) });
      if (v.gewaehlt) { v.gewaehlt = false; p.daten.PROJEKT[0].entwuerfe_am = null; aendere('varianten:' + v.ansicht_id); }
      zeichne();
      return fokus('bild-' + id);
    },
    ersetzeBild: async (id, dateien) => {
      const p = dienst.p;
      const { gut, melde, ausZip, uebergangen } = await pruefeBilder([...dateien]);
      if (ausZip > 1) return tun.bilderDazu(dateien);
      const gelesen = [];
      for (const f of gut) gelesen.push({ name: f.name, medientyp: f.type, inhalt: new Uint8Array(await f.arrayBuffer()) });
      if (dienst.p !== p) return;
      const alt = p.daten.VARIANTE.find((x) => x.variante_id === id);
      if (gelesen.length && alt && !alt.verworfen_am) {
        const wunsch = wuensche()[id];
        if (alt.gewaehlt || (wunsch && wunsch.war)) zustand.uebergabe.bestaetigt = { ...zustand.uebergabe.bestaetigt, [id]: true };
        const { ergebnis: neu, zurueck } = mitRueckweg('varianten:' + alt.ansicht_id, () => {
          const erstes = ersetzeBild(p.daten, p.anhaenge, id, gelesen[0]);
          // Kamen mehrere, entscheidet der Nutzer, welches bleibt.
          const alle = [erstes, ...gelesen.slice(1).map((b) => Object.assign(neueVariante(p.daten, p.anhaenge, alt.ansicht_id, b), { herkunft: 'KI-Chat' }))];
          return alle.map((v) => v.variante_id);
        });
        const { chat } = zustand.uebergabe;
        if (chat && zustand.uebergabe.ort !== 'pc') chat.gezeichnet = [...(chat.gezeichnet || []), ...neu];
        setzeWunsch(id, null);
        zeichne();
        fokus('bild-' + neu[0]);
        hinweis(() => T('neues-bild-ist-da') + (uebergangen ? ' ' + uebergangen() : ''), () => { setzeWunsch(id, wunsch); zurueck(); }, true);
      } else if (uebergangen) hinweis(() => uebergangen());
      await melde();
    },
    ersatzWaehlen: async (id) => { const f = await waehleBildDateien(); if (f.length) await tun.ersetzeBild(id, f); },
    bestaetigeEntwuerfe: () => {
      const { ergebnis, zurueck } = mitRueckweg('varianten', () => bestaetigeEntwuerfe(daten()));
      if (!ergebnis) return;
      tun.nachDenEntwuerfen();
      hinweis(() => T('entwuerfe-sind-bestaetigt'), () => { zurueck(); tun.zeigeReiter('Entwürfe'); });
    },
    zeigeBild: (a, name = a.name) => zeigeBildGross(name, dienst.p.anhaenge.get(a.anhang_id), a.medientyp),

    // ---------- Plan ----------
    neueEtappe: async () => {
      const p = dienst.p;
      const zurueck = document.activeElement && document.activeElement.id;
      const x = await formular({ titel: T('etappe-hinzufuegen-titel'), knopfText: T('hinzufuegen'), fehlt: T('etappe-braucht-namen'), nachsatz: !bautKi(p.daten) ? '' : T('ki-kennt-neue-etappe-nicht'),
        felder: [{ id: 'name', name: T('name'), platz: T('zum-beispiel-beitraege') }, { id: 'inhalt', name: T('inhalt'), platz: T('was-entsteht-in-dieser'), hoch: true }, { id: 'fertig', name: T('fertig-wenn-kurz'), platz: T('ein-satz-den-du-pruefen'), hoch: true }] });
      if (dienst.p !== p) return;
      if (!x) { fokus(zurueck); return; }
      const e = legeAn('etappe', 'Plan', x.name, { herkunft: 'nutzer', inhalt: x.inhalt.trim() || null, fertig_wenn: x.fertig.trim() || null });
      if (e) { zeichne(); fokus('gruppenknopf-' + e.eintrag_id); }
    },
    oeffneEtappe: (id, hin) => {
      const war = zustand.wahl.Plan;
      Object.assign(zustand, { ablage: null, bearbeitet: null, gesucht: null });
      zustand.wahl.Plan = id;
      zeichneMitFokus();
      if (!hin) fokus('gruppenknopf-' + (id || war)); else rolleZu('gruppe-' + id);
    },
    setzeSchritt: (id, feld, an) => { if (setzeSchritt(daten(), id, feld, an)) { aendere(feld + ':' + id); zeichneMitFokus(); } },
    gibPlanFrei: () => {
      const { zurueck } = mitRueckweg('plan', () => gibPlanFrei(daten()));
      const e = naechsteEtappe(daten());
      if (e) zustand.wahl.Plan = e.eintrag_id;
      zeichne();
      if (e) fokus('gruppenknopf-' + e.eintrag_id);
      hinweis(() => e ? T('der-plan-ist-freigegeben', N(e)) : T('der-plan-ist-freigegeben-2'), zurueck);
    },
    // Schnellmodus: alle Etappen zusammen, entweder alle oder keine. Danach folgt der Abschluss wie nach der letzten Etappe.
    nimmAlleAb: () => {
      const { ergebnis: weg, zurueck } = mitRueckweg('plan', () => { const x = nimmGruppeAb(daten()); if (x) { ordneEtappen(daten()); if (schliesseWieder(daten())) tun.meldeAbschluss(); } return x; });
      if (!weg) return;
      const stufe = { ...zustand.stufe };
      Object.assign(zustand, { auswahl: '', wunschKommt: false, testlauf: null });
      const e = naechsteEtappe(daten());
      if (e) zustand.wahl.Plan = e.eintrag_id;
      zeichne();
      tun.zurSchleife();
      hinweis(() => T('alle-abgenommen-sichere', weg.length), () => { Object.assign(zustand, { reiter: 'Plan', stufe }); zurueck(); });
    },
    nimmAb: async (id) => {
      const p = dienst.p;
      // Fehlt nur noch eine Antwort der KI, sperrt das nicht. Gefragt wird aber.
      if (bautKi(p.daten) && wartendeRunde(p.daten, id) && !abnahmeGrund(p.daten, id)
        && (!await frage({ titel: T('trotzdem-abnehmen-frage'), text: T('ki-hat-nicht-geantwortet'), knoepfe: [{ text: T('trotzdem-abnehmen'), wert: true }, { text: T('abbrechen'), wert: null, klasse: 'blau' }] }) || dienst.p !== p)) return;
      // Wer im Schnellmodus einzeln abnimmt, bleibt im Plan. Dort stehen die übrigen Etappen.
      const einzeln = schnellgruppe(daten()).length > 1;
      const { ergebnis: gut, zurueck } = mitRueckweg('plan', () => { const neu = nimmAb(daten(), id); if (neu) { ordneEtappen(daten()); if (schliesseWieder(daten())) tun.meldeAbschluss(); } return neu; });
      if (!gut) return;
      Object.assign(zustand, { auswahl: '', wunschKommt: false });
      const e = naechsteEtappe(daten());
      if (e) zustand.wahl.Plan = e.eintrag_id;
      zeichne();
      // Mit KI geht es sofort weiter: der Prompt für die nächste Etappe, Gesammeltes oder der Abschluss.
      const stufe = { ...zustand.stufe };
      if (bautKi(daten()) && !einzeln) tun.zurSchleife(); else fokus('gruppenknopf-' + (e ? e.eintrag_id : id));
      hinweis(() => T('ist-abgenommen-sichere', titel(id)), () => { zustand.wahl.Plan = id; Object.assign(zustand, { reiter: 'Plan', stufe }); zurueck(); });
    },
    oeffneEtappeWieder: async (id) => {
      const p = dienst.p;
      const e = eintragMit(p.daten, id);
      if (!await frage({ titel: T('etappe-wieder-frage', etappenName(p.daten, e)), text: [T('etappe-wieder-text'), ...(p.daten.PROJEKT[0].abgenommen_am ? [T('etappe-wieder-ganzes')] : [])], knoepfe: [{ text: T('etappe-wieder-oeffnen'), wert: true, klasse: 'blau' }, { text: T('abbrechen'), wert: null }] }) || dienst.p !== p) return;
      const { ergebnis: gut, zurueck } = mitRueckweg('plan', () => { const neu = oeffneEtappeWieder(p.daten, id); if (neu) ordneEtappen(p.daten); return neu; });
      if (!gut) return;
      zeichneMitFokus('gruppenknopf-' + id);
      hinweis(() => T('etappe-ist-offen', titel(id)), zurueck);
    },
    // art: welcher Pfeil gedrückt wurde, damit der Fokus dort bleibt
    verschiebeEtappe: (id, zielId, art) => {
      const { ergebnis: gut, zurueck } = mitRueckweg('plan', () => verschiebeEtappe(daten(), id, zielId));
      if (!gut) return;
      zeichne();
      const k = art && document.getElementById(art + id);
      if (k && !k.matches('.gesperrt')) k.focus(); else fokus('rand-' + id);
      hinweis(() => T('etappe-steht-auf', N(eintragMit(daten(), id)), etappenVon(daten()).indexOf(eintragMit(daten(), id)) + 1), zurueck);
    },
    // Übernehmen und freigeben ist ein Schritt. Offene wichtige Fragen halten nicht auf, werden aber genannt.
    nimmPlan: async () => {
      const p = dienst.p;
      const roh = zustand.roh2.plan;
      const wichtig = deutePlan(daten(), roh).fragen.filter((f) => !f.schon && (f.wichtig || f.einwand)).length;
      if (wichtig) {
        const wahl = await frage({ titel: wichtig === 1 ? T('eine-frage-kann-den-plan') : T('fragen-koennen-den-plan', wichtig), text: T('beantworte-sie-am-besten'), knoepfe: [{ text: T('fragen-ansehen'), wert: 'fragen', klasse: 'blau' }, { text: T('trotzdem-uebernehmen'), wert: 'los' }, { text: T('abbrechen'), wert: null }] });
        if (dienst.p !== p || !wahl) return;
        if (wahl === 'fragen') { tun.nimmPlanfragen(); return; }
      }
      const { ergebnis: q, zurueck } = mitRueckweg('plan', () => { const x = uebernimmPlan(daten(), roh); if (x && x.zahl) gibPlanFrei(daten()); if (x) merkeAntwort(daten(), x.zahl ? 'Entschieden' : 'Geändert', 'Plan', { text: x.zahl ? 'Damit ist der Plan freigegeben.' : null }); return x; });
      if (!q) return;
      Object.assign(zustand, { bearbeitet: null, planAuf: false, stufe: { ...zustand.stufe, Plan: 'steht' } });
      zustand.roh2.plan = '';
      tun.uebergabeVonVorn('plan');
      const e = naechsteEtappe(daten()) || etappenVon(daten())[0];
      if (e) zustand.wahl.Plan = e.eintrag_id;
      zeichne();
      // Oben steht, was jetzt zu tun ist.
      nachOben();
      const weiter = document.getElementById('weiterbauen') || document.getElementById('naechsterknopf');
      if (weiter) weiter.focus({ preventScroll: true });
      hinweis(() => T('der-plan-ist-uebernommen', q.neueFragen ? T('noch-offen-2', mehrzahl(q.neueFragen, T('frage-ist'), T('fragen-sind'))) : ''), () => { zustand.roh2.plan = roh; zustand.planAuf = true; zustand.stufe = { ...zustand.stufe, Plan: 'ki' }; tun.uebergabeWeiter('plan', 3); zurueck(); });
    },

    // ---------- Tests ----------
    zeigeTests: (etappeId, testId = null) => {
      Object.assign(zustand, { reiter: 'Tests', ablage: null, bearbeitet: null, stufe: { ...zustand.stufe, Tests: null }, gesucht: null, fragenOffen: false, namensfeld: false, gruppen: { ...zustand.gruppen, ['tests-' + etappeId]: true } });
      if (istPm(daten())) { zustand.wahl.Tests = 'gruppen'; if (testId) { tun.zeigeEintrag(testId); return; } zeichne(); fokus('listentitel'); return; }
      if (testId) { zustand.testAuf = testId; delete zustand.gruppen['technik-' + etappeId]; }
      zustand.wahl.Tests = etappeId;
      zeichne();
      fokus('gruppenknopf-tests-' + etappeId);
      rolleZu('gruppe-tests-' + etappeId);
    },
    testUm: (id) => { const war = zustand.testAuf; Object.assign(zustand, { testAuf: id, istOffen: null, gesucht: null, bearbeitet: null }); zeichne(); fokus('testauf-' + (id || war)); if (!id && !document.activeElement.id) fokus('punkttitel'); },
    // „Später“ lässt den Test offen und geht zum nächsten offenen Test derselben Etappe.
    testSpaeter: (id) => {
      const d = daten();
      const t = eintragMit(d, id);
      const z = d.TEST.find((x) => x.eintrag_id === id);
      const alle = istPm(d) ? nachGruppen(d).find((g) => g.tests.includes(t)).tests : z.etappe_id ? testsVon(d, z.etappe_id, z.bereich) : [t];
      const n = alle.indexOf(t);
      const weiter = [...alle.slice(n + 1), ...alle.slice(0, n)].find((x) => !ergebnisVon(d, x.eintrag_id));
      Object.assign(zustand, { testAuf: weiter ? weiter.eintrag_id : null, istOffen: null, gesucht: null, bearbeitet: null });
      zeichne();
      fokus('testauf-' + (weiter ? weiter.eintrag_id : id));
    },
    technikTesten: (id) => { zustand.wahl.Tests = id; tun.stufe2('Tests', 'test'); },
    eigenerTest: async (etappeId) => {
      const p = dienst.p;
      const anEtappe = eintragMit(p.daten, etappeId).art === 'etappe';
      const x = await formular({ titel: T('eigener-test'), knopfText: T('hinzufuegen'), fehlt: T('test-braucht-namen'),
        felder: [{ id: 'name', name: T('was-soll-geprueft-werden'), platz: T('zum-beispiel-drucken') }, { id: 'vorgehen', name: T('testablauf-das-machst-du'), platz: T('schritt-fuer-schritt'), hoch: true }, { id: 'erwartet', name: T('soll-das-muss-passieren'), hoch: true }, { id: 'bereich', name: T('wer-testet'), wahl: [[DEIN_TEST, T('dein-test')], [TECHNIK, T('technik-die-ki')]] }] });
      if (dienst.p !== p) return;
      if (!x) { fokus(anEtappe ? 'testdazu-' + etappeId : 'testdazu'); return; }
      const e = neuerTest(p.daten, etappeId, x.name.trim(), { bereich: x.bereich, vorgehen: x.vorgehen.trim() || null, erwartet: x.erwartet.trim() || null });
      if (!e) return;
      aendere('eintrag:' + e.eintrag_id);
      // An einer Änderung oder Aufgabe klappt sein Kärtchen auf.
      if (!anEtappe) { tun.kaertchenUm(e.eintrag_id); return; }
      Object.assign(zustand, { testAuf: e.eintrag_id, gruppen: { ...zustand.gruppen, ['tests-' + etappeId]: true } });
      if (x.bereich === TECHNIK) zustand.gruppen['technik-' + etappeId] = true;
      zeichne();
      fokus('testauf-' + e.eintrag_id);
      rolleZu('karte-' + e.eintrag_id);
    },
    // Führt zum leeren Feld „Ist“ eines nicht bestandenen Tests.
    zumIst: (etappeId, id) => { tun.zeigeTests(etappeId, id); tun.istAuf(id, true); const f = document.getElementById('istfeld'); if (f) f.scrollIntoView({ block: 'center' }); },
    testDazu: (id) => tun.eigenerTest(id),
    // text: der Ist-Zustand zu „Nicht bestanden“. Ohne ihn wird nichts eingetragen.
    // Was schon im Feld für den Verlauf steht, kommt als Anfang in „Das ist passiert“.
    nichtBestanden: (id) => {
      tun.setzeIstArt(id, false);
      const getippt = (zustand.meldungstext || {})[id] ? '' : nimmFeld('schritt-' + id);
      if (getippt) zustand.meldungstext = { ...zustand.meldungstext, [id]: getippt };
      tun.istAuf(id);
    },
    setzeErgebnis: async (id, ergebnis, text = '') => {
      const p = dienst.p;
      if (testGesperrt(p.daten, id)) return;
      if (ergebnis === 'nicht' && !text.trim()) { tun.istFehlt(); return; }
      // Was schon im Feld für den Verlauf steht, gehört zu diesem Ergebnis.
      const notiz = ergebnis === 'nicht' ? text.trim() : nimmFeld('schritt-' + id);
      const getippt = (zustand.meldungstext || {})[id];
      const getippteBilder = (zustand.istbilder || {})[id];
      const bilder = ergebnis === 'nicht' ? tun.istbilderFuer(id) : [];
      const aendern = tun.aendertIst(id);
      const { ergebnis: { nurText, neu, archiviert, wiederAuf }, zurueck: nimmZurueck } = mitRueckweg('ergebnis:' + id, () => trageErgebnisEin(daten(), p.anhaenge, id, ergebnis, notiz, bilder, undefined, aendern));
      const nochImPrompt = ergebnis === 'mit Mangel' && testImPrompt(p.daten, id);
      const zurueck = () => { tun.merkeIstArt(id, aendern); if (getippteBilder) zustand.istbilder = { ...zustand.istbilder, [id]: getippteBilder }; if (getippt) zustand.meldungstext = { ...zustand.meldungstext, [id]: getippt }; nimmZurueck(); };
      if (zustand.meldungstext) delete zustand.meldungstext[id];
      tun.vergissIstbilder(id);
      tun.vergissIstArt(id);
      zustand.istOffen = null;
      delete zustand.verlauf[id];
      // Die Karte bleibt offen, damit nichts unter der Hand wegspringt.
      if (zustand.reiter === 'Tests') zustand.testAuf = id;
      const nochOffen = () => { const x = ergebnis === 'bestanden' && aenderungZuTest(daten(), id); return !!x && !x.erledigt && !x.verworfen; };
      zeichneMitFokus();
      // War das der letzte offene Test der laufenden Etappe, geht es nach oben zu „Als Nächstes“.
      const zuletzt = () => { const e = laufendeEtappe(daten()); const kreis = e ? testkreis(daten(), e.eintrag_id) : []; if (nurText || !e || zustand.reiter !== 'Tests' || !kreis.includes(daten().TEST.find((x) => x.eintrag_id === id).etappe_id) || !kreis.every((x) => allesGetestet(daten(), x)) || !document.getElementById('naechsterknopf')) return false; nachOben(); document.getElementById('naechsterknopf').focus({ preventScroll: true }); return true; };
      if (!zuletzt() && ergebnis === 'nicht') fokus('fehl-' + id);
      if (neu) tun.meldeFolge(id, neu, zurueck);
      else hinweis(() => titel(id) + ': ' + ERGEBNISWORT[ergebnis] + '.' + (archiviert ? ' ' + T('ist-geprueft-archiv', N(archiviert)) : ergebnis === 'nicht' ? '' : notiz ? T('dein-text-steht-im-verlauf') : nochOffen() ? T('aenderung-noch-offen') : '') + (nochImPrompt ? ' ' + T('noch-im-prompt') : ''), zurueck);
      if (wiederAuf && await tun.fragWiederAuf(id, wiederAuf, zurueck) && !zuletzt()) fokus('fehl-' + id);
    },
    // Aus „Nicht bestanden“ ist eine Änderung geworden. „Rückgängig“ nimmt beides zurück.
    meldeFolge: (id, e, zurueck) => hinweis(() => N(eintragMit(daten(), id)) + ': ' + T('nicht-bestanden') + '. ' + T('dazu-neue-aenderung'), zurueck, false, false, () => tun.zeigeAusTest(id, e.eintrag_id)),
    // Zu einer Änderung oder Aufgabe, und mit „Zurück“ im Browser wieder zum Test
    zeigeAusTest: (testId, id) => { Object.assign(zustand, { testAuf: testId, testrueck: testId }); tun.zeigeEintrag(id); },
    // Was zu diesem Test gehört, war schon erledigt. Liefert true, wenn es jetzt wieder offen ist.
    fragWiederAuf: async (id, e, zurueck) => {
      const p = dienst.p;
      if (!await frage({ titel: T('wieder-oeffnen'), text: T('ist-schon-erledigt-aber', N(e)), knoepfe: [{ text: T('ja-wieder-oeffnen'), wert: true, klasse: 'blau' }, { text: T('nein'), wert: null }] }) || dienst.p !== p || !eintragMit(p.daten, e.eintrag_id)) return false;
      mitRueckweg('status:' + e.eintrag_id, () => { const neu = oeffnePaarWieder(p.daten, e.eintrag_id); merkeFolge(p.daten, id, e.eintrag_id); ordneEtappen(p.daten); return neu; });
      zeichneMitFokus();
      // Nimmt Ergebnis und Wiederöffnen gemeinsam zurück.
      hinweis(() => T('ist-wieder-offen-2', N(e)), zurueck);
      return true;
    },
    nurMehrfach: (an) => { zustand.nurMehrfach = an; zeichneMitFokus(); },
    // Zeigt auch die früheren Versuche. Der Cursor kommt zum ersten, der neu dasteht.
    verlaufAlle: (id) => { const n = document.querySelectorAll('#verlauf-' + id + ' > li').length; zustand.verlauf[id] = true; zeichneMitFokus(); const z = document.querySelectorAll('#verlauf-' + id + ' > li')[n - 1]; if (z) z.focus(); },
    schrittDazu: (id, text) => { nimmFeld('schritt-' + id); neuesErgebnis(daten(), id, null, text); aendere('ergebnis:' + id); zeichne(); fokus('schritt-' + id); },
    testAlsAenderung: (id) => {
      const stelle = tun.merkeStelle();
      const { ergebnis: e, zurueck } = mitRueckweg('eintrag:' + id, () => neueFolge(daten(), dienst.p.anhaenge, id));
      tun.oeffneNeu(e, { test: id });
      hinweis(() => T('steht-jetzt-unter-2', N(e)) + (!bautKi(daten()) ? '' : etappeDerAenderung(daten(), e) ? T('geht-von-selbst-mit') : T('dort-paket-holen')), () => { stelle(); zustand.testAuf = id; zurueck(); tun.zumTestZurueck(id); });
    },
    testAlsAufgabe: (id) => {
      const stelle = tun.merkeStelle();
      const { ergebnis: e, zurueck } = mitRueckweg('eintrag:' + id, () => aufgabeAusPruefung(daten(), dienst.p.anhaenge, id));
      if (!e) return;
      tun.oeffneNeu(e, { test: id, feld: 'werwahl' });
      hinweis(() => T('steht-jetzt-unter-aufgaben', N(e)), () => { stelle(); zustand.testAuf = id; zurueck(); tun.zumTestZurueck(id); });
    },
    // An einem Test einer abgenommenen Etappe. Was passiert ist, weiß nur der Nutzer. Bilder kommen nur mit, wenn der Test jetzt noch „Nicht bestanden“ ist.
    fehlerMelden: (id) => {
      const stelle = tun.merkeStelle();
      const { ergebnis: e, zurueck } = mitRueckweg('eintrag:' + id, () => { const nochNicht = ergebnisVon(daten(), id) === 'nicht'; const e = fehlerZuTest(daten(), id); return nochNicht ? mitTestbildern(id, e) : e; });
      if (!e) return;
      tun.oeffneNeu(e, { feld: 'feld-ist', test: id });
      hinweis(() => T('eingetragen-kurz') + ' ' + wasSatz(daten(), 'fehler'), () => { stelle(); zustand.testAuf = id; zurueck(); tun.zumTestZurueck(id); });
    },
    nimmBericht: (etappeId) => {
      const roh = zustand.roh2.bericht;
      if (etappeGesperrt(daten(), etappeId)) return;
      const { ergebnis: n, zurueck } = mitRueckweg('bericht:' + etappeId, () => { const x = uebernimmBericht(daten(), roh, etappeId); if (x) merkeAntwort(daten(), 'Geändert', 'Testbericht', { eintrag_id: etappeId, text: '„' + eintragMit(daten(), etappeId).titel + '“' }); return x; });
      if (!n) return;
      zustand.roh2.bericht = '';
      zustand.stufe = { ...zustand.stufe, Tests: null };
      tun.uebergabeVonVorn('test:' + etappeId);
      zeichne();
      fokus('gruppenknopf-technik-' + etappeId);
      hinweis(() => T('uebernommen-mit-dem', mehrzahl(n, T('ergebnis-ist'), T('ergebnisse-sind'))), () => { zustand.roh2.bericht = roh; zustand.stufe = { ...zustand.stufe, Tests: 'test' }; tun.uebergabeWeiter('test:' + etappeId, 3); zurueck(); });
    },

  };
}
