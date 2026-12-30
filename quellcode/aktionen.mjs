// Was der Nutzer in den Reitern mit Einträgen tun kann. k stellt den Zugang zu Zustand, Speichern und Anzeige bereit.
import { ST, N, T, W } from './logik/sprache.mjs';
import { gruppeMit } from './logik/pruefgruppen.mjs';
import { reiterName } from './logik/team.mjs';
import { oeffneIdeeWieder } from './logik/verknuepfung.mjs';
import { eingabe, frage, mehrzahl } from './anzeige/bau.mjs';
import { hatArchivstatus } from './anzeige/liste.mjs';
import { REITER_ART, aktiverPunkt, eintraegeVon, eintragMit, entferneStatus, grundGegenNamen, hatAktivenPlatz, istAbgeschlossen, istErledigtAn, istVerworfen, legeAb, liegenMit, loescheEndgueltig, mitStatus, neuerEintrag, neuerPunkt, schiebePunkt, neuerStatus, benenneStatusUm, nochZuMelden, partnerVon, reiterZu, setzeFeld, setzeStatus, setzeTitel, statusListe, statusMitName, statusName, testsBeimLoeschen, testsMitTraeger, zusatzMit } from './logik/eintraege.mjs';
import { legeAufHeute, heuteStand, heuteTag, istHeute } from './logik/heute.mjs';
import { beginneNaechste, etappeDerAenderung, etappenVon, naechsteEtappe, offeneTests, offenesAblegen, traegergruppen, unterEtappe } from './logik/plan.mjs';
import { leererFilter, mitArt, mitPrioritaet, mitSchnellwahl, mitTag, mitZeitfeld, passtZumFilter, abschnittVon } from './logik/ordnung.mjs';
import { zeigeDetail } from './anzeige/geruest.mjs';
import { statusdialog } from './anzeige/aufgaben.mjs';
import { teilprojektVon } from './logik/zuordnung.mjs';
import { ersetzeStatus, holeZurueck, legeAenderungAn, legeAufgabeAn, wechsleStatus } from './logik/paar.mjs';
import { ordneEtappen } from './logik/schleife.mjs';
import { betrifftMit, uebernimmIdee } from './logik/ideen.mjs';

const NUR = { Vorgaben: 'punkt' };

// Vor dem Erledigen: Sind am Paar noch Tests offen oder nicht bestanden? Liefert „los“, „ansehen“ oder null für Abbrechen.
export async function fragOffeneTests(daten, id, statusId) {
  const e = eintragMit(daten, id);
  const s = daten.STATUS.find((x) => x.status_id === statusId);
  if (!s || !s.ist_abschluss || (e.art === 'aenderung' && s.name === 'Verworfen') || istErledigtAn(daten, e)) return 'los';
  const offen = offeneTests(daten, id);
  if (!offen.length) return 'los';
  const p = partnerVon(daten, id);
  // Eine erledigte Aufgabe lässt die Änderung offen, umgekehrt gehen beide mit.
  const beide = e.art === 'aenderung' && p && p.ablage === 'aktiv' && !istAbgeschlossen(daten, p);
  const namen = offen.slice(0, 5).map((t) => T('zeichen', t.titel));
  const weitere = offen.length - namen.length;
  return frage({ titel: T('noch-offen', mehrzahl(offen.length, T('test'), T('tests'))), text: T('noch-nicht-bestanden', (weitere ? T('und-weitere', namen.join(', '), weitere) : namen.length > 1 ? T('und', namen.slice(0, -1).join(', '), namen[namen.length - 1]) : namen[0]) + (offen.length === 1 ? T('ist') : T('sind')), beide ? T('aufgabe-und-aenderung') : e.art === 'aufgabe' ? T('die-aufgabe') : T('die-aenderung')),
    knoepfe: [{ text: T('tests-ansehen'), wert: 'ansehen', klasse: 'blau' }, { text: T('trotzdem-erledigen'), wert: 'los' }, { text: T('abbrechen'), wert: null }] });
}

// Was ein Statuswechsel auf der anderen Seite bewirkt hat, in einem Satz
export function partnerSatz({ was, partner }) {
  if (!was) return '';
  const andere = partner.art === 'aufgabe' ? T('die-aufgabe-dazu') : T('die-aenderung-dazu');
  return ' ' + andere + { 'zurückgeholt': T('ist-wieder-da'), 'geöffnet': T('ist-auch-wieder-offen'), erledigt: T('ist-auch-erledigt'), archiviert: T('liegt-jetzt-im-archiv') }[was];
}

export function eintragsaktionen({ zustand, dienst, tun, aendere, mitRueckweg, zeichne, zeichneMitFokus, frische, zumTitel, hinweis, ladeListe, merkeSortierung }) {
  const daten = () => dienst.p.daten;
  const titel = (id) => T('zeichen', N(eintragMit(daten(), id)));
  const fokus = (id) => { const f = document.getElementById(id); if (f) f.focus(); };

  // Wählt etwas Sichtbares aus, wenn das bisher Gewählte weg ist.
  // vorher: die Reihenfolge, bevor etwas gelöscht oder abgelegt wurde. Dann ist das Nächste an derselben Stelle gewählt, am Ende das Vorige.
  const naechstesVon = (vorher, id, da) => { const i = vorher.indexOf(id); return i < 0 ? null : [...vorher.slice(i + 1), ...vorher.slice(0, i).reverse()].find((x) => da.includes(x)) || null; };
  // Wie die Einträge gerade untereinander stehen
  const reiheVon = (e) => (e.art === 'test' ? [...document.querySelectorAll('.testkarte')].map((x) => x.id.slice(6)) : zustand.reiter !== 'Vorgaben' && document.querySelector('[data-name-von]') ? [...new Set([...document.querySelectorAll('main [data-name-von]')].map((x) => x.dataset.nameVon))] : eintraegeVon(daten(), e.art).map((x) => x.eintrag_id));
  // Nach „Löschen“ und „Archivieren“ bleibt die Seite stehen, und die Tastatur steht auf demselben Knopf beim Nächsten.
  function bleibHier(vorher, id, ablage) {
    const rollen = [...document.querySelectorAll('main, .flaeche, .punkte')].map((x) => [x.className, x.scrollTop]);
    zeichneMitFokus();
    for (const x of document.querySelectorAll('main, .flaeche, .punkte')) { const war = rollen.find(([k]) => k === x.className); if (war) x.scrollTop = war[1]; }
    const n = naechstesVon(vorher, id, daten().EINTRAG.filter((x) => x.ablage === (zustand.ablage || 'aktiv') && x.art === eintragMit(daten(), id).art).map((x) => x.eintrag_id));
    const e = n && eintragMit(daten(), n);
    const name = e && T(ablage === 'archiv' ? 'archivieren-2' : 'loeschen-2', N(e));
    const ziel = e && [...document.querySelectorAll('main button, .punkttun button')].find((x) => x.getAttribute('aria-label') === name) || (e && document.getElementById('gruppenknopf-' + n)) || (e && [...document.querySelectorAll('main [data-name-von="' + n + '"]')].map((x) => x.closest('button') || (x.closest('article, li, section') || x).querySelector('button')).find(Boolean)) || document.getElementById('neuereintrag');
    if (ziel) ziel.focus({ preventScroll: true });
  }
  function waehleNeu(reiter = zustand.reiter, vorher = null, id = null) {
    const d = daten();
    const art = REITER_ART[reiter];
    if (NUR[reiter]) { const liste = eintraegeVon(d, art); if (!liste.some((e) => e.eintrag_id === zustand.punkt)) zustand.punkt = (vorher && naechstesVon(vorher, id, liste.map((e) => e.eintrag_id))) || (liste.length ? liste[0].eintrag_id : null); return; }
    const da = eintragMit(d, zustand.wahl[reiter]);
    // Unter „Tests“ ist eine Etappe gewählt, kein Test. Bei „Projektmanagement“ stehen dort alle Gruppen.
    if (reiter === 'Tests' && istPm(d)) { if (zustand.wahl.Tests !== 'protokoll') zustand.wahl.Tests = 'gruppen'; return; }
    if (reiter === 'Tests' && zustand.wahl.Tests === 'traeger' && traegergruppen(d).length) return;
    if (['Entwürfe', 'Plan'].includes(reiter) && vorher && zustand.wahl[reiter] === id && !zustand.ablage) { const n = naechstesVon(vorher, id, eintraegeVon(d, art).map((e) => e.eintrag_id)); if (n) { zustand.wahl[reiter] = n; return; } }
    if (reiter === 'Tests') { if (zustand.wahl.Tests !== 'protokoll' && !(da && da.art === 'etappe' && da.ablage === 'aktiv')) zustand.wahl.Tests = (naechsteEtappe(d) || etappenVon(d)[0] || { eintrag_id: traegergruppen(d).length ? 'traeger' : 'protokoll' }).eintrag_id; return; }
    // Ohne gewählte Seite stehen alle nebeneinander.
    if (reiter === 'Entwürfe') { if (!da || da.ablage !== 'aktiv') zustand.wahl[reiter] = null; return; }
    if (reiter === 'Plan' && !da) { zustand.wahl.Plan = (naechsteEtappe(d) || { eintrag_id: null }).eintrag_id; return; }
    // Bei Ideen, Änderungen und Aufgaben ist nichts vorgewählt. „Bearbeiten“ öffnet die Einzelheiten.
    if (!da || da.ablage !== 'aktiv') zustand.wahl[reiter] = null;
  }

  const zeigeAbschnitt = (reiter, e) => { const f = abschnittVon(daten(), e); if (![undefined, 'alle', f].includes(zustand.filter[reiter])) zustand.filter[reiter] = f || 'alle'; };

  const verstecktDurchFilter = (reiter, e) => !!zustand.mehrfilter[reiter] && !passtZumFilter(daten(), e, zustand.mehrfilter[reiter]);
  const setzeMehrfilter = (f) => { zustand.mehrfilter[zustand.reiter] = f; zustand.neu = null; };
  const mehrfilter = () => zustand.mehrfilter[zustand.reiter];

  function zeigeTestsAn(id) {
    if (!document.getElementById('tests-' + id)) if (zustand.reiter !== reiterZu(eintragMit(daten(), id).art) || zustand.ablage || zustand.wahl[zustand.reiter] !== id) a.zeigeEintrag(id);
    const ziel = document.getElementById('tests-' + id);
    if (ziel) { ziel.scrollIntoView({ block: 'center' }); ziel.focus({ preventScroll: true }); }
  }

  // Jeder Statuswechsel an Aufgaben und Änderungen läuft hier durch.
  async function wechsle(id, statusId, ersatzfokus) {
    const p = dienst.p;
    const e = eintragMit(p.daten, id);
    if (!e || e.status_id === statusId) return;
    // Was ein Teilprojekt macht, lässt sich hier nur wieder öffnen.
    if (teilprojektVon(p.daten, id)) { if (istAbgeschlossen(p.daten, e)) await tun.oeffneFuerTeil(id); return; }
    const wahl = await fragOffeneTests(p.daten, id, statusId);
    if (dienst.p !== p || eintragMit(p.daten, id) !== e) return;
    if (wahl === 'ansehen') zeigeTestsAn(id);
    if (wahl !== 'los') return;
    const war = istAbgeschlossen(p.daten, e);
    let weg = 0;
    const { ergebnis, zurueck } = mitRueckweg('status:' + id, () => { const neu = wechsleStatus(p.daten, id, statusId); if (neu) weg = ordneEtappen(p.daten); return neu; });
    zeichneMitFokus(ersatzfokus);
    const zu = istAbgeschlossen(p.daten, e);
    const satz = () => istVerworfen(p.daten, e) ? T('ist-verworfen') : zu ? T('ist-erledigt') : war ? T('ist-wieder-offen') : T('steht-jetzt-auf', ST(statusName(p.daten, e)));
    hinweis(() => titel(id) + satz() + partnerSatz(ergebnis) + (weg ? ' ' + T('leere-etappe-weg') : ''), zurueck);
    if (zu && istVerworfen(p.daten, e)) await tun.fragIdee(id, zurueck);
  }

  // ---------- Ein neuer Eintrag öffnet sich selbst ----------
  // Wo der Nutzer gerade ist. „Rückgängig“ stellt es wieder her.
  function merkeStelle() {
    const war = Object.fromEntries(['reiter', 'stufe', 'ablage', 'filter', 'mehrfilter', 'wahl', 'gruppen', 'testAuf', 'formular'].map((k) => [k, structuredClone(zustand[k])]));
    return () => Object.assign(zustand, war, { gesucht: null, kaertchen: null, neu: null });
  }
  // feld: wohin der Cursor kommt, sonst in das erste leere Feld. test: Von dort kam der Nutzer, die Zurück-Taste führt wieder hin.
  function oeffneNeu(e, { feld = '', test = null } = {}) {
    if (test) Object.assign(zustand, { testAuf: test, testrueck: test });
    a.zeigeEintrag(e.eintrag_id, { frisch: true });
    const f = (feld && document.getElementById(feld)) || [...document.querySelectorAll('#einzelheiten :is(textarea, input[type="text"])')].find((x) => !x.value.trim() && x.checkVisibility()) || document.getElementById('einzelheiten');
    if (!f) return;
    // Der Titel des neuen Eintrags ist ganz zu sehen, der Cursor steht im ersten leeren Feld. In niedrigen Fenstern liegt es darunter und kommt beim Schreiben ins Bild.
    f.focus({ preventScroll: true });
    if (!feld) { document.getElementById('einzelheiten').scrollIntoView({ block: 'start' }); return; }
    const r = f.getBoundingClientRect();
    if (r.top < 0 || r.bottom > innerHeight - 90) f.scrollIntoView({ block: 'center' });
  }
  const zumTestZurueck = (id) => { const f = document.getElementById('karte-' + id); if (!f) return; f.scrollIntoView({ block: 'center' }); fokus('testauf-' + id); };

  const legeAn = (reiter, name, mehr) => {
    const stelle = merkeStelle();
    const { ergebnis: e, zurueck } = mitRueckweg('eintrag:neu', () => neuerEintrag(daten(), REITER_ART[reiter], name, mehr));
    if (!e) return null;
    zustand.bleibt = null;
    oeffneNeu(e);
    hinweis(() => T('eintrag-angelegt', N(e)), () => { stelle(); zurueck(); });
    return e;
  };

  const a = {
    waehleNeu,
    zeigeTestsAn,
    merkeStelle,
    oeffneNeu,
    zumTestZurueck,
    zeigeAblage: (ablage) => {
      zustand.ablage = ablage;
      zustand.gesucht = null;
      zustand.namensfeld = false;
      zustand.fragenOffen = false;
      if (ablage === 'archiv') { const f = zustand.filter[zustand.reiter]; zustand.archivfilter = zustand.reiter !== 'Änderungen' && eintraegeVon(daten(), REITER_ART[zustand.reiter], 'archiv').some((e) => e.status_id && hatArchivstatus(daten(), e, f)) ? f : 'alle'; }
      waehleNeu();
      zeichneMitFokus();
    },
    setzeArchivfilter: (f) => { zustand.archivfilter = f; zeichneMitFokus(); },
    setzeFilter: (f) => {
      Object.assign(zustand, { ablage: null, bleibt: null, gesucht: null, kaertchen: null, anhangOffen: null, neu: null });
      zustand.filter[zustand.reiter] = f;
      zustand.wahl[zustand.reiter] = null;
      waehleNeu();
      zeichneMitFokus();
    },
    // ---------- Suche in der Liste ----------
    sucheInListe: (wort) => { Object.assign(zustand, { listensuche: { reiter: zustand.reiter, wort }, suchgruppen: {}, bleibt: null }); frische(); },
    // Öffnet die große Suche mit demselben Wort.
    sucheUeberall: (wort) => { const f = document.getElementById('suche'); if (!f) return; f.value = wort; f.focus(); f.dispatchEvent(new Event('input')); },

    // ---------- Sortieren und Filtern ----------
    sortiereNach: (nach, um) => { zustand.sortierung[zustand.reiter] = { nach, um: !!nach && um }; merkeSortierung(zustand.reiter); zeichneMitFokus('sortieren'); },
    filterUm: () => { zustand.filterAuf = true; zeichne(); const f = document.querySelector('.filtergruppe input'); if (f) f.focus(); },
    filterArt: (wert) => { setzeMehrfilter(mitArt(mehrfilter(), wert)); zeichneMitFokus(); },
    filterPrio: (wert) => { setzeMehrfilter(mitPrioritaet(mehrfilter(), wert)); zeichneMitFokus(); },
    filterSchnell: (wert) => { setzeMehrfilter(mitSchnellwahl(mehrfilter(), wert)); zeichneMitFokus(); },
    filterFeld: (feld) => { setzeMehrfilter(mitZeitfeld(mehrfilter(), feld)); zeichneMitFokus(); },
    // Das Datumsfeld selbst bleibt beim Tippen stehen. Im Archiv wird ganz neu gezeichnet.
    filterTag: (seite, tag) => { setzeMehrfilter(mitTag(mehrfilter(), seite, tag)); if (zustand.ablage) zeichneMitFokus(); else frische(); },
    filterWeg: () => { setzeMehrfilter(leererFilter()); zustand.filterAuf = false; zeichne(); fokus('filterknopf'); },

    // ---------- Priorität, Betrifft und die andere Seite ----------
    setzePrioritaet: (id, wert) => { if (setzeFeld(daten(), id, 'prioritaet', wert || null)) aendere('prioritaet:' + id); zeichneMitFokus('prioritaet'); },
    mehrFelder: (id) => { zustand.mehrFelder = id; zeichne(); fokus('feld-wo'); },
    betrifftUm: (id, wert) => { setzeFeld(daten(), id, 'betrifft', betrifftMit(zusatzMit(daten(), id), wert)); aendere('betrifft:' + id); zeichneMitFokus(); },
    partnerAnlegen: (id) => {
      const d = daten();
      const stelle = merkeStelle();
      const { ergebnis: neu, zurueck } = mitRueckweg('eintrag:' + id, () => (eintragMit(d, id).art === 'aenderung' ? legeAufgabeAn(d, id) : legeAenderungAn(d, id)));
      if (!neu) { zeichne(); return; }
      oeffneNeu(neu);
      hinweis(() => T('steht-jetzt-auch-unter', N(neu), reiterName(d, reiterZu(neu.art))), () => { stelle(); zurueck(); });
    },
    partnerHolen: (id) => {
      const { zurueck } = mitRueckweg('ablage:' + id, () => { const neu = holeZurueck(daten(), id); ordneEtappen(daten()); return neu; });
      zeichneMitFokus('kaertchen-' + id);
      hinweis(() => T('ist-wieder-da-2', titel(id)), zurueck);
    },

    namensfeldUm: (an) => { zustand.namensfeld = an; zeichne(); fokus(an ? 'neuername' : 'hinzufuegen'); },
    // Der Kasten „Vom Hauptprojekt“ in den Einzelheiten, zu oder auf. Beim Öffnen eines Eintrags ist er auf.
    hauptkastenUm: (id) => { zustand.hauptzu = zustand.hauptzu === id ? null : id; zeichneMitFokus('hauptkastenknopf'); },
    waehleEintrag: (id) => { if (zustand.reiter === 'Entwürfe') zustand.stufe = { ...zustand.stufe, 'Entwürfe': null }; const war = zustand.wahl[zustand.reiter]; Object.assign(zustand, { kaertchen: null, mehrFelder: null, anhangOffen: null, hauptzu: null }); zustand.wahl[zustand.reiter] = id; zeichneMitFokus(); if (!document.getElementById('einzelheiten')) { if (war && !id) fokus('zeile-' + war); return; } zeigeDetail(); document.getElementById('einzelheiten').focus({ preventScroll: true }); },

    // Springt zu einem Eintrag, auch aus der Suche und aus „Heute“.
    zeigeEintrag: (id, { frisch = false } = {}) => {
      const e = eintragMit(daten(), id);
      if (!e || e.ablage === 'papierkorb') return;
      // Frühere Entscheidungen stehen im Projektverlauf, offene im Durchgang.
      if (e.art === 'entscheidung') { if (statusName(daten(), e) === 'Offen') tun.zumDurchgang(id); else tun.zeigeVerlauf(id); return; }
      const reiter = reiterZu(e.art);
      Object.assign(zustand, { hauptzu: null, reiter, listensuche: null, stufe: { ...zustand.stufe, [reiter]: null }, ablage: e.ablage === 'archiv' ? 'archiv' : null, archivfilter: 'alle', gesucht: id, bleibt: null, fragenOffen: false, anhangOffen: null, namensfeld: false, kaertchen: null, mehrFelder: null, bearbeitet: null, neu: frisch ? id : null });
      if (e.ablage === 'archiv' && verstecktDurchFilter(reiter, e)) zustand.mehrfilter[reiter] = leererFilter();
      if (e.ablage === 'aktiv') {
        if (NUR[reiter]) Object.assign(zustand, { punkt: id, teil: 'punkt' });
        else {
          if (e.art === 'test') { const g = unterEtappe(daten(), id) ? zusatzMit(daten(), id).etappe_id : 'traeger'; zustand.gruppen = { ...zustand.gruppen, ['tests-' + g]: true, ['technik-' + g]: undefined }; zustand.testAuf = id; }
          if (e.art === 'test' && istPm(daten())) zustand.gruppen = { ...zustand.gruppen, ['pgruppe-' + ((gruppeMit(daten(), zusatzMit(daten(), id).gruppe_id) || {}).gruppe_id || 'ohne')]: true };
          zustand.wahl[reiter] = e.art === 'test' && istPm(daten()) ? 'gruppen' : e.art === 'test' ? (unterEtappe(daten(), id) ? zusatzMit(daten(), id).etappe_id : 'traeger') : id;
          // Ein neuer Eintrag bleibt trotz Filter zu sehen, und der Filter bleibt, wie er ist.
          if (!frisch && verstecktDurchFilter(reiter, e)) zustand.mehrfilter[reiter] = leererFilter();
          if (zustand.filter[reiter]) zeigeAbschnitt(reiter, e);
          if (e.art === 'aenderung') zustand.gruppen = { ...zustand.gruppen, [(etappeDerAenderung(daten(), e) || { eintrag_id: 'gesammelt' }).eintrag_id]: true };
        }
      }
      zeichne();
      zumTitel();
      const ziel = document.getElementById('abgelegt-' + id) || document.getElementById('karte-' + id) || document.getElementById('gruppe-' + id) || document.getElementById('zeile-' + id);
      if (ziel) ziel.scrollIntoView({ block: 'center' });
      zeigeDetail();
    },

    neueAufgabe: (name) => legeAn('Aufgaben', name),
    neueIdee: (name) => legeAn('Ideen', name, { zusatz: { von_ki: false } }),
    setzeTitel: (id, name) => { if (setzeTitel(daten(), id, name)) { aendere('titel:' + id); frische(); } },
    setzeFeld: (id, feld, wert) => { if (setzeFeld(daten(), id, feld, wert)) { aendere(feld + ':' + id); frische(); } },
    setzeWahl: (id, feld, wert) => { if (setzeFeld(daten(), id, feld, wert)) { aendere(feld + ':' + id); zeichneMitFokus(); } },
    setzeStatus: (id, statusId) => wechsle(id, statusId),

    hakeAb: async (id) => {
      const d = daten();
      const fertig = istAbgeschlossen(d, eintragMit(d, id));
      const { art } = eintragMit(d, id);
      const s = (!fertig && statusMitName(d, art, 'Erledigt')) || statusListe(d, art).find((x) => x.ist_abschluss !== fertig);
      if (s) await wechsle(id, s.status_id, 'neuereintrag');
    },
    sonne: async (id) => {
      const p = dienst.p;
      // Ein anderes Fenster kann inzwischen etwas auf „Heute“ gelegt haben.
      await ladeListe();
      if (dienst.p !== p || !eintragMit(p.daten, id)) return;
      const d = daten();
      const tag = heuteTag();
      const an = istHeute(d, id, tag);
      const stand = heuteStand([...zustand.projekte.filter((x) => x.id !== dienst.p.id), { id: dienst.p.id, daten: d }], tag);
      if (!an && stand.voll) { hinweis(() => T('auf-heute-sind-alle-fuenf')); return; }
      legeAufHeute(d, id, an ? null : tag, stand.naechsterRang);
      aendere('heute:' + id);
      zeichneMitFokus();
    },

    // Fenster für eigene Status: hinzufügen, umbenennen, löschen
    statusVerwalten: async () => {
      const p = dienst.p;
      const x = await statusdialog(p.daten);
      if (dienst.p !== p) return;
      if (!x) { fokus('statusneu'); return; }
      if (x.weg) { await a.entferneStatus(x.weg); return; }
      const { id, name } = x;
      if (id) {
        const s = p.daten.STATUS.find((y) => y.status_id === id);
        const alt = ST(s.name);
        const { ergebnis, zurueck } = mitRueckweg('status:' + id, () => benenneStatusUm(p.daten, id, name));
        zeichne();
        fokus('statusneu');
        if (ergebnis) hinweis(() => T('status-umbenannt', alt, ST(p.daten.STATUS.find((y) => y.status_id === id)?.name || name)), zurueck);
        return;
      }
      const neu = neuerStatus(p.daten, 'aufgabe', name);
      if (neu.neu) aendere('status:' + neu.status.status_id);
      zeichne();
      fokus('statusneu');
      hinweis(() => (neu.neu ? T('status-ist-da', ST(neu.status.name)) : T('den-status-gibt-es-schon', ST(neu.status.name))));
    },
    entferneStatus: async (id) => {
      const p = dienst.p;
      const s = p.daten.STATUS.find((x) => x.status_id === id);
      const n = mitStatus(p.daten, id).length;
      const andere = statusListe(p.daten, s.art).filter((x) => x !== s);
      const wahl = await frage({ titel: T('status-loeschen', ST(s.name)), text: n ? T('diesen-status-archiv-und', mehrzahl(n, T('eintrag-hat'), T('eintraege-haben'))) : T('kein-eintrag-benutzt-ihn'),
        knoepfe: [...(n ? andere.map((x) => ({ text: ST(x.name), wert: x.status_id })) : [{ text: T('loeschen'), wert: 'weg', klasse: 'rot' }]), { text: T('abbrechen'), wert: null }] });
      if (!wahl || dienst.p !== p) return;
      const ersatz = n && andere.find((x) => x.status_id === wahl);
      const offen = ersatz && ersatz.ist_abschluss ? mitStatus(p.daten, id).filter((e) => e.ablage === 'aktiv' && !istErledigtAn(p.daten, e) && offeneTests(p.daten, e.eintrag_id).length) : [];
      if (offen.length && !await frage({ titel: T('es-sind-noch-tests-offen'), text: T('mit-gelten-diese-aufgaben', ST(ersatz.name)), punkte: offen.map((e) => ({ stelle: N(e), text: offeneTests(p.daten, e.eintrag_id).map((t) => T('zeichen', t.titel)).join(', ') })),
        knoepfe: [{ text: T('trotzdem-erledigen'), wert: true }, { text: T('abbrechen'), wert: null }] })) return;
      if (dienst.p !== p) return;
      const { zurueck } = mitRueckweg('status:' + id, () => { if (n) ersetzeStatus(p.daten, id, wahl); entferneStatus(p.daten, id, n ? wahl : null); ordneEtappen(p.daten); });
      const nimmZurueck = () => { zustand.filter.Aufgaben = id; zurueck(); };
      a.setzeFilter(n ? wahl : 'alle');
      hinweis(() => T('der-status-ist-geloescht', ST(s.name)), nimmZurueck);
    },
    neuerPunkt: async () => {
      const p = dienst.p;
      const name = await eingabe({ titel: T('punkt-hinzufuegen-titel'), feld: T('name-des-punkts'), knopfText: T('hinzufuegen'), zeile: true, platzhalter: T('zum-beispiel-druck'), nachsatz: T('neuer-punkt-satz'), pruefe: (x) => (x.trim() ? null : T('punktname-leer')) });
      if (name === null || dienst.p !== p) { if (dienst.p === p) fokus('hinzufuegen'); return; }
      const da = aktiverPunkt(daten(), name);
      const { ergebnis: x, zurueck } = da ? { ergebnis: { eintrag: da } } : mitRueckweg('punkt', () => neuerPunkt(daten(), name));
      Object.assign(zustand, { punkt: x.eintrag.eintrag_id, teil: 'punkt', anhangOffen: null, grade: null, zuletzt: null });
      zeichne();
      fokus('haupttext');
      if (!x.neu) hinweis(() => T('den-punkt-gibt-es-schon', N(x.eintrag), x.geholt ? T('er-lag-nicht-mehr-bei-den') : '.'), x.geholt ? zurueck : null);
    },

    schiebePunkt: (id, um) => {
      if (!schiebePunkt(daten(), id, um)) return;
      aendere('punkt');
      const k = um < 0 ? 'punktrauf' : 'punktrunter';
      zeichneMitFokus(k);
      if (document.getElementById(k)?.getAttribute('aria-disabled') === 'true') fokus(um < 0 ? 'punktrunter' : 'punktrauf');
    },
    benennePunktUm: async (id) => {
      const p = dienst.p;
      const e = eintragMit(p.daten, id);
      const name = await eingabe({ titel: T('punkt-umbenennen'), feld: T('neuer-name'), knopfText: T('umbenennen'), text: e.titel, zeile: true, pruefe: (x) => grundGegenNamen(p.daten, id, x) });
      if (name === null || dienst.p !== p || eintragMit(p.daten, id) !== e || grundGegenNamen(p.daten, id, name)) return;
      const alt = e.titel;
      const { ergebnis, zurueck } = mitRueckweg('punkt', () => setzeTitel(p.daten, id, name));
      if (!ergebnis) { fokus('umbenennen'); return; }
      zeichneMitFokus('umbenennen');
      hinweis(() => T('punkt-umbenannt', alt, eintragMit(p.daten, id)?.titel), zurueck);
    },
    ideeStatus: (id, name) => {
      const s = statusMitName(daten(), 'idee', name);
      if (!s) return;
      const { zurueck } = mitRueckweg('status:' + id, () => (name === 'Neu' && eintragMit(daten(), id).ablage !== 'aktiv' ? oeffneIdeeWieder(daten(), id) : setzeStatus(daten(), id, s.status_id)));
      // Nach dem Verwerfen bleibt die Karte stehen, damit sich der Grund eintragen lässt.
      zustand.bleibt = name === 'Verworfen' ? id : null;
      zeichneMitFokus('neuereintrag');
      if (name === 'Verworfen') fokus('grund-' + id);
      hinweis(() => titel(id) + (name === 'Verworfen' ? T('ist-verworfen-schreib-kurz') : T('steht-jetzt-unter', W(name))), zurueck);
    },
    uebernimmIdee: (id, art) => {
      const p = dienst.p;
      const stelle = merkeStelle();
      const { ergebnis: neu, zurueck } = mitRueckweg('eintrag:' + id, () => uebernimmIdee(p.daten, p.anhaenge, id, art));
      oeffneNeu(neu);
      hinweis(() => T('idee-uebernommen', N(neu), reiterName(daten(), reiterZu(art))), () => { stelle(); zurueck(); });
    },

    legeAb: async (id, ablage) => {
      const p = dienst.p;
      const e = eintragMit(p.daten, id);
      if (e.art === 'vorgabe' && tun.haeltPflicht(id)) return;
      const fest = ablage === 'papierkorb' && tun.sperrtLoeschen(id);
      if (fest) { hinweis(() => fest); return; }
      const hatStatus = !!e.status_id;
      if (ablage === 'archiv' && hatStatus && !istAbgeschlossen(p.daten, e) && !await frage({ titel: T('ist-noch-nicht', N(e)), text: T('status-im-archiv-zaehlt-es', ST(statusName(p.daten, e))), knoepfe: [{ text: T('trotzdem-archivieren'), wert: true }, { text: T('abbrechen'), wert: null }] })) return;
      const offen = offenesAblegen(p.daten, e, ablage);
      if (offen && !await frage({ titel: offen[0], text: offen[1], knoepfe: [{ text: ablage === 'archiv' ? T('trotzdem-archivieren') : T('trotzdem-loeschen'), wert: true }, { text: T('abbrechen'), wert: null }] })) return;
      const tests = e.art === 'etappe' && ablage === 'papierkorb' ? testsBeimLoeschen(p.daten, id) : { mit: 0, dort: 0 };
      const dort = tests.dort ? T('tests-bleiben-dort', tests.dort === 1 ? T('1-test-bleibt') : T('n-tests-bleiben', tests.dort)) : '';
      if (tests.mit + tests.dort && !await frage({ titel: tests.mit ? T('etappe-mit-ihren-tests') : T('etappe-alleine-loeschen'), text: (tests.mit ? T('mit-samt-ergebnissen-in', N(e), tests.mit === 1 ? T('kommt-1-test') : T('kommen-tests', tests.mit)) : T('etappe-in-den-papierkorb', N(e))) + dort, knoepfe: [{ text: T('in-den-papierkorb'), wert: true, klasse: 'rot' }, { text: T('abbrechen'), wert: null }] })) return;
      // Löschen fragt immer nach, aber nie zweimal.
      if (ablage === 'papierkorb' && !offen && !(tests.mit + tests.dort) && !await frage({ titel: T('loeschen-frage', N(e)), text: T('loeschen-frage-text'), knoepfe: [{ text: T('in-den-papierkorb'), wert: true, klasse: 'rot' }, { text: T('abbrechen'), wert: null }] })) return;
      if (dienst.p !== p) return;
      let weg = 0;
      const vorher = reiheVon(e);
      const { ergebnis: mit, zurueck } = mitRueckweg('ablage:' + id, () => { legeAb(p.daten, id, ablage); beginneNaechste(p.daten); weg = ordneEtappen(p.daten); return e.art === 'etappe' ? 0 : liegenMit(p.daten, e).length; });
      Object.assign(zustand, { anhangOffen: null, bearbeitet: null, kaertchen: null });
      const gewaehlt = { wahl: zustand.wahl[zustand.reiter], testAuf: zustand.testAuf };
      waehleNeu(zustand.reiter, vorher, id);
      if (e.art === 'test' && zustand.testAuf === id) zustand.testAuf = naechstesVon(vorher, id, eintraegeVon(p.daten, 'test').map((t) => t.eintrag_id));
      bleibHier(vorher, id, ablage);
      const { reiter } = zustand;
      const holeZurueck = () => { if (dienst.p === p) { if (e.art === 'vorgabe') zustand.punkt = id; else if (gewaehlt.wahl === id) zustand.wahl[reiter] = id; if (e.art === 'test') zustand.testAuf = gewaehlt.testAuf; zurueck(); } };
      hinweis(() => T('zeichen-2', N(e), mit ? T('und-dazu', mehrzahl(mit, T('test'), T('tests'))) : '', ablage === 'archiv' ? (mit ? T('sind-archiviert') : T('ist-archiviert')) : T('im-papierkorb', mit ? T('liegen') : T('liegt'))) + (weg ? ' ' + T('leere-etappe-weg') : ''), holeZurueck);
      if (ablage === 'papierkorb') await tun.fragIdee(id, holeZurueck);
    },
    holeZurueck: (id) => {
      const e = eintragMit(daten(), id);
      const zugehoerig = e.art === 'test' ? eintragMit(daten(), zusatzMit(daten(), id).etappe_id) : null;
      const traeger = e.art === 'test' && !zugehoerig ? eintragMit(daten(), zusatzMit(daten(), id).traeger_id) : null;
      const mitTraeger = traeger && traeger.ablage !== 'aktiv' && !(partnerVon(daten(), traeger.eintrag_id) || { ablage: '' }).ablage.startsWith('aktiv') ? traeger : null;
      const mitEtappe = zugehoerig && zugehoerig.ablage !== 'aktiv' && !hatAktivenPlatz(daten(), id) ? zugehoerig : null;
      const { zurueck } = mitRueckweg('ablage:' + id, () => { holeZurueck(daten(), id); beginneNaechste(daten()); if (e.art !== 'etappe') ordneEtappen(daten()); });
      zeichne();
      zumTitel();
      hinweis(() => T('steht-wieder-unter', N(e), reiterName(daten(), reiterZu(e.art)), mitEtappe ? T('die-etappe-und-ihre-tests', N(mitEtappe)) : mitTraeger ? T('ist-auch-wieder-da', N(mitTraeger)) : ''), zurueck);
    },
    loescheEndgueltig: async (id) => {
      const p = dienst.p;
      const e = eintragMit(p.daten, id);
      const bleiben = e.art === 'etappe' ? testsMitTraeger(p.daten, id).length : 0;
      if (!await frage({ titel: T('endgueltig-loeschen', N(e)), text: [T('alles-was-daran-haengt-ist'), ...(nochZuMelden(p.daten, e) ? [e.art === 'aenderung' ? T('die-ki-kennt-diese') : T('die-ki-kennt-diese-vorgabe')] : []), ...(bleiben ? [bleiben === 1 ? T('test-ueberlebt') : T('tests-ueberleben', bleiben)] : [])], knoepfe: [{ text: T('endgueltig-loeschen-2'), wert: true, klasse: 'rot' }, { text: T('abbrechen'), wert: null }] }) || dienst.p !== p) return;
      loescheEndgueltig(p.daten, p.anhaenge, [id]);
      aendere('ablage:' + id);
      zeichne();
      zumTitel();
    },
  };
  return a;
}
