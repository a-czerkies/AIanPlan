// Reiter „Plan“.
import { standmitgabe, teilstandkarte } from './teilstand.mjs';
import { artVon } from '../logik/team.mjs';
import { N, T, W } from '../logik/sprache.mjs';
import { beschildert, el, kiHinweis, knopf, mehrzahl, symbol } from './bau.mjs';
import { fuehrtZu } from './ziel.mjs';
import { hilfelink, hilfezeichen } from './hilfe.mjs';
import { etappengruppe, etappenpunkt, gruppenschild, leistentitel, randleiste, textfeld, titelfeld, titelreihe } from './liste.mjs';
import { faelligeTests, gruppenmeldungen, inhaltFuerNutzer, nichtsMehrOffen } from '../logik/schleife.mjs';
import { rueckgabeInhalt, wartendeRunde } from '../logik/rueckgabe.mjs';
import { bautAusGesamt, offenHinweis, rundenansicht } from './runde.mjs';
import { bauenseite } from './ausgabe.mjs';
import { antwortkasten, eigenerPrompt, erkannteZahlen, feldLeer, fuerKi, kiTor, passtNicht, schrittstart, uebergabe } from './uebergabe.mjs';
import { ohneEigenenPrompt } from '../logik/mitgabe.mjs';
import { frischFreigegeben, istUebersprungen, offenePunkte, wegVon } from '../logik/weg.mjs';
import { wartendeAntwort } from './weg.mjs';
import { abgewaehltesGehtMit, hauptprojektZeile } from './team.mjs';
import { eintraegeVon, eintragMit, zusatzMit } from '../logik/eintraege.mjs';
import { abnahmeGrund, begonnen, danachGeaendert, DEIN_TEST, deutePlan, ergebnisVon, etappenTitel, etappenStand, etappenVon, etappenWort, istFrei, nachbarEtappe, schnellEtappen, schnellgruppe, schritteVon, spaetereBegonnen, TECHNIK, testsVon, vorschaunummern, warteGrund } from '../logik/plan.mjs';
import { einzelneFrage, offenesFeld } from './durchgang.mjs';
import { durchgangsliste, IM_PLAN } from '../logik/durchgang.mjs';
import { macheZiehbar } from './ziehen.mjs';
import { kiOffen } from '../logik/pruefung.mjs';

// ---------- Plan ----------

// Wo die Etappe steht. „Gesperrt“ heißt nur noch: Abnehmen kommt später.
const etappenstandwort = (d, e) => { const s = etappenStand(d, e); if (s === 'Läuft' && schnellgruppe(d).includes(e)) return schnellstand(d, e.eintrag_id); return s !== 'Gesperrt' ? W(s) : zusatzMit(d, e.eintrag_id).gebaut_am ? T('gebaut-bereit') : T('kommt-danach'); };

// Im Schnellmodus hat jede Etappe ihren eigenen Stand.
function schnellstand(d, id) {
  if (wartendeRunde(d, id)) return zusatzMit(d, id).gebaut_am ? T('schnell-bessert-nach') : T('schnell-wird-gebaut');
  if (!zusatzMit(d, id).gebaut_am) return T('schnell-noch-nicht-fertig');
  if (gruppenmeldungen(d, [eintragMit(d, id)]).offen.length) return T('schnell-mit-meldungen');
  if (faelligeTests(d, id).length) return T('gebaut-bereit');
  return abnahmeGrund(d, id) || rueckgabeInhalt(d, id).aenderungen.length ? T('schnell-geht-zurueck') : T('schnell-getestet');
}

function planrand(d, zustand, tun) {
  let gezogen = false;
  const zeilen = etappenVon(d).map((e) => {
    const id = e.eintrag_id;
    const stand = etappenstandwort(d, e);
    const punkt = etappenpunkt(d, e, stand + (danachGeaendert(d, id).length ? ', ' + T('danach-geaendert') : ''), () => { if (!gezogen) tun.oeffneEtappe(id, true); });
    const [davor, danach] = [nachbarEtappe(d, id, -1), nachbarEtappe(d, id, 1)];
    if (!davor && !danach) return punkt;
    punkt.title = stand + '. ' + T('etappe-verschieben-tipp');
    punkt.dataset.lose = id;
    punkt.addEventListener('keydown', (x) => { const um = { ArrowUp: davor, ArrowDown: danach }[x.key]; if (!x.ctrlKey || !x.shiftKey || !['ArrowUp', 'ArrowDown'].includes(x.key)) return; x.preventDefault(); if (um) tun.verschiebeEtappe(id, um.eintrag_id); });
    return punkt;
  });
  macheZiehbar(zeilen.filter((z) => z.dataset.lose), (von, nach) => tun.verschiebeEtappe(von.dataset.lose, nach.dataset.lose), (an) => { gezogen = an; });
  return randleiste(d, zustand, tun, [zeilen.length ? leistentitel(T('etappen-gross')) : null, ...zeilen, knopf(T('plus-etappe'), () => tun.neueEtappe(), 'leistenknopf', { id: 'hinzufuegen' })]);
}

// Selbst angelegt und noch in keiner Gesamtausgabe: Die KI erfährt davon, sobald die Etappe dran ist.
const kenntKiNicht = (d, e) => { const z = zusatzMit(d, e.eintrag_id); const zuletzt = d.VERSION.filter((v) => v.art === 'komplett').reduce((s, v) => (v.ausgegeben_am > s ? v.ausgegeben_am : s), ''); return d.PROJEKT[0].mit_ki !== false && z.herkunft === 'nutzer' && !z.gebaut_am && !z.abgenommen_am && !begonnen(d, e.eintrag_id) && !(zuletzt && zuletzt > e.angelegt_am); };

// Was zu einer Etappe schon geschafft ist. „Gebaut“ und „Doku aktualisiert“ hakst du selbst ab, der Rest ergibt sich von selbst.
function etappenschritte(d, e, tun) {
  const id = e.eintrag_id;
  const s = schritteVon(d, id);
  const von = (f) => s.find((x) => x.feld === f || x.bereich === f);
  const zeichen = (an) => (an ? el('b', { klasse: 'gutzeichen' }, '✓') : '○');
  const fest = (an, name, kennung, nicht = 0) => el('span', { id: kennung, klasse: nicht ? 'schrittnicht' : null }, el('span', { klasse: 'nurfuervorlesen' }, an ? T('erledigt-doppelpunkt') : T('noch-offen-doppelpunkt')), el('span', { 'aria-hidden': 'true' }, nicht ? '✕' : zeichen(an)), ' ', name);
  const haken = (x) => el('label', { klasse: 'etappenhaken' }, el('input', { type: 'checkbox', id: 'schritt-' + x.feld, checked: x.an, beiChange: (y) => tun.setzeSchritt(id, x.feld, y.target.checked) }), x.name);
  const technik = von(TECHNIK);
  return el('div', { klasse: 'reihe schritte' }, von('geplant_am').an ? null : haken(von('geplant_am')), haken(von('gebaut_am')), fest(von(DEIN_TEST).an, von(DEIN_TEST).name, 'schritt-dein', von(DEIN_TEST).nicht), fest(technik.an, technik.an && testsVon(d, id, TECHNIK).every((t) => ergebnisVon(d, t.eintrag_id) === 'bestanden') ? T('technik-geprueft') : technik.name, 'schritt-technik', technik.nicht), haken(von('doku_am')), nichtsMehrOffen(d, id) ? fest(true, T('nichts-mehr-offen-kurz'), 'schritt-offen') : null);
}

export function etappenfelder(d, e, tun) {
  const id = e.eintrag_id;
  const z = zusatzMit(d, id);
  const [davor, danach] = [nachbarEtappe(d, id, -1), nachbarEtappe(d, id, 1)];
  const pfeil = (um, text, name, art) => knopf(text, () => tun.verschiebeEtappe(id, um.eintrag_id, art), '', { id: art + id, sperre: !um && T(art === 'hoch-' ? 'sperr-davor' : 'sperr-danach'), 'aria-label': T(name, N(e)) });
  return [el('label', { klasse: 'feld' }, el('b', {}, T('name')), titelfeld(e, tun)),
    textfeld(T('inhalt'), z.inhalt, (x) => tun.setzeFeld(id, 'inhalt', x), { id: 'inhalt', placeholder: T('was-entsteht-in-dieser') }), textfeld(T('fertig-wenn-kurz'), z.fertig_wenn, (x) => tun.setzeFeld(id, 'fertig_wenn', x), { id: 'fertig', placeholder: T('ein-satz-den-du-pruefen') }),
    el('div', { klasse: 'reihe eng' }, el('b', {}, T('verschieben-doppelpunkt')), pfeil(davor, '▲ ' + T('nach-oben'), 'nach-oben-3', 'hoch-'), pfeil(danach, '▼ ' + T('nach-unten'), 'nach-unten-3', 'runter-')),
    el('div', { klasse: 'reihe eng' }, knopf(T('fertig-bearbeitet'), () => tun.bearbeite(null), 'blau hoch', { id: 'bearbeiten' }), el('div', { klasse: 'luecke' }),
      knopf(T('archivieren'), () => tun.legeAb(id, 'archiv'), 'hoch', { 'aria-label': T('archivieren-2', N(e)) }), knopf(T('loeschen'), () => tun.legeAb(id, 'papierkorb'), 'rahmenrot hoch', { 'aria-label': T('loeschen-2', N(e)) }))];
}

function etappenkarte(d, e, zustand, tun) {
  const id = e.eintrag_id;
  const z = zusatzMit(d, id);
  const stand = etappenStand(d, e);
  const auf = zustand.wahl.Plan === id;
  const laeuft = stand === 'Läuft';
  const mitKi = d.PROJEKT[0].mit_ki !== false;
  const abgenommen = !!z.abgenommen_am;
  const spaeter = abgenommen ? spaetereBegonnen(d, id) : null;
  const danach = danachGeaendert(d, id);
  // Immer zu sehen. Fehlt noch etwas, ist er gesperrt, und der Grund steht daneben.
  const grund = abgenommen ? '' : laeuft ? abnahmeGrund(d, id) : warteGrund(d, id) || abnahmeGrund(d, id);
  const alle = testsVon(d, id);
  const wie = (w) => alle.filter((t) => ergebnisVon(d, t.eintrag_id) === w).length;
  const [nicht, mangel] = [abgenommen ? 0 : wie('nicht'), wie('mit Mangel')];
  const standschild = abgenommen ? gruppenschild('✓ ' + T('abgeschlossen'), 'gut') : laeuft ? gruppenschild(schnellgruppe(d).includes(e) ? etappenstandwort(d, e) : T('laeuft'), 'gelb') : gruppenschild(etappenstandwort(d, e));
  const schild = [nicht ? gruppenschild(nicht === 1 ? T('ein-test-nicht-bestanden') : T('n-tests-nicht-bestanden', nicht), 'rot') : null, mangel ? gruppenschild(T('n-mit-mangel', mangel), 'mangel') : null, standschild].filter(Boolean);
  const karte = etappengruppe(id, etappenTitel(d, e), schild, auf, () => tun.oeffneEtappe(auf ? null : id), { laeuft },
    ...(!auf ? [] : zustand.bearbeitet === id ? etappenfelder(d, e, tun) : [
      inhaltFuerNutzer(z) ? el('div', { klasse: 'fliess' }, inhaltFuerNutzer(z)) : null,
      el('p', { klasse: 'fliess' }, el('b', {}, T('fertig-wenn-3')), z.fertig_wenn || T('noch-nicht-festgelegt-kurz')),
      abgenommen ? null : etappenschritte(d, e, tun),
      kenntKiNicht(d, e) ? el('p', { klasse: 'hellfeld', id: 'kinochnicht' }, T('ki-kennt-etappe-nicht')) : null,
      danach.length ? el('p', { klasse: 'neben', id: 'etappedanach' }, T('danach-geaendert-info', danach.map((x) => T('zeichen', N(x))).join(', '))) : null,
      abgenommen ? null : offenHinweis(d, id),
      el('div', { klasse: 'reihe eng' }, knopf(T('tests-dieser-etappe'), () => tun.zeigeTests(id), 'inreiterfarbe hoch', { ...fuehrtZu('tests', id), id: 'zudentests', 'data-reiter': 'Tests' }), knopf(T('aenderungen-dieser-etappe'), () => tun.zeigeAenderungenZu(id), 'inreiterfarbe hoch', { id: 'zudenaenderungen', 'data-reiter': 'Änderungen' }),
        mitKi || abgenommen ? null : [knopf(T('plus-aenderung'), () => tun.neueAenderungAuf({ betrifft: id }), 'hoch', { id: 'etappeaenderung' }), laeuft ? knopf(T('gebaut'), () => tun.setzeSchritt(id, 'gebaut_am', !z.gebaut_am), 'hoch', { id: 'gebautknopf', 'aria-pressed': String(!!z.gebaut_am) }) : null],
        abgenommen ? null : knopf(T('etappe-abnehmen'), () => tun.nimmAb(id), 'gruen hoch', { id: 'abnehmen', sperre: grund && { grund, ausweg: laeuft && alle.length ? [T('zu-den-tests'), () => tun.zeigeTests(id)] : null } }), grund ? el('span', { klasse: 'neben', id: 'abnahmegrund' }, grund) : null, el('div', { klasse: 'luecke' }),
        abgenommen ? knopf(T('etappe-wieder-oeffnen'), () => tun.oeffneEtappeWieder(id), 'hoch', { id: 'wiederoeffnen', sperre: spaeter && { grund: T('etappe-laeuft-schon', etappenWort(d, spaeter), etappenWort(d, e)), ausweg: [T('fehler-eintragen'), () => tun.neueAenderungAuf({ klasse: 'fehler', betrifft: id })] } })
          : knopf(T('bearbeiten'), () => tun.bearbeite(id), 'hoch', { id: 'bearbeiten', 'aria-label': T('bearbeiten-2') + N(e) }))]));
  karte.dataset.stand = stand.toLowerCase();
  return karte;
}

const FARBE_ART = { Neu: 'gut', 'Geändert': 'gelb', Gleich: '', Bleibt: '', Doppelt: 'gelb' };
const PLANVERSUCH = () => T('dein-plan-hat-nicht-das');

// Was im Feld steht: '', leer, eigener, nichts, fragen oder plan
function planLage(d, zustand) {
  if (!zustand.roh2.plan.trim()) return { art: 'leer' };
  const { eigener, text } = ohneEigenenPrompt(zustand.roh2.plan);
  if (eigener) return { art: 'eigener' };
  const q = deutePlan(d, text);
  return { art: q.zahl ? 'plan' : q.fragen.some((y) => !y.schon) ? 'fragen' : 'nichts', q, text };
}

// Der Knopf liest das Feld immer selbst noch einmal und zeigt dann den ganzen Vorschlag.
function planknopf(d, zustand, tun) {
  const { art } = planLage(d, zustand);
  return knopf(T('einfuegen-und-weiter'), () => {
    const feld = document.getElementById('planroh');
    if (feld) zustand.roh2.plan = feld.value;
    tun.zeigePlanvorschlag();
  }, art === 'plan' && zustand.planAuf ? 'hoch' : 'blau hoch', { id: 'plandurch' });
}

function planErgebnis(d, zustand, tun) {
  const raum = el('div', { klasse: 'stapel', id: 'planergebnis' });
  const { art, q } = planLage(d, zustand);
  if (art === 'leer') { if (wartendeAntwort(zustand, d) === 'plannochmal') raum.append(el('p', { klasse: 'hellfeld', role: 'status', id: 'plannochmal' }, el('b', {}, T('plan-noch-einmal') + '.'), ' ', T('plan-noch-einmal-satz'))); if (zustand.planAuf) raum.append(feldLeer()); return raum; }
  if (art === 'eigener') { raum.append(eigenerPrompt()); return raum; }
  if (art !== 'nichts') {
    const [e, f] = [q.zahl, q.fragen.filter((y) => !y.schon).length];
    raum.append(el('p', { role: 'status', id: 'planerkannt' }, el('b', {}, T('antwort-erkannt')), erkannteZahlen([e, mehrzahl(e, T('etappe-3'), T('etappen'))], [f, mehrzahl(f, T('frage'), T('fragen'))]), ' ', T('noch-ist-nichts-uebernommen')), ...q.hinweise.map((h) => el('p', { klasse: 'achtungzeile' }, symbol('warnung', 22), h)));
    return raum;
  }
  raum.append(passtNicht(q.fragen.length ? T('die-fragen-kennst-du-schon') : T('keine-antwort-im-format'), fuerKi(zustand, 'plan', PLANVERSUCH), tun), ...q.hinweise.map((h) => el('p', { klasse: 'klein' }, h)));
  return raum;
}

// ---------- Vom eingefügten Plan bis zur Freigabe ----------
export const ablaufsicht = (titel, satz, knoepfe, ...x) => el('main', { klasse: 'mitte ablaufseite' }, el('div', { klasse: 'seitenkopf' }, el('h1', { id: 'listentitel', tabindex: '-1' }, titel), satz ? el('p', { klasse: 'neben' }, satz) : null, knoepfe ? el('div', { klasse: 'reihe eng' }, knoepfe) : null), ...x.flat(4));

// Eine Frage nach der anderen. Danach kommt von selbst der Plan.
export function planfragenseite(d, zustand, tun) {
  const alle = durchgangsliste(d).filter((x) => x.orte.includes(IM_PLAN) && x.stand !== 'spaeter');
  const x = alle.find((y) => y.stand === 'offen');
  return x ? ablaufsicht(T('eintrag-von', alle.indexOf(x) + 1, alle.length), '', null, kiHinweis(), einzelneFrage(d, x, zustand, tun)) : null;
}

// „Passt dieser Plan?“
function planvorschlag(d, q, tun) {
  const nummern = vorschaunummern(d, q.zeilen);
  const neuer = etappenVon(d).length > 0;
  return ablaufsicht(T('passt-dieser-plan'), T('lies-die-etappen-durch'), [knopf(T('plan-uebernehmen-und'), tun.nimmPlan, 'weiter gross', { id: 'planuebernehmen' }), knopf(T('etwas-passt-nicht'), tun.verwirfPlan, 'gross', { id: 'planverwerfen' })], kiHinweis(),
    q.hinweise.map((h) => el('p', { klasse: 'achtungzeile' }, symbol('warnung', 22), h)),
    q.zeilen.map((z) => el('section', { klasse: 'karte planzeile' }, el('div', { klasse: 'reihe eng' }, el('h2', {}, nummern.get(z) ? T('etappe-n-name', nummern.get(z), z.name) : z.name), neuer ? el('b', { klasse: 'art ' + FARBE_ART[z.art] }, W(z.art)) : null), z.neu && z.neu.fertig ? el('p', {}, el('b', {}, T('fertig-wenn-2')), ' ', z.neu.fertig) : null, z.text ? el('p', { klasse: 'klein' }, z.text) : null)));
}

// „Der Plan steht fest“, bis die Gesamtausgabe geholt ist
function planSteht(d, tun) {
  const leer = offenePunkte(d);
  return ablaufsicht(T('der-plan-steht-fest'), '', null,
    leer.length ? el('div', { klasse: 'karte gelbkarte reihe tunrand', id: 'vorhernoch' }, el('b', { klasse: 'luecke' }, leer.length === 1 ? T('vorher-noch-1') : T('vorher-noch-n', leer.length)), knopf(T('zu-den-punkten'), () => tun.geheZiel('punkt', leer[0].id), 'hoch', { ...fuehrtZu('punkt', leer[0].id), id: 'zuleeren' })) : null,
    el('section', { klasse: 'karte gutkarte', id: 'freigabekarte', 'aria-label': T('der-plan-steht-fest') }, el('h2', {}, T('als-naechstes-bauen')), el('p', {}, beschildert(T('ab-jetzt-etappe-fuer-etappe'))), el('div', { klasse: 'reihe eng' }, knopf(T('weiter-zum-bauen') + ' →', () => tun.zurSchleife(), 'weiter', { ...fuehrtZu('schleife'), id: 'weiterbauen' }))));
}

function planuebergabe(p, zustand, tun) {
  const d = p.daten;
  const feld = el('textarea', { id: 'planroh', klasse: 'rohtext', 'aria-label': T('plan-der-ki'), placeholder: T('hier-hineinklicken'), beiInput: () => { zustand.planAuf = false; tun.setzeRoh('plan', feld.value); } });
  feld.value = zustand.roh2.plan;
  return uebergabe({ schluessel: 'plan', was: T('die-ki-teilt-den-bau'), einstellen: etappenVon(d).length ? null : el('div', {}, knopf(T('etappe-selbst-anlegen'), () => tun.neueEtappe(), '', { id: 'selbstanlegen' })), start: 'Planauftrag.md', gib: (wie) => tun.gibAuftrag('plan', wie), bekommst: T('zurueck-plan'),
    unten: [hauptprojektZeile(d, zustand.projekte), standmitgabe(d), abgewaehltesGehtMit(d, zustand, tun, T('im-planauftrag'))], danach: { inhalt: antwortkasten({ schluessel: 'plan', feld, ergebnis: planErgebnis(d, zustand, tun), los: planknopf(d, zustand, tun), waehle: (f) => tun.rohdatei('plan', f), weiter: () => { const l = planLage(d, zustand); if (['fragen', 'plan'].includes(l.art) && !l.q.hinweise.length) document.getElementById('plandurch').click(); } }, zustand, tun) } }, zustand, tun);
}

export function ansichtPlan(p, zustand, tun) {
  const d = p.daten;
  if (bautAusGesamt(d, zustand)) return bauenseite(p, zustand, tun);
  const runde = rundenansicht(d, 'Plan', zustand, tun);
  if (runde) return runde;
  const etappen = etappenVon(d);
  const ki = kiOffen(d, 'plan');
  const offen = offenePunkte(d);
  const frueh = !etappen.length && offen.length > 0 && !istUebersprungen(d, 'Planen');
  // Ist alles abgeschlossen, drängt hier nichts mehr. Die KI-Knöpfe sind dann hell.
  const rahmen = (...x) => el('div', { klasse: 'zweiteilig' }, el('main', { klasse: 'mitte' + (wegVon(d).name === null ? ' planfertig' : '') }, ...x.flat(3)), planrand(d, zustand, tun));
  const lage = planLage(d, zustand);
  const wartet = lage.art === 'plan';
  const frage = !etappen.length || wartet ? planfragenseite(d, zustand, tun) : null;
  if (frage) return frage;
  if (zustand.stufe.Plan === 'steht' && frischFreigegeben(d)) return planSteht(d, tun);
  if (wartet && zustand.planAuf && (!etappen.length || zustand.stufe.Plan === 'ki')) return planvorschlag(d, lage.q, tun);
  if (zustand.stufe.Plan === 'ki' || (!etappen.length && ki && d.PROJEKT[0].mit_ki !== false && !frueh)) {
    const abgelegt = !etappen.length && d.EINTRAG.some((x) => x.art === 'etappe' && x.ablage !== 'aktiv');
    return ablaufsicht(T('in-welcher-reihenfolge'), '', etappen.length || frueh ? knopf(T('zurueck-zum-plan'), () => tun.stufe2('Plan', null), 'gross', { id: 'stufezurueck' }) : null, kiTor(d, 'plan', T('plan-von-einer-ki'), tun, planuebergabe(p, zustand, tun)), abgelegt ? planrand(d, zustand, tun) : null);
  }
  const auf = () => tun.stufe2('Plan', 'ki');
  const fragen = offenesFeld(d, IM_PLAN, zustand, tun, T('fragen-zum-plan'));
  const selbst = knopf(T('etappe-selbst-anlegen'), () => tun.neueEtappe(), ki ? '' : 'blau hoch', { id: 'selbstanlegen' });
  if (!etappen.length) {
    const wartend = wartet;
    const alle = eintraegeVon(d, 'vorgabe').length;
    return rahmen(titelreihe(d, frueh ? T('der-plan-kommt-wenn-deine') : T('in-welcher-reihenfolge'), zustand, tun, hilfezeichen('k-plan', T('der-plan'), tun)), fragen,
      el('p', { klasse: 'neben hilfe' }, frueh ? T('von-punkten-sind', alle - offen.length, alle) : T('jede-etappe-ergibt-etwas', ki ? T('eine-ki-liest-deine') : T('teile-die-arbeit-in'))),
      ki || d.PROJEKT[0].mit_ki === false ? kiTor(d, 'plan', T('plan-vorschlagen-lassen'), tun, schrittstart('plan', wartend ? T('dein-plan-ist-da') : T('plan-vorschlagen-lassen'), wartend ? T('dein-plan-ist-da-satz') : T('datei-holen-der-ki-geben'), zustand, wartend ? () => { zustand.planAuf = true; auf(); } : auf, { fest: wartend, klasse: frueh ? 'rahmen hoch' : 'blau hoch' })) : null, el('div', {}, selbst), el('p', {}, hilfelink(ki ? 'k-klemmt' : 'a-ohneki', ki ? T('es-erscheinen-keine') : null, tun, ki ? T('es-erscheinen-keine-2') : null)), artVon(d) === 'haupt' ? teilstandkarte(d, zustand, tun) : null);
  }
  const neu = knopf(T('plan-neu-vorschlagen'), auf, 'ki gross', { id: 'start-plan' });
  return rahmen(titelreihe(d, T('plan'), zustand, tun, { satz: etappen.every((e) => zusatzMit(d, e.eintrag_id).abgenommen_am) ? null : T(schnellEtappen(d).length ? 'plan-schnell-satz' : 'eine-etappe-nach-der-2'), knoepfe: ki ? neu : null }), fragen,
    istFrei(d) ? null : el('section', { klasse: 'karte offenkarte handlung reihe', 'aria-label': T('plan-freigeben') }, el('div', { klasse: 'luecke' }, el('b', {}, T('der-plan-ist-noch-nicht')), el('br'), T('passt-die-reihenfolge-dann')), knopf(T('plan-freigeben'), tun.gibPlanFrei, 'blau hoch', { id: 'planfrei' })),
    etappen.map((e) => etappenkarte(d, e, zustand, tun)), artVon(d) === 'haupt' ? teilstandkarte(d, zustand, tun) : null);
}
export const frischPlan = (p, zustand, tun) => [['.punkte', planrand(p.daten, zustand, tun)], ['#planergebnis', planErgebnis(p.daten, zustand, tun)], ['#plandurch', planknopf(p.daten, zustand, tun)]];
