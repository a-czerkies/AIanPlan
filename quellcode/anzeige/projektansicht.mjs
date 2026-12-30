// Verteilt auf die Reiter und zeigt die Suche.
import { N, T, W, zeigeText } from '../logik/sprache.mjs';
import { el, symbol } from './bau.mjs';
import { ansichtAufgaben, frischAufgaben } from './aufgaben.mjs';
import { ansichtIdeen, frischIdeen } from './ideen.mjs';
import { ansichtAenderungen, frischAenderungen } from './aenderungen.mjs';
import { ansichtPlan, frischPlan } from './begleitung.mjs';
import { ansichtTests, frischTests } from './testreiter.mjs';
import { ansichtEntwuerfe, frischEntwuerfe } from './entwuerfe.mjs';
import { ansichtAblage, randleiste } from './liste.mjs';
import { ansichtVorgaben, frischVorgaben } from './vorgaben.mjs';
import { ansichtProjektverlauf, frischVerlauf } from './projektverlauf.mjs';
import { ansichtTermine, frischTermine } from './termine.mjs';
import { ansichtPmAufgaben, frischPmAufgaben } from './pmaufgaben.mjs';
import { ansichtPmPlan, frischPmPlan } from './pmplan.mjs';
import { ansichtPmUebergabe } from './pmuebergabe.mjs';
import { ansichtPmDurchgang } from './pmdurchgang.mjs';
import { istPm } from '../logik/projekt.mjs';
import { frischRunde } from './runde.mjs';
import { kaertchenreihe } from './verknuepfung.mjs';
import { ergebnisDerIdee, verknuepftMit } from '../logik/verknuepfung.mjs';
import { sucheImProjekt } from '../logik/suche.mjs';
import { ansichtPmEntwuerfe, frischPmEntwuerfe } from './pmentwuerfe.mjs';
import { ansichtPmNeues } from './pmneues.mjs';
import { ansichtKalender } from './kalender.mjs';
import { ansichtPmVorschau } from './pmvorschau.mjs';
import { ansichtVomHauptGeholt, ansichtVonTeilenGeholt } from './austausch.mjs';
import { ansichtStandAbgeben, ansichtTeilstaende } from './teilstand.mjs';
import { artVon, reiterName } from '../logik/team.mjs';

const ANSICHTEN = { Vorgaben: [ansichtVorgaben, frischVorgaben], 'Entwürfe': [ansichtEntwuerfe, frischEntwuerfe], Plan: [ansichtPlan, frischPlan], Projektverlauf: [ansichtProjektverlauf, frischVerlauf], Tests: [ansichtTests, frischTests], Ideen: [ansichtIdeen, frischIdeen], 'Änderungen': [ansichtAenderungen, frischAenderungen], Aufgaben: [ansichtAufgaben, frischAufgaben] };

// Bei „Projektmanagement“ sehen diese Reiter anders aus.
const PM_ANSICHTEN = { 'Entwürfe': [ansichtPmEntwuerfe, frischPmEntwuerfe], Plan: [ansichtPmPlan, frischPmPlan], Termine: [ansichtTermine, frischTermine], Aufgaben: [ansichtPmAufgaben, frischPmAufgaben] };
// Hin und zurück mit der KI steht in dem Reiter, aus dem es kommt. Wer den Reiter anklickt, verlässt die Seite.
const PM_SEITEN = { neues: ansichtPmNeues, uebergabe: ansichtPmUebergabe, gefunden: ansichtPmDurchgang, plan: ansichtPmVorschau, kalender: ansichtKalender };
const pmSeite = (d, zustand) => (istPm(d) && zustand.pmseite && (zustand.reiter === 'Vorgaben' ? zustand.teil === 'pm' : zustand.stufe[zustand.reiter] === 'pm') ? PM_SEITEN[zustand.pmseite.wo] : null);
// Die Seiten zum Austausch stehen in dem Reiter, aus dem man kam: [Projektart, Ansicht, ob es dort etwas zu zeigen gibt]
const AUSTAUSCHSEITEN = { geholt: ['teil', ansichtVomHauptGeholt, (z) => !!z.geholt && !!z.geholt.abgabe], standabgeben: ['teil', ansichtStandAbgeben, () => true], teilstaende: ['haupt', ansichtTeilstaende, () => true], teilgeholt: ['haupt', ansichtVonTeilenGeholt, (z) => !!z.geholt && !!z.geholt.teile] };
const passtAustausch = (d, zustand, reiter) => { const s = AUSTAUSCHSEITEN[zustand.stufe[reiter]]; return !!s && s[0] === artVon(d) && s[2](zustand); };
export const austauschseiteJetzt = (d, zustand) => (passtAustausch(d, zustand, zustand.reiter) ? zustand.stufe[zustand.reiter] : '');
// Gibt es die Seite nicht mehr, zeigt der Reiter wieder seine Liste.
export function vergissAlteAustauschseiten(d, zustand) {
  const alt = Object.keys(zustand.stufe).filter((reiter) => AUSTAUSCHSEITEN[zustand.stufe[reiter]] && !passtAustausch(d, zustand, reiter));
  if (alt.length) zustand.stufe = { ...zustand.stufe, ...Object.fromEntries(alt.map((reiter) => [reiter, null])) };
}
const ansichtZu = (d, reiter, zustand = null) => (zustand && austauschseiteJetzt(d, zustand) ? [AUSTAUSCHSEITEN[austauschseiteJetzt(d, zustand)][1], () => []] : null) || (zustand && pmSeite(d, zustand) ? [pmSeite(d, zustand), () => []] : null) || (istPm(d) && PM_ANSICHTEN[reiter]) || ANSICHTEN[reiter] || ANSICHTEN.Vorgaben;

export function ansichtProjekt(p, zustand, tun) {
  const d = p.daten;
  const verknuepft = (e) => { const x = e.art === 'idee' ? ergebnisDerIdee(d, e.eintrag_id) : e.art === 'test' ? verknuepftMit(d, e.eintrag_id) : null; return x ? el('div', { klasse: 'feld volle' }, kaertchenreihe(d, [x], zustand, tun)) : null; };
  return zustand.ablage ? ansichtAblage(p, zustand, tun, randleiste(d, zustand, tun, null), verknuepft) : ansichtZu(d, zustand.reiter, zustand)[0](p, zustand, tun);
}

function frischesArchiv(p, zustand, tun) {
  const neu = ansichtProjekt(p, zustand, tun);
  return ['#eintragsliste', '#filterteil'].map((wo) => [wo, neu.querySelector(wo)]).filter(([, x]) => x);
}

// Beim Schreiben werden nur diese Teile erneuert, damit das Textfeld unberührt bleibt.
// Im Archiv gilt das nur für die Suche in der Liste.
export const frischeTeile = (p, zustand, tun) => (zustand.ablage ? document.activeElement && document.activeElement.id === 'listensuche' ? frischesArchiv(p, zustand, tun) : [] : [...ansichtZu(p.daten, zustand.reiter, zustand)[1](p, zustand, tun), ...frischRunde(p, zustand, tun)]);

const HOECHSTENS = 12;

export function suchfeld(p, tun) {
  const liste = el('div', { klasse: 'treffer', id: 'treffer', hidden: true });
  const zeige = () => {
    const treffer = feld.value.trim() ? sucheImProjekt(p.daten, feld.value) : null;
    liste.hidden = !treffer;
    feld.setAttribute('aria-expanded', String(!!treffer));
    if (!treffer) return;
    liste.replaceChildren(...(treffer.length ? [el('p', { role: 'status' }, treffer.length === 1 ? T('ein-treffer-fuer', feld.value.trim()) : T('n-treffer-fuer', treffer.length, feld.value.trim()))] : []), ...treffer.slice(0, HOECHSTENS).map((t) => el('button', { type: 'button', klasse: 'trefferzeile', beiClick: () => (t.verlauf ? tun.zeigeVerlauf(t.id) : tun.zeigeEintrag(t.id)) },
      el('span', { klasse: 'trefferreiter', 'data-reiter': t.reiter }, reiterName(p.daten, t.reiter)), el('span', { klasse: 'treffertext' }, el('b', {}, t.verlauf ? zeigeText(t.titel) : N(t)), t.archiv ? el('span', { klasse: 'klein' }, T('im-archiv-3')) : null, t.ausschnitt ? el('span', { klasse: 'klein ausschnitt' }, t.verlauf ? zeigeText(t.ausschnitt) : t.ausschnitt) : null))),
    ...(treffer.length ? [] : [el('p', {}, T('nichts-gefunden'))]), ...(treffer.length > HOECHSTENS ? [el('p', { klasse: 'klein' }, T('noch-weitere-schreib-mehr', treffer.length - HOECHSTENS))] : []));
  };
  const feld = el('input', { type: 'search', id: 'suche', placeholder: T('suchen-kurz'), 'aria-label': T('im-projekt-suchen'), autocomplete: 'off', 'aria-controls': 'treffer', 'aria-expanded': 'false', beiInput: zeige, beiFocus: zeige });
  const huelle = el('div', { klasse: 'suchplatz', role: 'search', id: 'suchplatz',
    beiKeydown: (e) => {
      const alle = [feld, ...liste.querySelectorAll('button')];
      const weg = { ArrowDown: 1, ArrowUp: -1 }[e.key];
      if (e.key === 'Escape') { e.preventDefault(); feld.value = ''; zeige(); feld.focus(); } else if (weg && !liste.hidden) { e.preventDefault(); alle[Math.min(alle.length - 1, Math.max(0, alle.indexOf(document.activeElement) + weg))].focus(); } else if (e.key === 'Enter' && e.target === feld && alle[1]) { e.preventDefault(); alle[1].click(); }
    },
    beiFocusout: (e) => { if (!huelle.contains(e.relatedTarget)) { liste.hidden = true; feld.setAttribute('aria-expanded', 'false'); } } }, symbol('lupe', 19), feld, liste);
  return huelle;
}
