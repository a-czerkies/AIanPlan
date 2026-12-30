// Was wann an welches Teilprojekt abgegeben, dort erledigt, wieder geöffnet oder zurückgezogen wurde. Für Projektverlauf, Dokumentation und Bericht. Reine Logik.
import { N, T } from './sprache.mjs';
import { eintragMit, istAbgeschlossen } from './eintraege.mjs';
import { heuteTag } from './heute.mjs';
import { tagFuerKi } from './pmstand.mjs';
import { artVon } from './team.mjs';
import { teilprojektVon, teilprojektname } from './zuordnung.mjs';

const tagVonZeit = (zeit) => heuteTag(new Date(zeit));
// abgegeben_am rückt mit jeder neuen Fassung weiter. Wann es zuerst hinausging, steht im Projektverlauf.
function zuerstAbgegeben(daten, a) {
  const ende = '“ an „' + a.teilprojekt_name + '“ abgegeben';
  const zeiten = daten.VERLAUF.filter((v) => v.eintrag_id === a.eintrag_id && v.art === 'Ausgegeben' && String(v.titel).endsWith(ende)).map((v) => v.zeit).filter(Boolean).sort();
  return zeiten.pop() || a.abgegeben_am;
}
// Je Teilprojekt { id, name, eintraege: [{ id, titel, art, ereignisse: [{ was, tag }] }] }, nach Namen. Leer, wenn nichts abgegeben ist.
export function teilereignisse(daten) {
  if (artVon(daten) !== 'haupt') return [];
  const gruppen = new Map();
  for (const a of daten.ABGABE || []) {
    const e = eintragMit(daten, a.eintrag_id);
    if (!a.abgegeben_am || !a.inhalt || (e && e.ablage === 'papierkorb')) continue;
    const spaeter = [[a.dort === 'erledigt' ? 'erledigt' : a.dort === 'verworfen' ? 'verworfen' : '', a.dort_am], ['wieder', a.geoeffnet_am], ['zurueck', a.zurueckgezogen_am]].filter(([was, zeit]) => was && zeit).sort((x, y) => (x[1] < y[1] ? -1 : x[1] > y[1] ? 1 : 0));
    if (!gruppen.has(a.teilprojekt_id)) gruppen.set(a.teilprojekt_id, { id: a.teilprojekt_id, name: teilprojektname(daten, a.teilprojekt_id) || a.teilprojekt_name, eintraege: [] });
    gruppen.get(a.teilprojekt_id).eintraege.push({ id: a.eintrag_id, titel: e ? N(e) : a.inhalt.titel, art: a.art, ereignisse: [['abgegeben', zuerstAbgegeben(daten, a)], ...spaeter].map(([was, zeit]) => ({ was, tag: tagVonZeit(zeit) })) });
  }
  return [...gruppen.values()].sort((a, b) => String(a.name).localeCompare(String(b.name), 'de'));
}
const eineZeileTeil = (x) => String(x ?? '').replace(/\s+/g, ' ').trim();
// Als Text mit einer Überschrift je Teilprojekt, in der Sprache der Ausgabe
export function ereignistext(gruppen, stufe = '##') {
  const satz = (name, { was, tag }) => T({ abgegeben: 'an-teil-abgegeben-am', erledigt: 'teil-erledigt-am', verworfen: 'dort-verworfen-am', wieder: 'wieder-geoeffnet-am', zurueck: 'zurueckgezogen-am' }[was], tagFuerKi(tag), name);
  return gruppen.map((g) => { const name = eineZeileTeil(g.name); return stufe + ' ' + name + '\n\n' + g.eintraege.map((e) => '- ' + [eineZeileTeil(e.titel), ...e.ereignisse.map((x) => satz(name, x))].join(' | ')).join('\n'); }).join('\n\n');
}
export const ereignisdatei = (daten) => { const g = teilereignisse(daten); return g.length ? '# ' + T('aufgaben-bei-teilprojekten') + '\n\n' + eineZeileTeil(daten.PROJEKT[0].name) + '\n\n' + ereignistext(g) + '\n' : ''; };

// Was bei den Teilprojekten noch offen ist, je Teilprojekt { name, titel: [] }. Beim Abschließen nur ein Hinweis, er sperrt nichts.
export function nochBeiTeilen(daten) {
  if (artVon(daten) !== 'haupt') return [];
  const m = new Map();
  for (const e of daten.EINTRAG) {
    const teil = e.ablage === 'aktiv' && !istAbgeschlossen(daten, e) && teilprojektVon(daten, e.eintrag_id);
    if (teil) m.set(teil.id, { name: teil.name, titel: [...(m.get(teil.id) || { titel: [] }).titel, N(e)] });
  }
  return [...m.values()].sort((a, b) => String(a.name).localeCompare(String(b.name), 'de'));
}
export const nochBeiTeilenSatz = (daten) => { const l = nochBeiTeilen(daten); return l.length ? T('bei-teilprojekten-noch-offen', l.map((x) => eineZeileTeil(x.name) + ' (' + x.titel.slice(0, 3).map(eineZeileTeil).join(', ') + (x.titel.length > 3 ? ' ' + T('und-weitere-2', x.titel.length - 3) : '') + ')').join(', ')) : ''; };
// Gehört eine Zeile im Projektverlauf zu diesem Teilprojekt? Es zählt, was abgegeben oder dafür vorgesehen ist.
export const teileImVerlauf = (daten) => (artVon(daten) !== 'haupt' ? [] : teilereignisse(daten).map(({ id, name }) => ({ id, name })));
export const eintraegeBei = (daten, teilId) => new Set([...(daten.ABGABE || []).filter((a) => a.teilprojekt_id === teilId).map((a) => a.eintrag_id), ...daten.EINTRAG.filter((e) => (teilprojektVon(daten, e.eintrag_id) || {}).id === teilId).map((e) => e.eintrag_id)]);
