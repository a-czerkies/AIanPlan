// „Entwürfe“ bei „Projektmanagement“: Raumplan, Einladung, Kostenplan. Jede Datei bis 10 MB.
// Bilder stehen hier, PDFs öffnen sich im Browser. Alles andere, auch HTML und SVG, lässt sich nur herunterladen.
import { N, T } from '../logik/sprache.mjs';
import { ablagefeld, beschreibungsfeld, bildAdresse, el, knopf, symbol } from './bau.mjs';
import { ablageknoepfe, leistentitel, namensfeld, notizfeld, randleiste, randpunkt, titelfeld, titelreihe } from './liste.mjs';
import { eintraegeVon, eintragMit } from '../logik/eintraege.mjs';
import { groesseAlsText } from '../logik/projekt.mjs';
import { gewaehlteVariante, variantenVon, verworfeneVarianten } from '../logik/plan.mjs';
import { dateiart } from '../logik/pmentwurf.mjs';

const anhangZu = (d, v) => d.ANHANG.find((x) => x.anhang_id === v.anhang_id) || null;
const entwurfstand = (d, id) => (!variantenVon(d, id).length ? ['leer', T('noch-keine-datei')] : gewaehlteVariante(d, id) ? ['gut', T('entwurf-bestaetigt')] : ['entwurf', T('noch-nicht-bestaetigt')]);

function pmentwurfsrand(d, zustand, tun) {
  const wahl = zustand.ablage ? '' : zustand.wahl['Entwürfe'];
  const alle = eintraegeVon(d, 'ansicht');
  const offen = alle.some((e) => entwurfstand(d, e.eintrag_id)[0] !== 'gut');
  return randleiste(d, zustand, tun, [leistentitel(T('entwuerfe')), alle.length ? randpunkt('alle', offen ? 'entwurf' : 'gut', T('alles'), '', !wahl && !zustand.ablage, tun.alleSeiten, T('alle-entwuerfe-nebeneinander')) : null,
    ...alle.map((e) => { const [art, info] = entwurfstand(d, e.eintrag_id); return randpunkt(e.eintrag_id, art, N(e), '', wahl === e.eintrag_id, () => tun.waehleEintrag(e.eintrag_id), info); }), namensfeld(T('plus-entwurf'), T('name-des-entwurfs'), zustand, tun, tun.neueAnsicht)]);
}

function entwurfkarte(p, e, v, zustand, tun, { ganz = false, fassung = '' } = {}) {
  const d = p.daten;
  const a = anhangZu(d, v);
  const bytes = a && p.anhaenge.get(a.anhang_id);
  const art = dateiart(a ? a.name : '', a ? a.medientyp : '');
  const name = N(e) + (fassung ? ', ' + fassung : '');
  const zeichen = () => el('div', { klasse: 'dateibild ' + art.farbe }, symbol('dokument', 72), el('b', {}, art.wort));
  return el('article', { klasse: 'karte variante pmentwurf', id: 'bild-' + v.variante_id, tabindex: '-1', 'aria-label': name },
    el('div', { klasse: 'reihe eng' }, ganz ? el('b', { klasse: 'luecke' }, fassung || N(e)) : el('button', { type: 'button', klasse: 'bildname luecke', title: T('entwurf-oeffnen'), beiClick: () => tun.waehleEintrag(e.eintrag_id) }, N(e) + (fassung ? ', ' + fassung : '')), el('span', { klasse: 'schild ' + (v.gewaehlt ? 'gutschild' : 'gelbschild') }, v.gewaehlt ? T('entwurf-bestaetigt') : T('entwurf-wort'))),
    el('p', { klasse: 'neben dateizeile' }, a ? a.name + ' · ' + groesseAlsText(a.groesse_bytes || 0) : T('datei-wort')),
    !bytes ? el('p', { klasse: 'neben innenabstand' }, T('der-inhalt-von-fehlt', a ? a.name : T('datei-wort'))) : art.art === 'bild' ? el('button', { type: 'button', klasse: 'bildknopf', 'aria-label': T('bild-gross-ansehen', name), beiClick: () => tun.zeigeBild(a, name) }, el('img', { src: bildAdresse(bytes, a.medientyp), alt: a.beschreibung ? name + ': ' + a.beschreibung : name })) : zeichen(),
    ganz && a && art.art === 'bild' ? beschreibungsfeld(a.anhang_id, a.beschreibung, name, (x) => tun.setzeBeschreibung('ANHANG', a.anhang_id, x)) : null,
    el('div', { klasse: 'reihe eng' }, bytes && art.art === 'pdf' ? knopf(T('oeffnen-2'), () => tun.oeffneAnhang(a), 'hoch', { 'aria-label': T('oeffnen', a.name) }) : null, bytes && art.art === 'bild' ? knopf(T('gross-ansehen'), () => tun.zeigeBild(a, name), 'hoch', { 'aria-label': T('gross-ansehen') + ': ' + name }) : null, a ? knopf(T('herunterladen'), () => tun.sichereAnhang(a), 'hoch', { 'aria-label': T('herunterladen-2', a.name) }) : null,
      v.gewaehlt ? null : knopf(T('entwurf-bestaetigen'), () => tun.bestaetigeEntwurf(v.variante_id), 'gruen hoch', { id: 'bestaetige-' + v.variante_id, 'aria-label': T('entwurf-bestaetigen') + ': ' + name }), knopf(T('verwerfen'), () => tun.verwirfVariante(v.variante_id), 'rahmenrot hoch', { id: 'verwirf-' + v.variante_id, 'aria-label': T('verwerfen') + ': ' + name })));
}
const karten = (p, e, zustand, tun, ganz) => { const l = variantenVon(p.daten, e.eintrag_id); return l.map((v, i) => entwurfkarte(p, e, v, zustand, tun, { ganz, fassung: l.length > 1 ? T('fassung-n', i + 1) : '' })); };
const leererEntwurf = (e, tun) => el('article', { klasse: 'karte variante leer pmentwurf', id: 'leer-' + e.eintrag_id, tabindex: '-1', 'aria-label': N(e) }, el('button', { type: 'button', klasse: 'bildname', title: T('entwurf-oeffnen'), beiClick: () => tun.waehleEintrag(e.eintrag_id) }, N(e)), el('p', { klasse: 'neben' }, T('noch-keine-datei')), el('div', {}, knopf(T('dateien-auswaehlen'), () => tun.entwurfsdateienWaehlen(e.eintrag_id), 'hoch', { 'aria-label': T('dateien-auswaehlen') + ': ' + N(e) })));
const verworfeneDateien = (p, alle, tun) => { const l = alle.flatMap((e) => verworfeneVarianten(p.daten, e.eintrag_id).map((v) => [e, v, anhangZu(p.daten, v)])); return !l.length ? null : el('section', { klasse: 'karte innen verworfen stapel eng', 'aria-label': T('verworfene-dateien') }, el('b', {}, T('verworfene-dateien')), l.map(([e, v, a]) => el('div', { klasse: 'reihe eng' }, el('span', { klasse: 'luecke' }, N(e) + (a ? ', ' + a.name : '')), knopf(T('wieder-holen'), () => tun.holeVariante(v.variante_id), '', { 'aria-label': T('wieder-holen') + ': ' + N(e) + (a ? ', ' + a.name : '') })))); };

function dateienflaeche(tun, id = null) {
  const f = ablagefeld('ablage dateienablage', (l) => tun.entwurfsdateien(l, id));
  f.append(el('span', { klasse: 'luecke' }, T('dateien-hierher-10mb')), knopf(T('dateien-auswaehlen'), () => tun.entwurfsdateienWaehlen(id), 'hoch', { id: 'bildwahl' }));
  return [f, el('p', { klasse: 'neben' }, T('bilder-direkt-pdf-browser'))];
}

export function ansichtPmEntwuerfe(p, zustand, tun) {
  const d = p.daten;
  const alle = eintraegeVon(d, 'ansicht');
  const e = eintragMit(d, zustand.wahl['Entwürfe']);
  const rahmen = (...x) => el('div', { klasse: 'zweiteilig' }, el('main', { klasse: 'mitte pmentwuerfe' }, ...x.flat(3)), pmentwurfsrand(d, zustand, tun));
  if (e && e.art === 'ansicht' && e.ablage === 'aktiv') return rahmen(el('div', {}, knopf('← ' + T('alle-entwuerfe'), tun.alleSeiten, '', { id: 'alleseiten' })), titelreihe(d, N(e), zustand, tun), variantenVon(d, e.eintrag_id).length > 1 ? el('p', { klasse: 'neben' }, T('nur-eine-fassung-gilt')) : null,
    variantenVon(d, e.eintrag_id).length ? el('div', { klasse: 'varianten' }, karten(p, e, zustand, tun, true)) : null, dateienflaeche(tun, e.eintrag_id), verworfeneDateien(p, [e], tun), notizfeld(d, e, T('worauf-kommt-es-an'), tun, { id: 'gefaellt' }), el('div', { klasse: 'feld' }, el('b', {}, T('name-des-entwurfs')), titelfeld(e, tun)), ablageknoepfe(e, tun));
  return rahmen(titelreihe(d, T('entwuerfe'), zustand, tun, { satz: T('pm-entwuerfe-satz'), knoepfe: [knopf(T('plus-datei-bild-skizze'), () => tun.entwurfsdateienWaehlen(), 'gross', { id: 'entwurfdazu' })] }),
    alle.length ? el('div', { klasse: 'varianten' }, alle.map((x) => { const l = karten(p, x, zustand, tun, false); return l.length ? l : leererEntwurf(x, tun); })) : null, dateienflaeche(tun), verworfeneDateien(p, alle, tun));
}
export const frischPmEntwuerfe = (p, zustand, tun) => [['.punkte', pmentwurfsrand(p.daten, zustand, tun)]];
