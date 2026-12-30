// Vorschläge und Fragen der KI an der Stelle, zu der sie gehören: am Punkt, unter „Zum ganzen Projekt“ oder im Plan. Ein Klick entscheidet.
import { N, T } from '../logik/sprache.mjs';
import { el, kiHinweis, knopf, symbol } from './bau.mjs';
import { nachDenPunktenZu, offenePunkteZu } from './ziel.mjs';
import { eintragMit } from '../logik/eintraege.mjs';
import { GANZES, IM_PLAN, abgelehnterVorschlag, andereWege, antwortDa, durchgangsliste, offenesAn, vorschlagstext } from '../logik/durchgang.mjs';
import { naechsterSchritt, offenePunkte } from '../logik/weg.mjs';
import { wegeVon } from '../logik/plan.mjs';
import { hatInhalt, textteile } from '../logik/projekt.mjs';
import { abschnitteVon, ohneKiAntwort, vorschlagZu } from '../logik/pruefung.mjs';

// Mehrere Fragen auf einer Seite: Die erste behält die einfache Kennung, die übrigen bekommen eine Nummer.
const kennung = (x, name) => name + (x.platz ? '-' + (x.platz + 1) : '');
const inZeichen = (daten, id) => T('zeichen', N(eintragMit(daten, id)));
const stellenart = (text) => el('span', { klasse: 'stellenart' }, text);
export const entwurfsname = (x) => (x.art === 'vorschlag' ? x.id + '|' + x.ergebnis.pruefung_id : x.id);

// Halb Geschriebenes bleibt stehen, auch wenn man zwischendurch einen anderen Punkt ansieht.
function antwortform(x, wert, tu, zustand, tun, abbrechen) {
  const f = el('textarea', { klasse: 'niedrig', id: kennung(x, 'antworttext'), rows: 3, beiInput: () => zustand.halbeAntworten.set(entwurfsname(x), f.value) });
  f.value = zustand.halbeAntworten.get(entwurfsname(x)) || wert;
  return el('form', { klasse: 'antwortzeile offen', novalidate: true, beiSubmit: (e) => { e.preventDefault(); if (f.value.trim()) tu(f.value); else f.focus(); } }, el('label', { klasse: 'feld' }, el('b', {}, T('deine-antwort')), f),
    el('div', { klasse: 'reihe eng' }, el('button', { type: 'submit', klasse: 'knopf blau hoch' }, T('eintragen')), abbrechen ? knopf(T('abbrechen'), () => tun.durchSelbst(null, x.id), 'hoch') : null));
}

// Eine Zeile mit einem Weg und einem Knopf. Die Empfehlung der KI ist blau.
const wegzeile = (x, text, satz, los, id, tu, empfohlen = false) => el('div', { klasse: 'antwortzeile' + (empfohlen ? ' vorn' : '') }, el('div', { klasse: 'luecke fliess' }, el('b', {}, text), satz ? [el('br'), satz] : null), knopf(los, tu, empfohlen ? 'blau hoch' : 'hoch', { id: kennung(x, id), 'aria-label': los === text ? null : los + ': ' + text }));

function vorschlagskarte(d, x, tun) {
  const v = x.stand === 'fertig' ? { ergebnis: x.ergebnis, heute: x.ergebnis.auswahl.basis, seitdemGeaendert: false } : vorschlagZu(d, x.id);
  const behalten = x.stand === 'fertig';
  const nimm = (was) => () => tun.durchVorschlag(x.id, was);
  const nehmen = () => knopf(T('vorschlag-nehmen'), nimm('nehmen'), 'blau hoch', { id: kennung(x, 'nehmen') });
  const geaendert = v.seitdemGeaendert ? el('p', { klasse: 'achtungzeile tunrand', role: 'note' }, symbol('warnung', 22), T('du-hast-diesen-punkt-seit')) : null;
  const warum = v.ergebnis.begruendung ? el('p', { klasse: 'fliess' }, el('b', {}, T('warum-2')), v.ergebnis.begruendung.replace(/^[-•*]\s+/, '')) : null;
  if (!hatInhalt(d, x.id)) {
    return [stellenart(T('vorschlag-der-ki')), el('h2', {}, T('uebersprungen-passt-das')),
      el('div', { klasse: 'fassung neu' }, el('b', {}, T('vorschlag-der-ki')), el('p', { klasse: 'fliess' }, v.ergebnis.vorschlag), nehmen()), warum,
      wegzeile(x, T('passt-nicht'), T('passt-nicht-satz'), T('passt-nicht'), 'passtnicht', nimm('passtnicht')), el('p', { klasse: 'neben' }, T('selbst-sagen'))];
  }
  const teile = abschnitteVon(v.heute, vorschlagstext(d, v.ergebnis));
  // Nur das Neue ist hervorgehoben. Der eigene Text steht da, wie er ist.
  const text = (seite) => teile.map((t) => [t[seite].map((y) => (y.art && seite === 'neu' ? el('mark', {}, y.text) : y.text)), t[seite + 'Nach'] || ' ']).flat(2);
  return [stellenart(T('vorschlag-der-ki')), el('h2', {}, T('soll-dein-text-genauer')), el('p', { klasse: 'neben' }, T('nebeneinander-siehst-du'), ' ', el('mark', {}, T('gelb')), ' ', T('ist-neu')), geaendert,
    el('div', { klasse: 'fassungen' },
      el('section', { klasse: 'fassung', 'aria-label': T('dein-text') }, el('b', {}, T('dein-text')), el('p', { klasse: 'fliess' }, text('alt')), knopf((behalten ? '✓ ' : '') + T('meinen-behalten'), nimm('behalten'), 'hoch' + (behalten ? ' gewaehlt' : ''), { id: kennung(x, 'behalten'), 'aria-pressed': String(behalten) })),
      el('section', { klasse: 'fassung neu', 'aria-label': T('vorschlag-der-ki') }, el('b', {}, T('vorschlag-der-ki')), el('p', { klasse: 'fliess' }, text('neu')), nehmen())),
    warum, textteile(d, x.id) > 1 ? el('p', { klasse: 'klein' }, T('texte-und-listen-dieses')) : null,
    wegzeile(x, T('beides'), T('beides-satz'), T('ergaenzen'), 'ergaenzen', nimm('ergaenzen'))];
}

const eigeneZeile = (x, wert, zustand, tun, offen, abbrechen) => (offen ? antwortform(x, wert, (t) => tun.durchFrage(x.id, t, 'eigene'), zustand, tun, abbrechen) : wegzeile(x, T('eigene-antwort'), '', T('selbst-schreiben'), 'selbstantworten', () => tun.durchSelbst(x.id)));
const empfehlungssatz = (grund) => T('empfehlung-der-ki') + '.' + (grund ? ' ' + grund : '');

function fragekarte(d, x, zustand, tun) {
  const f = x.frage;
  const bisher = f.antwort || '';
  const empfohlen = f.empfehlung && !bisher ? f.empfehlung : '';
  // Bei „nur du“ gibt es nur das eigene Feld.
  const wege = f.nur_nutzer && !bisher ? [] : [...new Set([bisher ? f.empfehlung : '', ...(f.wege || []), ...andereWege(d, f)])].filter((w) => w && w !== bisher && w !== empfohlen).slice(0, bisher || empfohlen ? 2 : 3);
  const fertige = !!(bisher || empfohlen || wege.length);
  // Ein Widerspruch nennt die Punkte, zwischen denen er besteht, und wird nur einmal beantwortet.
  const art = f.art === 'widerspruch' ? (x.punkte.length > 1 ? T('widerspruch-zwischen', x.punkte.map((id) => inZeichen(d, id)).join(T('und-3'))) : T('widerspruch-titel')) : x.orte.includes(IM_PLAN) ? T('frage-zum-plan') : T('frage-der-ki');
  const grund = f.empfehlung_grund || '';
  return [stellenart(art), el('h2', { id: kennung(x, 'frage') }, f.art === 'widerspruch' && x.punkte.length > 1 ? f.text.replace(/^(?:Punkte?|Points?)\s+\d[\d\s,&\/+]*(?:(?:und|and)\s*(?:(?:Punkte?|Points?)\s+)?\d+)*\s*:\s*/i, '') : f.text),
    f.nur_nutzer && !fertige ? el('p', { klasse: 'fliess' }, T('das-weisst-nur-du'), grund ? '\n' + grund : '') : !empfohlen && grund && !bisher ? el('p', { klasse: 'neben fliess' }, grund) : null,
    bisher ? wegzeile(x, bisher, T('bisher-galt'), T('dabei-bleiben'), 'nehmen', () => tun.durchFrage(x.id, bisher, 'eigene')) : empfohlen ? wegzeile(x, empfohlen, empfehlungssatz(grund), T('das-nehmen'), 'nehmen', () => tun.durchFrage(x.id, empfohlen, 'empfehlung'), true) : null,
    wege.map((w, i) => wegzeile(x, w, '', T('das-nehmen'), 'weg' + (i + 1), () => tun.durchFrage(x.id, w, w === f.empfehlung ? 'empfehlung' : 'eigene'))),
    eigeneZeile(x, bisher, zustand, tun, !fertige || zustand.durchSelbst === x.id, fertige)];
}

// Eine Frage zum Plan für sich, mit dem Satz, was danach gilt
export const einzelneFrage = (d, x, zustand, tun) => el('section', { klasse: 'karte offenstelle planstelle einzeln', id: 'offen-' + x.id, tabindex: '-1', 'aria-label': x.art === 'frage' ? x.frage.text : N(x.eintrag) }, x.art === 'frage' ? fragekarte(d, { ...x, platz: 0 }, zustand, tun) : alteFrage(d, { ...x, platz: 0 }, zustand, tun), el('p', { klasse: 'dannzeile' }, el('b', {}, T('was-passiert-dann')), ' ', T('dann-frage-runde')));

function alteFrage(d, x, zustand, tun) {
  const alle = wegeVon(d, x.id);
  const tipp = alle.find((w) => w.empfohlen) || null;
  const wege = tipp ? [tipp, ...alle.filter((w) => w !== tipp)] : alle;
  const z = d.ENTSCHEIDUNG.find((y) => y.eintrag_id === x.id) || {};
  return [stellenart(T('diese-frage-ist-noch-offen')), el('h2', { id: kennung(x, 'frage') }, N(x.eintrag)), z.grund ? el('p', { klasse: 'neben fliess' }, z.grund) : null,
    wege.map((w, i) => wegzeile(x, w.text, w === tipp ? empfehlungssatz('') : '', T('das-nehmen'), i ? 'weg' + i : 'nehmen', () => tun.durchFrage(x.id, w.text, 'eigene'), w === tipp)), eigeneZeile(x, '', zustand, tun, zustand.durchSelbst === x.id || !wege.length, wege.length > 0)];
}

// ---------- Oben auf der Seite ----------

// Nach einer Entscheidung geht es von selbst zum Nächsten. Hier steht, was eingetragen wurde.
export function gradeEntschieden(zustand, tun) {
  const g = zustand.grade;
  if (!g || g.ort !== (zustand.teil === 'punkt' ? zustand.punkt : zustand.teil)) return null;
  return el('div', { klasse: 'karte gradekarte', id: 'gradeentschieden', role: 'status' }, el('div', { klasse: 'luecke' }, el('b', {}, '✓ ' + g.satz()), g.name ? ' ' + T('lautet-jetzt', T('zeichen', g.name())) : null, g.text ? [el('br'), el('span', { klasse: 'fliess' }, g.text)] : null),
    g.zurueck ? knopf(T('rueckgaengig'), tun.nimmGradeZurueck, '', { id: 'gradezurueck' }) : null);
}

// ---------- „Deine Vorgaben sind fertig“ und „Fast fertig“ ----------

export function ansichtFertig(d, tun) {
  const eintraege = durchgangsliste(d).filter((x) => x.stand !== 'fertig' && !x.orte.includes(IM_PLAN));
  const leer = offenePunkte(d).filter((p) => !eintraege.some((x) => x.orte.includes(p.id)));
  const fehlt = eintraege.length || leer.length ? [] : ohneKiAntwort(d);
  const { ziel } = naechsterSchritt(d);
  const kopf = (text) => el('h1', { id: 'punkttitel', tabindex: '-1' }, text);
  if (eintraege.length || leer.length || fehlt.length) {
    const nurVorschlaege = eintraege.every((x) => x.art === 'vorschlag');
    const n = eintraege.length;
    const was = (x) => (x.art === 'vorschlag' ? T('vorschlag-zu', N(eintragMit(d, x.id))) : x.punkt ? T('frage-bei', x.art === 'frage' ? x.frage.text : N(x.eintrag), N(eintragMit(d, x.punkt))) : T('zeichen', x.art === 'frage' ? x.frage.text : N(x.eintrag)));
    const offen = [n ? el('h2', {}, nurVorschlaege ? (n === 1 ? T('ein-vorschlag-offen') : T('n-vorschlaege-offen', n)) : eintraege.some((x) => x.art === 'vorschlag') ? T('n-eintraege-offen', n) : n === 1 ? T('eine-frage-offen') : T('n-fragen-offen', n)) : null,
      n === 1 ? el('p', {}, was(eintraege[0]) + ' ' + T('beantwortest-du-sie-nicht')) : n ? [el('ul', {}, eintraege.map((x) => el('li', {}, was(x)))), el('p', {}, T('beantwortest-du-sie-nicht-n'))] : null,
      leer.length ? [el('h2', {}, leer.length === 1 ? T('ein-punkt-leer') : T('n-punkte-leer', leer.length)), el('p', {}, leer.map((p) => T('zeichen', p.titel)).join(', '))] : null,
      fehlt.length ? [el('h2', {}, fehlt.length === 1 ? T('ungeprueft-1') : T('ungeprueft-n', fehlt.length)), el('p', {}, T('ungeprueft-satz', fehlt.map((e) => N(e)).join(', ')))] : null];
    return [kopf(T('fast-fertig')), el('section', { klasse: 'karte gelbkarte tunrand', id: 'abschlusskarte' }, offen, el('div', { klasse: 'reihe eng' }, fehlt.length ? knopf(T('zum-nachfordern'), tun.nachfordern, 'blau hoch', { id: 'zumnachfordern' }) : knopf(n && !nurVorschlaege ? T('zu-den-offenen-fragen') : T('zu-den-offenen-punkten'), tun.zuOffenenPunkten, 'blau hoch', { ...offenePunkteZu(d), id: 'zuoffenen' }), knopf(T('trotzdem-weiter'), tun.nachDenPunkten, 'hoch', { ...nachDenPunktenZu(d), id: 'abschlussweiter' })))];
  }
  const [titel, satz, los] = ziel === 'entwuerfe' ? [T('als-naechstes-entwuerfe'), T('abschluss-entwuerfe', d.PROJEKT[0].name), T('weiter-zu-den-entwuerfen')] : ziel === 'plan' && !d.PROJEKT[0].plan_frei_am ? [T('als-naechstes-plan'), T('die-ki-teilt-das-bauen-in'), T('weiter-zum-plan')] : [T('du-hast-alles-entschieden'), '', T('weiter')];
  return [kopf(T('vorgaben-sind-fertig')), el('section', { klasse: 'karte gutkarte', id: 'abschlusskarte' }, el('h2', {}, titel), satz ? el('p', {}, satz) : null,
    el('div', { klasse: 'reihe eng' }, knopf(los + ' →', tun.nachDenPunkten, 'weiter', { ...nachDenPunktenZu(d), id: 'abschlussweiter' }), knopf(T('vorgaben-noch-einmal'), () => tun.geheZiel('punkt', d.EINTRAG.find((e) => e.art === 'vorgabe' && e.ablage === 'aktiv')?.eintrag_id), 'hoch', { id: 'nocheinmal' })))];
}

// ---------- Alles Offene an einer Stelle ----------

const titelVon = (x) => (x.art === 'vorschlag' ? T('vorschlag-der-ki') : x.art === 'frage' ? x.frage.text : N(x.eintrag));

// Verschobenes aus früheren Versionen ist zugeklappt und lässt sich gleich wieder holen.
export function offenesFeld(daten, ort, zustand, tun, titel = null) {
  const abgelehnt = [GANZES, IM_PLAN].includes(ort) ? null : abgelehnterVorschlag(daten, ort, zustand.zuletzt);
  const liste = [...(abgelehnt ? [abgelehnt] : []), ...offenesAn(daten, ort)];
  if (!liste.length) return null;
  return el('section', { klasse: 'stapel', id: 'offenes', 'aria-label': titel || T('offen-von-der-ki') }, titel ? el('h2', {}, titel) : null, liste.some((x) => x.stand === 'offen') ? kiHinweis() : null,
    liste.map((q, platz) => {
      const x = { ...q, platz };
      if (x.stand === 'spaeter') return el('div', { klasse: 'karte reihe spaeterkarte', id: 'offen-' + x.id, tabindex: '-1' }, el('span', { klasse: 'luecke' }, el('b', {}, T('auf-spaeter')), titelVon(x)), knopf(T('jetzt-entscheiden'), () => tun.zumDurchgang(x.id, ort), '', { 'aria-label': T('jetzt-entscheiden') + ': ' + titelVon(x) }));
      return el('section', { klasse: 'karte offenstelle' + (x.stand === 'fertig' ? ' entschieden' : '') + (ort === IM_PLAN ? ' planstelle' : ''), id: 'offen-' + x.id, tabindex: '-1', 'aria-label': titelVon(x) }, x.art === 'vorschlag' ? vorschlagskarte(daten, x, tun) : x.art === 'frage' ? fragekarte(daten, x, zustand, tun) : alteFrage(daten, x, zustand, tun));
    }));
}

export const ansichtGanzes = (p, zustand, tun) => [el('p', { klasse: 'neben hilfe' }, T('diese-fragen-betreffen')), offenesFeld(p.daten, GANZES, zustand, tun) || [el('p', { id: 'offenes' }, T('hier-ist-nichts-mehr-offen')), el('div', { klasse: 'reihe eng' }, knopf(T(antwortDa(p.daten) ? 'fertig' : 'weiter') + ' →', () => tun.punktWeiter(GANZES), 'weiter', { id: 'punktweiter' }))]];
