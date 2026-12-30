// Was der Nutzer auf dem Weg durch das Projekt tut: nächster Schritt, Übergabe an die KI, Antwort durchgehen, Projektverlauf.
import { N, T, W, SPRACHEN, dateiname, mitSprache } from './logik/sprache.mjs';
import { ordnerFuer } from './logik/ordnernamen.mjs';
import { ausgabespracheVon } from './anzeige/uebergabe.mjs';
import { eingabe, frage } from './anzeige/bau.mjs';
import { nachOben } from './anzeige/geruest.mjs';
import { mitgabefeld, promptvorschau, veraltethinweis, zipkennung } from './anzeige/uebergabe.mjs';
import { wartendeAntwort } from './anzeige/weg.mjs';
import { eintraegeVon, eintragMit, neuerEintrag, neuerPunkt, setzeFeld, zusatzMit } from './logik/eintraege.mjs';
import { GANZES, IM_PLAN, antwortDa, beantworte, beantworteEntscheidung, durchgangsliste, durchgangsstand, entscheideVorschlag, naechsterOffener, holeVerschobenes, offenesAn, oeffneEntscheidungWieder, oeffneFrageWieder, oeffneVorschlagWieder } from './logik/durchgang.mjs';
import { holeZurueck } from './logik/paar.mjs';
import { nurBekanntes, uebergabeOhneInhalt } from './logik/projektinhalt.mjs';
import { ohneEigenenPrompt, seiteAusDateiname } from './logik/mitgabe.mjs';
import { deutePlan, entwurfslage, etappenVon, etappenWort, naechsteEtappe, neueVariante, setzeBauweise, setzeSchritt, uebernimmPlanfragen } from './logik/plan.mjs';
import { arbeitsordnerFuer, versionenVon } from './logik/paket.mjs';
import { istPm, istPflichtpunkt, pflichtpunkte, technischeAb, textBaustein, ueberspringePunkt, vorgabenListe } from './logik/projekt.mjs';
import { setzeVerlaufsgrund } from './logik/verlauf.mjs';
import { istRundumFertig, schleifenstand } from './logik/schleife.mjs';
import { STAND_HOLEN, offeneVorschlaege } from './logik/pmweg.mjs';
import { ENTWUERFE, PRUEFEN, nachPunkt, naechsterSchritt, nimmGanzesAb, offenePunkte, ueberspringe, wegVon } from './logik/weg.mjs';

export function wegaktionen({ zustand, dienst, tun, aendere, mitRueckweg, zeichne, zeichneMitFokus, frische, zumTitel, hinweis, merke, geschuetzt, waehleBildDateien, pruefeBilder }) {
  const daten = () => dienst.p.daten;
  const fokus = (id) => { const f = document.getElementById(id); if (f) f.focus(); };
  const leerung = { ablage: null, gesucht: null, fragenOffen: false, namensfeld: false, anhangOffen: null, durchSelbst: null, grade: null, zuletzt: null };
  const vorgabenteil = (teil, mehr = {}) => { Object.assign(zustand, leerung, { reiter: 'Vorgaben', teil, ...mehr }); zeichne(); zumTitel(); };

  // ---------- Übergabe: Der Browser merkt sich je Projekt, wo man steht ----------
  const name = () => 'cockpit-uebergabe-' + dienst.p.id;
  const fluechtig = new Map();
  const sichere = () => {
    if (geschuetzt()) fluechtig.set(dienst.p.id, structuredClone(zustand.uebergabe)); else fluechtig.delete(dienst.p.id);
    // Bei Passwortschutz bleiben Namen von Dateien und Ordnern nur im Speicher.
    merke(name(), JSON.stringify(geschuetzt() ? uebergabeOhneInhalt(zustand.uebergabe) : zustand.uebergabe));
  };
  const gueltig = (s) => (SPRACHEN.includes(s) ? s : null);
  const setzeSchrittnummer = (schluessel, mehr) => { zustand.uebergabe.arten[schluessel] = { nr: 1, dateien: [], ordner: '', wann: '', ...zustand.uebergabe.arten[schluessel], ...mehr }; zustand.uebergabeOffen = null; sichere(); };
  // „Rückgängig“ bringt auch zurück, was über diese Übergabe schon bekannt war.
  const beendet = new Map();
  const vonVorn = (schluessel) => { if (zustand.uebergabe.arten[schluessel]) beendet.set(schluessel, zustand.uebergabe.arten[schluessel]); delete zustand.uebergabe.arten[schluessel]; zustand.uebergabeOffen = null; sichere(); };

  // ort: Kennung eines Punkts, GANZES oder IM_PLAN
  const zuOrt = (ort) => {
    if (ort !== IM_PLAN) return vorgabenteil(ort === GANZES ? GANZES : 'punkt', ort === GANZES ? {} : { punkt: ort });
    zustand.stufe = { ...zustand.stufe, Plan: null };
    tun.zeigeReiter('Plan');
    return zumTitel();
  };
  const zeigeStelle = (id) => { const f = document.getElementById('offen-' + id); if (f) { f.focus({ preventScroll: true }); f.scrollIntoView({ block: 'nearest' }); } };
  const offenes = () => durchgangsliste(daten()).filter((x) => x.stand !== 'fertig');
  // id: ein Punkt, eine Frage oder null für das Erste, was offen ist. Verschobenes gilt damit wieder als offen.
  const zurStelle = (id = null, ort = null) => {
    const alle = offenes();
    const x = (id && (alle.find((y) => y.id === id) || alle.find((y) => y.orte.includes(id)))) || (!id && (alle.find((y) => y.stand === 'offen') || alle[0]));
    if (!x) return id && eintraegeVon(daten(), 'vorgabe').some((e) => e.eintrag_id === id) ? zuOrt(id) : null;
    if (x.stand === 'spaeter') mitRueckweg('durchgang', () => holeVerschobenes(daten(), undefined, x.id));
    zuOrt([ort, id, zustand.punkt].find((o) => o && x.orte.includes(o)) || x.orte[0]);
    return zeigeStelle(x.id);
  };
  const zumPlanfeld = (roh, zurueck = null) => { zustand.roh2.plan = roh; zustand.planAuf = false; zustand.stufe = { ...zustand.stufe, Plan: 'ki' }; tun.uebergabeWeiter('plan', zustand.uebergabe.arten.plan ? zustand.uebergabe.arten.plan.nr : 3); if (zurueck) zurueck(); fokus('planroh'); };
  const stelle = (id) => offenes().find((x) => x.id === id && x.stand === 'offen');
  // Führt eine Entscheidung aus und geht von selbst zum Nächsten, was offen ist. Dort steht oben, was eingetragen wurde.
  // satz: Funktion, die sagt, was geschah. lautet: Punkt, dessen Text jetzt anders lautet. bleib: auf der Seite bleiben.
  const entschieden = (x, schluessel, tu, satz, { lautet = null, text = '', bleib = false } = {}) => {
    const { zurueck, ergebnis } = mitRueckweg(schluessel, tu);
    if (!ergebnis) return;
    const { stufe } = zustand;
    const entwuerfe = [...zustand.halbeAntworten].filter(([k]) => k === x.id || k.startsWith(x.id + '|'));
    entwuerfe.forEach(([k]) => zustand.halbeAntworten.delete(k));
    zustand.durchSelbst = null;
    const zuruecknehmen = () => { entwuerfe.forEach(([k, w]) => zustand.halbeAntworten.set(k, w)); zustand.stufe = stufe; zurueck(); };
    if (!x.orte.includes(IM_PLAN)) {
      const hier = zustand.teil === 'punkt' ? zustand.punkt : zustand.teil;
      const heim = () => { zuruecknehmen(); if (x.orte.includes(hier)) zuOrt(hier); else zuOrt(x.orte[0]); zeigeStelle(x.id); };
      const nochHier = offenesAn(daten(), hier).some((y) => y.stand === 'offen');
      const ziel = nochHier ? hier : naechsterOffener(daten(), hier);
      if (bleib) { zustand.zuletzt = x.id; zeichne(); const f = document.getElementById('punktweiter'); if (f) f.focus({ preventScroll: true }); return void hinweis(satz, heim, true); }
      // War das der letzte Eintrag, kommt die Seite „Deine Vorgaben sind fertig“.
      if (!ziel) { vorgabenteil('fertig'); return void hinweis(satz, heim, true); }
      const b = lautet && textBaustein(daten(), lautet);
      zuOrt(ziel);
      zustand.grade = { ort: ziel, satz, name: lautet ? () => N(eintragMit(daten(), lautet)) : null, text: b ? b.inhalt : text, zurueck: heim };
      zeichne();
      const f = document.querySelector('#offenes .offenstelle');
      if (f) f.focus({ preventScroll: true });
      return;
    }
    // War das die letzte Frage zum Plan, geht es zurück zum eingefügten Plan. Er ist noch nicht übernommen.
    if (x.orte.includes(IM_PLAN) && wartendeAntwort(zustand, daten()) === 'planda' && !offenesAn(daten(), IM_PLAN).some((y) => y.stand === 'offen')) { zustand.stufe = { ...zustand.stufe, Plan: 'ki' }; tun.zeigePlanvorschlag(false); } else zeichne();
    const f = document.querySelector('.offenstelle.einzeln') || document.querySelector('#offenes .offenstelle') || document.getElementById('punktweiter') || document.getElementById('punkttitel') || document.getElementById('listentitel');
    if (f) f.focus({ preventScroll: true });
    hinweis(satz, zuruecknehmen, true);
  };
  const nachDenPunkten = () => {
    const d = daten();
    if (d.PROJEKT[0].mit_ki === false) return tun.geheZuSchritt(wegVon(d).name === ENTWUERFE ? ENTWUERFE : 'Planen');
    if (!antwortDa(d)) return tun.geheZiel('pruefung');
    const { ziel, id } = naechsterSchritt(d, wartendeAntwort(zustand, d));
    return ['antwort', 'entwuerfe', 'ausgabe', 'pruefung', 'etappe', 'tests', 'schleife', 'ende'].includes(ziel) ? tun.geheZiel(ziel, id) : tun.zeigeReiter('Plan');
  };
  // Wer von „Es fehlt noch etwas“ kam, kommt nach dem Beschreiben wieder dorthin. Bei mehreren leeren Punkten erst nach dem letzten.
  const zurueckZumBauen = (ort) => {
    const z = zustand.zurueckZumBauen;
    if (!z || z.projekt !== dienst.p.id || (z.art === 'punkte' ? offenePunkte(daten()).length : z.punkt !== ort)) return false;
    zustand.zurueckZumBauen = null;
    if (z.wohin === 'schleife') tun.zurSchleife(); else tun.zurAusgabe();
    return true;
  };
  const weiterVon = (ort) => { if (zurueckZumBauen(ort)) return null; const n = nachPunkt(daten(), ort); return n.ort ? zuOrt(n.ort) : antwortDa(daten()) && [PRUEFEN, ENTWUERFE, 'Planen'].includes(wegVon(daten()).name) && !etappenVon(daten()).length ? vorgabenteil('fertig') : nachDenPunkten(); };

  // Wer schon im richtigen Reiter ist, sieht nach „Weiter“ kurz einen gelben Rahmen um die Stelle, an der es weitergeht. So bleibt kein Druck ohne Folge.
  const zeigeHier = (ziel, id) => {
    const wahl = { plan: '#planfrei, .offenstelle, #start-plan', tests: '#gruppe-tests-' + id, aenderungen: '#eintragsliste', beheben: '#einzelheiten, #testauf-' + id, etappe: '#einzelheiten, #etappe-' + id }[ziel];
    const x = wahl && document.querySelector(wahl);
    if (!x) return;
    x.scrollIntoView({ block: 'nearest' });
    if (x.matches('button')) x.focus({ preventScroll: true });
    x.dataset.gezeigt = '';
    setTimeout(() => delete x.dataset.gezeigt, 2500);
  };

  return {
    // ---------- Weg ----------
    geheZuSchritt: (schritt) => {
      const d = daten();
      const ki = d.PROJEKT[0].mit_ki !== false;
      if (schritt === STAND_HOLEN) return offeneVorschlaege(d).length ? tun.zumGefundenen() : tun.zumStand();
      if (schritt === 'Abschließen') return tun.zumAbschluss();
      if (schritt === 'Beschreiben') { const offen = offenePunkte(d)[0]; return tun.geheZiel('punkt', offen ? offen.id : null); }
      if (schritt === PRUEFEN) return tun.geheZiel(antwortDa(d) && durchgangsstand(d).offen ? 'durchgang' : 'pruefung');
      if (schritt === ENTWUERFE) return tun.zeigeReiter(ENTWUERFE);
      if (schritt === 'Testen') return tun.zeigeReiter('Tests');
      if (schritt === 'Bauen' && ki && (schleifenstand(d) || istRundumFertig(d))) return tun.zurSchleife();
      const zumPaket = (schritt === 'Bauen') && ki && !versionenVon(d).some((v) => v.art === 'komplett');
      return zumPaket ? tun.geheZiel('ausgabe') : tun.zeigeReiter('Plan');
    },
    geheZiel: async (ziel, id) => { const { reiter } = zustand; const x = await tun.fuehreZu(ziel, id); if (dienst.p && zustand.reiter === reiter) zeigeHier(ziel, id); return x; },
    fuehreZu: async (ziel, id) => {
      const p = dienst.p;
      const d = daten();
      // „Projektmanagement“
      if (ziel === 'gefunden') return tun.zumGefundenen();
      if (ziel === 'standholen') return tun.zumStand();
      if (ziel === 'abgleich') return tun.zumAbgleich();
      if (ziel === 'pmplan') return tun.zumPmPlan();
      if (ziel === 'ergebnisse') return tun.zuErgebnissen(id);
      if (ziel === 'pmetappe') { tun.zeigeReiter('Plan'); return tun.oeffneEtappe(id, true); }
      if (ziel === 'abschluss') return tun.zumAbschluss();
      if (ziel === 'eintrag') return tun.zeigeEintrag(id);
      if (ziel === 'reiter') return tun.zeigeReiter(id);
      if (ziel === 'offeneaufgaben') { tun.zeigeReiter('Aufgaben'); return tun.setzeFilter('offen'); }
      if (ziel === 'punkt') { const liste = vorgabenListe(d); return vorgabenteil('punkt', { punkt: id || zustand.punkt || (liste[0] && liste[0].eintrag.eintrag_id) || null }); }
      if (ziel === 'pruefung') return vorgabenteil('pruefung');
      if (ziel === 'ausgabe') return tun.zurAusgabe();
      if (ziel === 'schleife' || ziel === 'ende') return tun.zurSchleife();
      if (ziel === 'sammeln') return tun.zurSammelpruefung();
      if (ziel === 'verschobenes') { mitRueckweg('durchgang', () => holeVerschobenes(d)); return zurStelle(); }
      if (ziel === 'durchgang') return zurStelle();
      if (ziel === 'antwort') return tun.zurUebergabe(id);
      if (ziel === 'entwuerfe') return tun.zeigeReiter('Entwürfe');
      if (ziel === 'plan') return tun.zeigeReiter('Plan');
      if (ziel === 'aenderungen') return tun.zeigeReiter('Änderungen');
      if (ziel === 'beheben') { const e = eintragMit(d, id); return tun.zeigeEintrag(e.eintrag_id); }
      if (ziel === 'etappe') { tun.zeigeReiter('Plan'); return tun.oeffneEtappe(id, true); }
      if (ziel === 'tests') return tun.zeigeTests(id);
      if (ziel === 'etappegebaut') {
        const wort = etappenWort(d, eintragMit(d, id));
        const { zurueck } = mitRueckweg('gebaut_am:' + id, () => setzeSchritt(d, id, 'gebaut_am', true));
        zeichneMitFokus('naechsterknopf');
        return hinweis(() => T('ist-gebaut', wort), zurueck);
      }
      if (ziel === 'gebaut') {
        if (!await frage({ titel: T('ist-alles-gebaut'), text: T('dann-kommt-als-letztes-der'), knoepfe: [{ text: T('ja-alles-ist-gebaut'), wert: true, klasse: 'blau' }, { text: T('noch-nicht'), wert: null }] }) || dienst.p !== p) return null;
        const { zurueck } = mitRueckweg('weg', () => ueberspringe(d, 'Bauen'));
        zeichneMitFokus('naechsterknopf');
        return hinweis(() => T('als-fertig-gebaut'), zurueck);
      }
      if (ziel === 'abnehmen') {
        const { zurueck } = mitRueckweg('weg', () => nimmGanzesAb(d));
        tun.meldeAbschluss();
        zeichneMitFokus('naechsterknopf');
        return hinweis(() => T('dein-projekt-ist', dienst.p.ziel || dienst.p.alsDownload ? T('sichere-jetzt-eine-kopie') : T('speichere-es-jetzt-mit-der')), zurueck);
      }
      return null;
    },
    ueberspringe: (schritt) => {
      const { zurueck } = mitRueckweg('weg', () => ueberspringe(daten(), schritt));
      zeichneMitFokus('naechsterknopf');
      hinweis(() => (schritt === ENTWUERFE ? T('ohne-entwuerfe-hinweis') : T('ist-uebersprungen-du', W(schritt))), zurueck);
    },
    ohneEntwuerfe: () => {
      const { zurueck } = mitRueckweg('weg', () => ueberspringe(daten(), ENTWUERFE));
      tun.nachDenEntwuerfen();
      hinweis(() => T('ohne-entwuerfe-hinweis'), () => { zurueck(); tun.zeigeReiter(ENTWUERFE); });
    },
    // Weiter geht es dort, wo der nächste Handgriff liegt. Sind die Vorgaben noch nicht geprüft, sagt es der Kasten „Als Nächstes“.
    // Wer von „Jetzt wird gebaut“ kam oder gerade bauen lässt, landet wieder dort.
    zuDenEntwuerfen: () => { zustand.wahl[ENTWUERFE] = null; zustand.stufe[ENTWUERFE] = null; zustand.vomBauen = dienst.p.id; tun.zeigeReiter(ENTWUERFE); },
    nachDenEntwuerfen: () => { const { ziel, id } = naechsterSchritt(daten()); const vom = zustand.vomBauen === dienst.p.id; zustand.vomBauen = null; if (ziel === 'schleife' && (vom || ['ausgabe', 'prompt', 'antwort'].includes((schleifenstand(daten()) || {}).schritt))) return tun.zurSchleife(); if (vom) return tun.zurAusgabe(); if (ziel === 'plan' && !etappenVon(daten()).length && !offenesAn(daten(), IM_PLAN).length && daten().PROJEKT[0].mit_ki !== false) return tun.zurUebergabe('plan'); if (['plan', 'ausgabe', 'etappe', 'tests'].includes(ziel)) return tun.geheZiel(ziel, id); return tun.zeigeReiter(ENTWUERFE); },
    zuOrt,
    punktWeiter: weiterVon,
    // Ziel und Funktionen nimmt mit KI nichts weg. Liefert true und sagt, warum.
    haeltPflicht: (id) => {
      if (daten().PROJEKT[0].mit_ki === false || !istPflichtpunkt(daten(), id)) return false;
      frage({ titel: T('punkt-braucht-ki'), text: [istPm(daten()) ? T('punkt-braucht-ki-pm') : T('punkt-braucht-ki-1'), T('punkt-braucht-ki-2')], knoepfe: [{ text: T('verstanden'), wert: null, klasse: 'blau' }] });
      return true;
    },
    // Aus dem gelben Kasten „Es fehlt noch etwas“ genau zu dem, was fehlt. z: Zeile aus freigabe()
    beschreibeFehlendes: async (z) => {
      const wohin = zustand.reiter === 'Plan' ? 'schleife' : 'ausgabe';
      if (z.art === 'inhalt') return tun.ergaenzeEtappe(z.punkt);
      if (z.ziel) return tun.geheZiel(z.ziel, z.punkt);
      const d = daten();
      let id = z.punkt;
      if (z.art === 'pflicht') {
        const e = id && eintragMit(d, id);
        if (!e) {
          // Der Punkt wurde ohne KI endgültig gelöscht.
          const { titel, hilfetext } = pflichtpunkte(d)[z.nr];
          aendere(() => { id = neuerPunkt(d, titel).eintrag.eintrag_id; zusatzMit(d, id).hilfetext = hilfetext; });
        } else if (e.ablage !== 'aktiv') tun.holeZurueck(id);
      }
      await tun.geheZiel('punkt', id);
      zustand.zurueckZumBauen = { projekt: dienst.p.id, art: z.art, punkt: id, wohin };
      zeichne();
      fokus('haupttext');
    },
    ueberspringePunkt: (id) => {
      const d = daten();
      if (tun.haeltPflicht(id)) return;
      const { ergebnis, zurueck } = mitRueckwegWenn(() => ueberspringePunkt(d, id), 'punkt:' + id);
      weiterVon(id);
      if (ergebnis) hinweis(() => T('punkt-uebersprungen', N(d.EINTRAG.find((e) => e.eintrag_id === id))), () => { zurueck(); zuOrt(id); });
    },
    // Überspringt nur, was leer ist. Ein „Rückgängig“ holt alle zusammen zurück.
    ueberspringeTechnische: (id) => {
      const d = daten();
      const leer = technischeAb(d, id) || [];
      const { zurueck } = mitRueckweg('punkt:' + id, () => leer.filter((x) => ueberspringePunkt(d, x)));
      weiterVon(leer[leer.length - 1] || id);
      hinweis(() => (leer.length === 1 ? T('technische-uebersprungen-1') : T('technische-uebersprungen-n', leer.length)), () => { zurueck(); zuOrt(id); });
    },
    dazuUm: () => { zustand.dazuOffen = !zustand.dazuOffen; zeichneMitFokus(); },
    auswahlUm: () => { zustand.auswahlOffen = !zustand.auswahlOffen; zeichneMitFokus(); },
    stufe2: (reiter, was) => { zustand.stufe[reiter] = was; zustand.uebergabeOffen = null; zeichne(); if (reiter === 'Änderungen') { fokus(was ? 'schritttitel' : 'start-aenderungspaket'); const f = was && document.getElementById('schritttitel'); if (f) f.scrollIntoView({ block: 'center' }); } else zumTitel(); },

    // Nach jeder Abnahme pulsiert „Zu den Änderungen“ kurz, auch wenn die Seite dabei neu gezeichnet wird.
    meldeAbschluss: () => { zustand.abschlussSeit = Date.now(); },

    // ---------- Übergabe ----------
    ladeUebergabe: () => {
      zustand.uebergabe = { ort: null, arten: {} };
      if (fluechtig.has(dienst.p.id)) { zustand.uebergabe = structuredClone(fluechtig.get(dienst.p.id)); return; }
      try { const x = JSON.parse(merke(name())); if (x && x.arten) zustand.uebergabe = { ort: ['chat', 'pc'].includes(x.ort) ? x.ort : null, arten: x.arten, agent: x.agent || '', eingang: x.eingang || [], zuletzt: x.zuletzt || {}, sprache: gueltig(x.sprache), ordnersprache: gueltig(x.ordnersprache), planung: x.planung || '', bildwunsch: x.bildwunsch || {}, bestaetigt: x.bestaetigt || {}, bauchat: !!x.bauchat, neuStart: !!x.neuStart, chat: x.chat && typeof x.chat === 'object' ? { hat: x.chat.hat || {}, gezeichnet: x.chat.gezeichnet || [] } : null }; } catch { /* dann beginnt es bei Schritt 1 */ }
      const alle = Object.values(zustand.uebergabe.arten);
      // Bis 0.17.5 kamen die Bilder für den Agenten erst nach dem Prompt. Fehlen sie noch, beginnt es bei Schritt 1.
      for (const x of alle) if (x.agent && x.dazuZahl && !x.dazuGeholt && !x.vorab) x.nr = 1;
      // Was frühere Versionen dort abgelegt haben, zum Beispiel Namen von Ordnern, verschwindet. Bei Passwortschutz gilt das für jeden Namen.
      const vorher = JSON.stringify(zustand.uebergabe.arten);
      zustand.uebergabe.arten = Object.fromEntries(Object.entries(zustand.uebergabe.arten).map(([k, x]) => [k, nurBekanntes(x)]));
      if (geschuetzt()) zustand.uebergabe = uebergabeOhneInhalt(zustand.uebergabe);
      if (vorher !== JSON.stringify(zustand.uebergabe.arten)) sichere();
    },
    // Der Arbeitsordner behält seine Sprache, bis der Nutzer eine andere wählt. Ein Ordner aus früheren Versionen ist deutsch.
    ausgabesprache: () => ausgabespracheVon(zustand.uebergabe),
    setzeAusgabesprache: (s) => { zustand.uebergabe.sprache = s; sichere(); zeichneMitFokus('ausgabesprache-' + s); },
    setzeOrt: (ort) => { zustand.uebergabe.ort = ort; sichere(); zeichneMitFokus(ort && !document.getElementById('ort-' + ort) ? 'ortaendern' : 'ort-' + (ort || 'chat')); },
    // Etappe für Etappe oder im Schnellmodus. War schon etwas geholt, gilt es nicht mehr, und es beginnt in einem neuen Chat oder Ordner.
    waehleBauweise: (bauweise, bestaetigt = false) => {
      const u = zustand.uebergabe;
      const war = { arten: u.arten, neuStart: u.neuStart };
      if ((daten().PROJEKT[0].bauweise || 'etappen') === bauweise && !bestaetigt) return null;
      const { ergebnis, zurueck } = mitRueckweg('bauweise', () => setzeBauweise(daten(), bauweise, bestaetigt));
      if (!ergebnis) return null;
      const bau = (k) => ['paket', 'etappe'].includes(k.split(':')[0]);
      const geholt = ergebnis.verworfen || Object.entries(u.arten).some(([k, x]) => bau(k) && x.nr > 1);
      if (ergebnis.gewechselt && geholt) { u.arten = Object.fromEntries(Object.entries(u.arten).filter(([k]) => !bau(k))); u.neuStart = true; zustand.uebergabeOffen = null; sichere(); }
      if (zustand.stufe.Plan === 'schleife' && zustand.reiter === 'Plan') { tun.zurSchleife(); fokus('bauweise-' + bauweise); } else zeichneMitFokus('bauweise-' + bauweise);
      if (ergebnis.gewechselt && geholt) hinweis(() => T(u.ort === 'pc' ? 'bauweise-gewechselt-agent' : 'bauweise-gewechselt-chat'), () => { Object.assign(u, war); sichere(); zurueck(); });
      return null;
    },
    // Von einer anderen Seite dorthin, wo über die Bauweise entschieden wird
    zurBauweise: () => { if (!document.getElementById('schnellfrage')) tun.zurSchleife(); const f = document.getElementById('schnellfrage'); if (f) { f.scrollIntoView({ block: 'center' }); f.focus({ preventScroll: true }); } },
    uebergabeZeige: (schluessel, nr) => { zustand.uebergabeOffen = { schluessel, nr }; zeichne(); fokus('schritttitel'); },
    uebergabeWeiter: (schluessel, nr) => { setzeSchrittnummer(schluessel, { ...beendet.get(schluessel), nr }); zeichne(); fokus('schritttitel'); },
    // waehlt: Bei der Gesamtausgabe ist der Knopf zugleich die Wahl zwischen KI-Chat und Agent.
    uebergabeGeholt: (schluessel, wo, wann, waehlt = false) => {
      const u = zustand.uebergabe;
      // Vor dem Eintragen des Ordners lesen, sonst gälte ein neuer Ordner als deutsch.
      const jetzt = tun.ausgabesprache();
      if (waehlt || !u.ort) u.ort = wo.ordner || wo.agent ? 'pc' : 'chat';
      if (wo.angelegt) Object.assign(u, { agent: wo.ordner, eingang: [] });
      if (wo.unter) Object.assign(u, wo.planung ? { planung: wo.ordner } : { agent: wo.ordner }, { eingang: [...(u.eingang || []), wo.unter.replace(/^[^/]*\//, '')] });
      const art = schluessel.split(':')[0];
      const alt = u.arten[schluessel] || { nr: 1 };
      const mitten = alt.nr > 1;
      const runde = mitten && !wo.neuerChat && alt.runde ? alt.runde : wann;
      // Bis zum Plan bleibt der Nutzer in einem Chat. Nur beim ersten Mal und in einem neuen Chat heißt es „Öffne einen KI-Chat“.
      const imChat = !wo.ordner && !wo.agent;
      let ersterChat = mitten && !!alt.ersterChat;
      if (imChat && ['pruefung', 'entwurf', 'plan'].includes(art)) { if (!u.chat || wo.neuerChat) { u.chat = { hat: {}, gezeichnet: [] }; ersterChat = true; } for (const [k, n] of wo.abdrucke || []) u.chat.hat[k] = { name: n, runde }; }
      if (imChat && art === 'paket') u.bauchat = true;
      if (art === 'paket') u.neuStart = false;
      if (wo.angelegt) u.ordnersprache = jetzt; else if (wo.ordnersprache) u.ordnersprache = wo.ordnersprache;
      u.zuletzt = { ...u.zuletzt, [schluessel.split(':')[0]]: wann };
      setzeSchrittnummer(schluessel, { nr: 2, dateien: wo.dateien || [], dazu: wo.dazu || [], dazuZahl: (wo.dazu || []).length, dazuGeholt: false, entwuerfe: ['paket', 'etappe'].includes(art) ? entwurfslage(daten()).mit.flatMap((s) => s.bilder).filter((v) => v.gewaehlt).map((v) => v.variante_id) : undefined, ordner: wo.ordner || '', imOrdner: false, unter: wo.unter || '', planung: !!wo.planung, gespeichert: !!wo.gespeichert, inhalt: '', ganz: !!(wo.angelegt || wo.neuAngelegt), sprache: jetzt, zip: !!wo.zip, chatzip: !!wo.chatzip, agent: !!wo.agent, kopiert: !!wo.kopiert, abdruck: wo.abdruck || '', version: wo.version || '', vorher: wo.vorher || {}, export: wo.export || '', runde, ersterChat, neuerChat: !!wo.neuerChat, neuStart: !!(wo.angelegt || wo.neuAngelegt || (wo.ordner && !wo.unter) || (mitten && alt.neuStart && wo.ordner)), wann });
      Object.assign(zustand, { nichtsDa: null, nichtKopiert: null });
      zeichne();
      fokus('schritttitel');
    },
    dazuGeholt: (schluessel, namen, abdrucke, gespeichert = false) => {
      const s = zustand.uebergabe.arten[schluessel];
      const { chat } = zustand.uebergabe;
      if (chat) for (const [k, n] of abdrucke) chat.hat[k] = { name: n, runde: s.runde };
      setzeSchrittnummer(schluessel, { dazuGeholt: true, dazu: namen, dazuGespeichert: gespeichert });
      zeichneMitFokus('dazuholen');
    },
    // Die Bilder für den Agenten sind gespeichert. Jetzt ist der Prompt dran, auch wenn er ihn schon hatte, denn die Datei kann anders heißen.
    zipGespeichert: (schluessel, vorab) => {
      const war = (zustand.uebergabe.arten[schluessel] || {}).vorab;
      setzeSchrittnummer(schluessel, { vorab });
      if (zustand.uebergabe.arten[schluessel].nr > 1 && !(war && war.zip === vorab.zip && war.abdruck === vorab.abdruck)) zustand.uebergabeOffen = { schluessel, nr: 1 };
      zeichneMitFokus('schritttitel');
    },
    // So heißt der Ordner für neue Dateien im Arbeitsordner des Agenten.
    arbeitsordnername: () => mitSprache(tun.ausgabesprache(), () => arbeitsordnerFuer(daten())),
    eingangsordner: (s) => mitSprache(s.sprache || tun.ausgabesprache(), () => (s.planung ? dateiname('eingang') : ordnerFuer(daten(), 'anhaenge'))),
    frischeVeraltet: () => { const f = document.getElementById('veraltet'); if (f) f.replaceWith(veraltethinweis(zustand, f.dataset.fuer, tun)); },
    // Sobald feststeht, welche Bilder dazugehören, steht es auf der Seite. Der Rest bleibt unberührt.
    frischeMitgabe: () => { const h = document.querySelector('[data-zip]'); if (h && h.dataset.zip !== zipkennung(zustand, h.dataset.bereite)) return zeichneMitFokus(); const f = document.getElementById('mitgabe'); if (f) f.replaceWith(mitgabefeld(zustand, f.dataset.fuer)); const v = document.getElementById('promptvorschau'); if (v) v.replaceWith(promptvorschau(zustand, v.dataset.fuer)); },
    nichtsDaUm: (schluessel) => { zustand.nichtsDa = zustand.nichtsDa === schluessel ? null : schluessel; zeichneMitFokus('nichtsda'); },
    zeigeNichtKopiert: () => { zeichne(); const f = document.getElementById('prompttext'); if (f) { f.focus(); f.select(); } },
    // Öffnet die Stelle, an der eine der sieben Ausgaben zu Hause ist
    zurUebergabe: (art) => {
      const ort = { plan: 'Plan', aenderungspaket: 'Änderungen' }[art];
      if (art === 'pruefung') return tun.geheZiel('pruefung');
      if (art === 'plan' && wartendeAntwort(zustand, daten()) === 'planda') zustand.planAuf = true;
      if (art === 'entwurf') { tun.zeigeReiter(ENTWUERFE); return tun.stufe2(ENTWUERFE, 'ki'); }
      // Der Knopf steht in einer Gruppe, die sonst zugeklappt sein kann.
      const auf = (id) => { zustand.gruppen = { ...zustand.gruppen, [id]: true }; zeichne(); const f = document.getElementById('start-' + art); if (f) { f.scrollIntoView({ block: 'center' }); f.focus({ preventScroll: true }); } };
      if (art === 'test' || art === 'zweitpruefung') { const id = (naechsteEtappe(daten()) || etappenVon(daten()).at(-1) || {}).eintrag_id; tun.zeigeTests(id); return auf(art === 'test' ? 'technik-' + id : 'zweitpruefung'); }
      if (art === 'aenderungspaket') zustand.gruppen = { ...zustand.gruppen, paket: true };
      tun.zeigeReiter(ort);
      if (zustand.stufe[ort] === 'ki') return null;
      if (art === 'plan') return tun.stufe2(ort, 'ki');
      return document.getElementById('start-' + art) || document.getElementById('erstpaket') ? tun.stufe2(ort, 'ki') : null;
    },
    // Zurück zum Feld für die Antwort. Dort steht, welche Punkte fehlen und mit welchem Satz man sie nachfordert.
    nachfordern: () => { setzeSchrittnummer('pruefung', { ...beendet.get('pruefung'), nr: 2, kopiert: true, nachfordern: true }); zustand.roh = ''; vorgabenteil('pruefung'); const f = document.getElementById('punktefehlen'); if (f) { f.focus({ preventScroll: true }); f.scrollIntoView({ block: 'center' }); } },
    uebergabeVonVorn: vonVorn,
    uebergabeSichern: sichere,
    // Nach „Jetzt sperren“ bleibt auch im Speicher nichts lesbar.
    vergissFluechtiges: (id) => fluechtig.delete(id),
    // Beim Schließen: Angaben zu Übergaben, die von vorn begonnen wurden
    vergissBeendete: () => beendet.clear(),
    // Für die Karten auf der Startseite: was dieser Browser zu einem Projekt gemerkt hat
    uebergabeVon: (id) => { if (fluechtig.has(id)) return fluechtig.get(id); try { const x = JSON.parse(merke('cockpit-uebergabe-' + id)); return x && x.arten ? x : { arten: {} }; } catch { return { arten: {} }; } },
    vergissUebergabe: (id) => { fluechtig.delete(id); try { localStorage.removeItem('cockpit-uebergabe-' + id); } catch { /* dann war auch nichts gemerkt */ } },
    holeAlteFrage: (id) => {
      const { zurueck } = mitRueckweg('ablage:' + id, () => holeZurueck(daten(), id));
      zurStelle(id);
      hinweis(() => T('die-frage-ist'), zurueck);
    },
    uebergabeFertig: (schluessel, reiter) => { vonVorn(schluessel); zustand.stufe = { ...zustand.stufe, [zustand.reiter]: null }; tun.zeigeReiter(reiter); },
    geaendertSeit: (wann) => eintraegeVon(daten(), 'vorgabe').some((e) => e.geaendert_am > wann),

    // ---------- Vorschläge und Fragen der KI ----------
    zumDurchgang: zurStelle,
    zuOffenenPunkten: () => { if (durchgangsstand(daten()).spaeter) { mitRueckweg('durchgang', () => holeVerschobenes(daten())); return zurStelle(); } const leer = offenePunkte(daten())[0]; return leer ? tun.geheZiel('punkt', leer.id) : zurStelle(); },
    nachDenPunkten,
    durchSelbst: (id, alt = id) => { zustand.durchSelbst = id; zeichneMitFokus(); const f = document.querySelector('#offen-' + CSS.escape(alt) + (id ? ' textarea' : '')); if (f) f.focus({ preventScroll: true }); },
    nimmGradeZurueck: () => { const g = zustand.grade; if (g && g.zurueck) g.zurueck(); },
    // was: nehmen, ergaenzen, behalten oder passtnicht. Ein behaltener Vorschlag lässt sich danach noch nehmen.
    durchVorschlag: (id, was) => {
      const offen = stelle(id);
      const x = offen || durchgangsliste(daten()).find((y) => y.art === 'vorschlag' && y.id === id);
      if (!x || (!offen && was === 'behalten')) return;
      const punkt = () => T('zeichen', N(eintragMit(daten(), x.punkt)));
      entschieden(x, 'text:' + x.id, () => { if (!offen && !oeffneVorschlagWieder(daten(), id)) return false; return entscheideVorschlag(daten(), x.id, was); }, () => ({ nehmen: T('vorschlag-uebernommen'), ergaenzen: T('vorschlag-ergaenzt'), behalten: T('dein-text-bei-bleibt', punkt()), passtnicht: T('bleibt-offen-in-der', punkt()) }[was]), { lautet: ['nehmen', 'ergaenzen'].includes(was) ? x.id : null, bleib: was === 'behalten' });
    },
    durchFrage: (id, text, art) => {
      const x = stelle(id);
      if (!x) return;
      entschieden(x, 'frage:' + x.id, () => (x.art === 'entscheidung' ? beantworteEntscheidung(daten(), x.id, text) : beantworte(daten(), x.id, text, art)), () => T('antwort-eingetragen'), { lautet: x.punkt, text });
    },

    // ---------- Plan der KI ----------
    nimmPlanfragen: (alt = zustand.roh2.plan) => {
      const roh = zustand.roh2.plan;
      const { ergebnis: q, zurueck } = mitRueckweg('plan', () => uebernimmPlanfragen(daten(), roh));
      if (!q) return;
      // Ohne Etappe ist diese Antwort verbraucht. Mit Etappen wartet der Vorschlag weiter im Plan.
      if (!q.zahl) { zustand.roh2.plan = ''; vonVorn('plan'); }
      zurStelle(q.erste);
      hinweis(() => T('antwort-eingelesen'), () => zumPlanfeld(alt, zurueck), true);
    },
    // Der Knopf hat das Feld eben neu gelesen. Kommt nur etwas zu klären, geht es gleich zu den Fragen.
    zeigePlanvorschlag: (neu = true) => {
      const alt = zustand.roh2.plan;
      const { eigener, text } = ohneEigenenPrompt(zustand.roh2.plan);
      if (!eigener) zustand.roh2.plan = text;
      zustand.planAuf = true;
      const x = eigener || !text.trim() ? null : deutePlan(daten(), text);
      // Erst die Fragen, dann der Plan.
      if (x && x.fragen.some((y) => !y.schon)) return tun.nimmPlanfragen(alt);
      zeichne();
      if (!x || !x.zahl) return fokus('planroh');
      zumTitel();
      if (neu) hinweis(() => T('antwort-eingelesen'), () => zumPlanfeld(alt), true);
    },
    pruefeBericht: (etappeId) => {
      const { eigener, text } = ohneEigenenPrompt(zustand.roh2.bericht);
      zustand.berichtLeer = !zustand.roh2.bericht.trim();
      if (eigener || zustand.berichtLeer) { zeichne(); return fokus('berichtroh'); }
      zustand.roh2.bericht = text;
      return tun.nimmBericht(etappeId);
    },
    verwirfPlan: () => { const roh = zustand.roh2.plan; zustand.roh2.plan = ''; zustand.planAuf = false; zustand.stufe = { ...zustand.stufe, Plan: 'ki' }; tun.uebergabeZeige('plan', 1); zumTitel(); hinweis(() => T('der-vorschlag-ist'), () => { zustand.roh2.plan = roh; zustand.planAuf = true; zustand.uebergabeOffen = null; zeichne(); }); },

    // ---------- Neue Bilder ----------
    seitenwahl: (w) => { zustand.seitenwahl = w; zeichneMitFokus(); if (w === 'ich') fokus('seiten'); },
    bilderDazu: async (dateien) => {
      const p = dienst.p;
      const { gut, melde, uebergangen } = await pruefeBilder([...dateien]);
      const schonDa = !!document.getElementById('neuebilder');
      for (const f of gut) {
        const inhalt = new Uint8Array(await f.arrayBuffer());
        if (dienst.p !== p) return;
        zustand.neueBilder.push({ name: f.name || T('bild'), medientyp: f.type, inhalt, seite: seiteAusDateiname(f.name, eintraegeVon(p.daten, 'ansicht').map((e) => N(e))) });
      }
      zeichne();
      // Das Feld zum Ablegen bleibt stehen, dann lassen sich gleich weitere Bilder hineinziehen. Mit der Tabulatortaste kommt als Nächstes das erste Namensfeld.
      if (gut.length) { if (!schonDa) nachOben(); const k = document.getElementById('bildwahl'); if (k) k.focus({ preventScroll: true }); }
      if (uebergangen) hinweis(() => uebergangen(), null, false, true);
      await melde();
    },
    bilderWaehlen: async () => { const f = await waehleBildDateien(); if (f.length) await tun.bilderDazu(f); },
    speichereBilder: () => {
      const bilder = zustand.neueBilder;
      const p = dienst.p;
      // Was über die Übergabe hereinkommt, hat die KI gezeichnet. Im selben Chat muss es nicht noch einmal mit.
      const vonKi = ((zustand.uebergabe.arten || {}).entwurf || {}).nr > 1 && (zustand.stufe['Entwürfe'] === 'ki' || (zustand.stufe['Entwürfe'] !== 'eigene' && !entwurfslage(p.daten).seiten.length));
      const { chat } = zustand.uebergabe;
      const gemalt = [];
      const { zurueck } = mitRueckweg('varianten', () => {
        for (const b of bilder) {
          const titel = b.seite.trim().replace(/\s+/g, ' ');
          const seite = eintraegeVon(p.daten, 'ansicht').find((e) => N(e).toLowerCase() === titel.toLowerCase()) || neuerEintrag(p.daten, 'ansicht', titel, { oben: false });
          const v = neueVariante(p.daten, p.anhaenge, seite.eintrag_id, b);
          v.herkunft = vonKi ? 'KI-Chat' : 'selbst';
          gemalt.push(v.variante_id);
        }
        return true;
      });
      Object.assign(zustand, { neueBilder: [], stufe: { ...zustand.stufe, 'Entwürfe': null } });
      if (vonKi && chat && zustand.uebergabe.ort !== 'pc') chat.gezeichnet = [...(chat.gezeichnet || []), ...gemalt];
      if (vonKi) vonVorn('entwurf');
      zustand.wahl['Entwürfe'] = null;
      zeichne();
      zumTitel();
      hinweis(() => bilder.length === 1 ? T('das-bild-ist-gespeichert') : T('bilder-sind-gespeichert', bilder.length), () => {
        zustand.neueBilder = bilder;
        if (vonKi) { tun.uebergabeWeiter('entwurf', 2); zustand.stufe = { ...zustand.stufe, 'Entwürfe': 'ki' }; if (zustand.uebergabe.chat) zustand.uebergabe.chat.gezeichnet = zustand.uebergabe.chat.gezeichnet.filter((x) => !gemalt.includes(x)); }
        zurueck();
      }, true);
    },
    // Ein eingefügtes Bild ist noch nicht gespeichert. „Rückgängig“ holt es an seine Stelle zurück.
    verwirfBild: (i) => {
      const [b] = zustand.neueBilder.splice(i, 1);
      const liste = zustand.neueBilder;
      zeichne();
      fokus(liste.length ? 'bildseite-' + Math.min(i, liste.length - 1) : 'bildwahl');
      hinweis(() => T('bild-ist-verworfen'), () => { if (zustand.neueBilder !== liste) return; liste.splice(i, 0, b); zeichne(); fokus('bildseite-' + i); });
    },
    verwirfBilder: async () => {
      const n = zustand.neueBilder.length;
      if (!await frage({ titel: n === 1 ? T('bild-verwerfen') : T('bilder-verwerfen', n), text: T('noch-nicht-gespeichert', n === 1 ? T('es-ist') : T('sie-sind')), knoepfe: [{ text: T('verwerfen'), wert: true, klasse: 'rot' }, { text: T('weiter-bearbeiten'), wert: null }] })) return;
      zustand.neueBilder = [];
      zeichne();
      fokus('bildwahl');
    },

    // ---------- Projektverlauf ----------
    sucheImVerlauf: (wort) => { zustand.verlaufssuche = wort; frische(); },
    setzeVerlaufsfilter: (f) => { zustand.verlaufsfilter = f; zeichneMitFokus(); },
    zeigeVerlauf: (id) => {
      Object.assign(zustand, leerung, { reiter: 'Projektverlauf', verlaufsfilter: 'alles', verlaufssuche: '' });
      zeichne();
      const z = document.getElementById('verlauf-' + id);
      if (z) { z.tabIndex = -1; z.focus({ preventScroll: true }); z.scrollIntoView({ block: 'center' }); }
    },
    verlaufsgrund: async (z) => {
      const p = dienst.p;
      const text = await eingabe({ titel: z.titel, feld: T('warum'), knopfText: T('grund-sichern'), text: z.grund || '' });
      if (text === null || dienst.p !== p) return;
      const { zurueck } = mitRueckweg('verlauf:' + z.id, () => (z.entscheidung ? setzeFeld(p.daten, z.entscheidung, 'grund', text) : setzeVerlaufsgrund(p.daten, z.id, text)));
      zeichneMitFokus('grundknopf-' + z.id);
      hinweis(() => T('der-grund-ist-gesichert'), zurueck);
    },
    oeffneFrage: (z) => {
      const d = daten();
      const { ergebnis, zurueck } = mitRueckweg('frage:' + z.id, () => {
        const gut = z.frage ? oeffneFrageWieder(d, z.frage) : oeffneEntscheidungWieder(d, z.entscheidung);
        return gut && (z.frage || d.RUECKFRAGE.at(-1).rueckfrage_id);
      });
      if (!ergebnis) return;
      zurStelle(ergebnis);
      hinweis(() => T('die-frage-ist-wieder-offen'), zurueck);
    },
  };

  // Ein leerer Punkt wird übersprungen, bei einem vollen gibt es nichts zu ändern.
  function mitRueckwegWenn(tu, schluessel) {
    const vorher = structuredClone(daten().VORGABE);
    if (!tu()) return { ergebnis: false };
    const p = dienst.p;
    const nachher = p.daten.VORGABE;
    p.daten.VORGABE = vorher;
    return mitRueckweg(schluessel, () => { p.daten.VORGABE = nachher; return true; });
  }
}
