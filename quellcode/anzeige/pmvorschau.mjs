// „Projektmanagement“: Fragen zum Plan, „Passt dieser Plan?“ und „Der Plan steht fest“.
import { N, T, W } from '../logik/sprache.mjs';
import { el, kiHinweis, knopf, symbol } from './bau.mjs';
import { fuehrtZu } from './ziel.mjs';
import { ablaufsicht, planfragenseite } from './begleitung.mjs';
import { ansichtPmUebergabe } from './pmuebergabe.mjs';
import { eintragMit } from '../logik/eintraege.mjs';
import { etappenVon } from '../logik/plan.mjs';
import { tagWort } from '../logik/termine.mjs';
import { deutePmPlan, planDa, pmVorschaunummern } from '../logik/pmplanvorschlag.mjs';

const VORSCHAUFARBE = { Neu: 'gut', 'Geändert': 'gelb', Doppelt: 'gelb' };
const zeitraumZeile = (n) => (!n.von_am && !n.bis_am ? null : [n.von_am ? T('von-wort') + ' ' + tagWort(n.von_am) : '', n.bis_am ? T('bis-klein', tagWort(n.bis_am)) : ''].filter(Boolean).join(' '));

export function ansichtPmVorschau(p, zustand, tun) {
  const d = p.daten;
  if (zustand.pmseite.teil === 'steht') return ablaufsicht(T('der-plan-steht-fest'), '', null, el('section', { klasse: 'karte gutkarte', id: 'freigabekarte' }, el('h2', {}, T('als-naechstes-umsetzen')), el('p', {}, T('ab-jetzt-umsetzen')), el('div', { klasse: 'reihe eng' }, knopf(T('weiter-zum-plan') + ' →', () => tun.zeigeReiter('Plan'), 'weiter', { ...fuehrtZu('plan'), id: 'weiterzumplan' }))));
  const frage = planfragenseite(d, zustand, tun);
  if (frage) return frage;
  const runde = planDa(d);
  if (!runde) return ansichtPmUebergabe(p, { ...zustand, pmseite: { ...zustand.pmseite, wo: 'uebergabe', art: 'plan', vorne: true, nochmal: true } }, tun);
  const q = deutePmPlan(d, runde);
  const nummern = pmVorschaunummern(d, q.zeilen);
  const vorhanden = etappenVon(d).length > 0;
  return ablaufsicht(T('passt-dieser-plan'), T('pmplan-lies-durch'), [knopf(T('plan-uebernehmen-und'), () => tun.nimmPmPlan(), 'weiter gross', { id: 'planuebernehmen' }), knopf(T('etwas-passt-nicht'), () => tun.verwirfPmPlan(), 'gross', { id: 'planverwerfen' })], kiHinweis(),
    q.hinweise.map((h) => el('p', { klasse: 'achtungzeile' }, symbol('warnung', 22), h)),
    q.zeilen.map((z) => el('section', { klasse: 'karte planzeile' }, el('div', { klasse: 'reihe eng' }, el('h2', {}, nummern.get(z) ? T('etappe-n-name', nummern.get(z), z.name) : z.name), vorhanden ? el('b', { klasse: 'art ' + (VORSCHAUFARBE[z.art] || '') }, W(z.art)) : null),
      z.neu ? [zeitraumZeile(z.neu) ? el('p', {}, zeitraumZeile(z.neu)) : null, z.neu.inhalt ? el('p', { klasse: 'fliess' }, z.neu.inhalt) : null, z.neu.fertig_wenn ? el('p', { klasse: 'fliess' }, el('b', {}, T('fertig-wenn-2')), ' ', z.neu.fertig_wenn) : null] : null,
      z.dazu.length ? el('p', {}, el('b', {}, T('gehoert-dazu')), ' ', z.dazu.map((id) => N(eintragMit(d, id))).join(', ')) : null, z.text ? el('p', { klasse: 'klein' }, z.text) : null)));
}
