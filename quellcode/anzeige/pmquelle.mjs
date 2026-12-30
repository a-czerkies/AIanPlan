// Die Quelle unter einer Angabe: Unterlage, der abgeschriebene Satz und der Weg zur Unterlage. Alles aus der Antwort der KI erscheint nur als Text.
import { T } from '../logik/sprache.mjs';
import { el, gelbhinweis, knopf } from './bau.mjs';
import { pruefeAdresse, sichtbar } from '../logik/adresse.mjs';
import { satzVonEintrag, unterlagenVon } from '../logik/pmsatz.mjs';
import { mitTagworten } from '../logik/termine.mjs';

export const quelleRot = (text) => el('p', { klasse: 'klein quelle' }, text ? T('quelle-ist', mitTagworten(text)) : el('b', { klasse: 'rotwort' }, T('ohne-quelle')));
export const satzzeile = (satz) => (satz ? el('p', { klasse: 'klein quellensatz' }, T('satz-in-zeichen', satz)) : null);
// Nennt die KI zu einer Unterlage eine Adresse, öffnet sie sich nur auf Klick und nach einer Rückfrage. Eine unerlaubte steht nur als Text da.
export const unterlagenlinks = (unterlagen, tun) => unterlagen.filter((u) => u.link).map((u) => {
  let art = '';
  try { art = pruefeAdresse(u.link).art; } catch { /* wird als Text gezeigt */ }
  return art ? knopf(T('unterlage-oeffnen'), () => tun.unterlageOeffnen(u.link), 'unterlagenlink', { 'aria-label': T('unterlage-oeffnen-zu', u.name || u.kennung) }) : el('span', { klasse: 'klein fliess adressentext' }, T('unterlage-adresse-nur-text', sichtbar(u.link)));
});
const linkzeile = (unterlagen, tun) => { const l = unterlagenlinks(unterlagen, tun); return l.length ? el('div', { klasse: 'reihe eng unterlagenlinks' }, l) : null; };
// v: Vorschlag, teile: mehrere Vorschläge zu einem Eintrag
export const quelleVoll = (d, v, tun) => [quelleRot(v.fundstelle), satzzeile((v.inhalt || {}).satz), linkzeile(unterlagenVon(d, v), tun)];
export const angabequelle = (d, v, a, tun) => [quelleRot(a.quelle), satzzeile(a.satz), linkzeile(unterlagenVon(d, v, a.quellen), tun)];
export const teilequelle = (d, teile, tun) => [[...new Set(teile.map((v) => (v.inhalt || {}).satz).filter(Boolean))].map(satzzeile), linkzeile([...new Map(teile.flatMap((v) => unterlagenVon(d, v)).map((u) => [u.kennung, u])).values()], tun)];

// Einmal je Seite, oben über der Liste
export const satzhinweis = (vorschlaege) => (vorschlaege.some((v) => (v.inhalt || {}).satz || ((v.inhalt || {}).angaben || []).some((a) => a.satz)) ? el('div', { id: 'satzhinweis' }, gelbhinweis(T('satz-abgeschrieben'))) : null);

// Am übernommenen Eintrag steht der Satz zugeklappt neben der Quelle.
// auf: Die Suche hat darin etwas gefunden.
export const satzansehen = (satz, name, auf = false) => (satz ? el('details', { klasse: 'satzansehen', open: auf || null }, el('summary', { 'aria-label': T('satz-ansehen-zu', name) }, T('satz-ansehen')), satzzeile(satz)) : null);
export const quellzeile = (d, e) => (e.fundstelle ? [el('p', { klasse: 'klein quelle' }, T('quelle-ist', mitTagworten(e.fundstelle))), satzansehen(satzVonEintrag(d, e), e.titel)] : null);
