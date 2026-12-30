// „Welche Termine gehören zum Projekt?“: die Auswahl nach dem Einlesen einer Kalenderdatei. Vorher ist nichts gespeichert.
import { T } from '../logik/sprache.mjs';
import { el, knopf, mehrzahl, symbol } from './bau.mjs';
import { gelbeHinweise } from './pmteile.mjs';
import { zusatzMit } from '../logik/eintraege.mjs';
import { terminhinweise } from '../logik/unpassend.mjs';
import { kalendergruppen, waehlbar } from '../logik/kalender.mjs';
import { kurzMitTag, tagWort } from '../logik/termine.mjs';

const KALENDERSTAND = () => ({ geaendert: [T('art-geaendert'), 'gelbschild'], neu: [T('art-neu'), 'gutschild'], da: [T('art-schon-da'), ''], abgesagt: [T('art-abgesagt'), 'rotrandschild'], weg: [T('art-abgesagt'), ''] });
export const VIELE_TERMINE = 300;
const wann = (t) => [kurzMitTag(t.datum), t.uhrzeit].filter(Boolean).join(', ');
// „steht hier bisher am 15. Januar“, oder was sonst anders ist
function bisherText(t) {
  if (t.stand !== 'geaendert') return '';
  const b = t.bisher;
  if (t.anders.includes('datum')) return b.datum ? T('steht-bisher-am', tagWort(b.datum)) : T('steht-bisher-ohne-datum');
  if (t.anders.includes('uhrzeit')) return b.uhrzeit ? T('steht-bisher-um', b.uhrzeit) : T('steht-bisher-ganztags');
  return b.ort ? T('bisher-ort', b.ort) : T('bisher-ohne-ort');
}
// Bei der Suche verschwinden auch Serien und Gruppen, in denen nichts passt.
function siebe(wo) {
  for (const x of [...wo.querySelectorAll('.kalenderserie'), ...wo.querySelectorAll('.kalendergruppe')]) x.hidden = !x.querySelector('.kalenderzeile:not([hidden])');
  wo.querySelector('#kalendernichts').hidden = !!wo.querySelector('.kalenderzeile:not([hidden])');
}
export const kalenderknopf = (k, tun) => { const n = k.gewaehlt.size; return knopf((n === 1 ? T('1-termin-uebernehmen') : n ? T('n-termine-uebernehmen', n) : T('termine-uebernehmen')) + ' →', () => tun.kalenderUebernehmen(), n ? 'weiter gross' : 'gross', { id: 'kalenderuebernehmen', sperre: !n && { grund: T('kreuz-erst-an') } }); };

// Wie viele Termine einer Serie angekreuzt sind, bestimmt den Haken oben: leer, teilweise oder ganz.
function serienstand(k, s) { const frei = s.termine.filter(waehlbar); const an = frei.filter((t) => k.gewaehlt.has(t.nr)).length; return { frei, an, stand: !an ? '' : an === frei.length ? 'alle' : 'teil' }; }
function zeigeSerie(kasten, k, s) {
  const { frei, an, stand } = serienstand(k, s);
  const haken = kasten.querySelector('.serienhaken');
  Object.assign(haken, { checked: stand === 'alle', indeterminate: stand === 'teil', disabled: !frei.length });
  kasten.querySelector('.serienteil').textContent = stand === 'teil' ? T('teilweise-n-von-m', an, frei.length) : '';
  for (const t of s.termine) { const f = kasten.querySelector('#kalender-' + t.nr); if (f) f.checked = k.gewaehlt.has(t.nr); }
}
// Nach jedem Kreuz ändern sich nur die Haken und der Knopf. Die Liste bleibt stehen, wo sie ist.
export function frischeKalender(k, tun) {
  kalendergruppen(k.liste).serien.forEach((s, i) => { const x = document.getElementById('serie-' + i); if (x) zeigeSerie(x, k, s); });
  const da = document.getElementById('kalenderuebernehmen');
  if (da) da.replaceWith(kalenderknopf(k, tun));
}
function serie(k, s, i, zeile, tun) {
  k.auf ||= new Set(kalendergruppen(k.liste).serien.filter((x) => x.termine.some((t) => t.stand === 'geaendert')).map((x) => x.reihe));
  const auf = k.auf.has(s.reihe);
  const name = s.titel || T('ohne-thema');
  const innen = el('div', { klasse: 'serieninhalt', id: 'serieninhalt-' + i, hidden: !auf }, s.termine.map(zeile));
  const pfeil = el('span', { 'aria-hidden': 'true' }, auf ? '▼' : '▶\uFE0E');
  const klapp = el('button', { type: 'button', klasse: 'serienknopf', id: 'serienknopf-' + i, 'aria-expanded': String(auf), 'aria-controls': 'serieninhalt-' + i, beiClick: () => { const an = !k.auf.has(s.reihe); if (an) k.auf.add(s.reihe); else k.auf.delete(s.reihe); innen.hidden = !an; klapp.setAttribute('aria-expanded', String(an)); pfeil.textContent = an ? '▼' : '▶\uFE0E'; } }, pfeil, el('span', { klasse: 'luecke' }, el('b', {}, name), ', ' + mehrzahl(s.termine.length, T('termin-wort'), T('termine-wort'))), el('span', { klasse: 'serienteil neben', role: 'status' }));
  const kasten = el('div', { klasse: 'karte kalenderserie', id: 'serie-' + i }, el('div', { klasse: 'serienkopf' }, el('input', { type: 'checkbox', klasse: 'serienhaken', id: 'serienhaken-' + i, 'aria-label': T('alle-der-serie', name), beiChange: (e) => tun.kalenderSerie(s.termine.filter(waehlbar).map((t) => t.nr), e.target.checked) }), klapp), innen);
  zeigeSerie(kasten, k, s);
  return kasten;
}

export function ansichtKalender(p, zustand, tun) {
  const k = zustand.pmseite.kalender;
  if (!k) return el('main', { klasse: 'mitte ablaufseite' }, knopf('← ' + T('zurueck'), () => tun.pmZurueck(), 'gross', { id: 'pmzurueck' }));
  const worte = KALENDERSTAND();
  const suche = (k.suche || '').trim().toLocaleLowerCase('de');
  const zeile = (t) => el('label', { klasse: 'karte kalenderzeile' + (waehlbar(t) ? '' : ' schonda'), 'data-suche': [t.titel, wann(t), t.ort || ''].join(' ').toLocaleLowerCase('de') + ' ' + t.datum, hidden: !!suche && ![t.titel, wann(t), t.ort || ''].join(' ').toLocaleLowerCase('de').includes(suche) },
    el('input', { type: 'checkbox', id: 'kalender-' + t.nr, checked: k.gewaehlt.has(t.nr), disabled: !waehlbar(t), beiChange: (e) => tun.kalenderWahl(t.nr, e.target.checked) }),
    el('span', { klasse: 'luecke' }, el('b', {}, t.titel || T('ohne-thema')), el('span', { klasse: 'neben' }, [wann(t), t.ort || '', t.serie && !waehlbar(t) && t.abgesagt ? T('serientermin') : '', bisherText(t), t.archiv ? T('liegt-im-archiv') : ''].filter(Boolean).join(' · ')),
      t.stand === 'abgesagt' ? el('span', { klasse: 'neben' }, T('abgesagt-kommt-ins-archiv')) : null, t.pruefen ? el('span', { klasse: 'achtungzeile tunrand' }, symbol('warnung', 20), T('uhrzeit-bitte-pruefen')) : null, t.mehr ? el('span', { klasse: 'achtungzeile tunrand' }, symbol('warnung', 20), T('weitere-termine-selbst')) : null, ['neu', 'geaendert'].includes(t.stand) ? gelbeHinweise(terminhinweise(p.daten, { id: t.id, datum: t.datum, uhrzeit: t.uhrzeit, etappe_id: zusatzMit(p.daten, t.id).etappe_id })) : null),
    el('span', { klasse: 'schild ' + worte[t.stand][1] }, worte[t.stand][0]));
  const feld = k.liste.length > VIELE_TERMINE ? el('input', { type: 'search', id: 'kalendersuche', placeholder: T('termin-suchen'), 'aria-label': T('termin-suchen'), autocomplete: 'off', beiInput: () => { k.suche = feld.value; const s = feld.value.trim().toLocaleLowerCase('de'); for (const z of document.querySelectorAll('.kalenderzeile')) z.hidden = !!s && !z.dataset.suche.includes(s); siebe(document); } }) : null;
  if (feld) feld.value = k.suche || '';
  const g = kalendergruppen(k.liste);
  const gruppe = (id, name, inhalt) => (inhalt.length ? el('section', { klasse: 'kalendergruppe stapel', 'aria-labelledby': 'kalender' + id }, el('h2', { id: 'kalender' + id }, name), inhalt) : null);
  const seite = el('main', { klasse: 'mitte ablaufseite kalenderseite' }, el('div', { klasse: 'seitenkopf' }, el('h1', { id: 'listentitel', tabindex: '-1' }, T('welche-termine-gehoeren')), el('p', { klasse: 'neben' }, T('aus-der-datei', k.name), ' ', T('kreuz-an-was-dazugehoert'))),
    el('div', { klasse: 'reihe' }, knopf('← ' + T('zurueck'), () => tun.pmZurueck(), 'gross', { id: 'pmzurueck' })),
    k.unlesbar ? el('p', { klasse: 'achtungzeile', id: 'kalenderunlesbar' }, symbol('warnung', 22), k.unlesbar === 1 ? T('1-termin-unlesbar') : T('n-termine-unlesbar', k.unlesbar)) : null, feld,
    el('div', { klasse: 'stapel kalenderliste', role: 'group', 'aria-label': T('termine-wort') }, gruppe('serien', T('serien-wort'), g.serien.map((x, i) => serie(k, x, i, zeile, tun))), gruppe('einzeln', T('einzeltermine-wort'), g.einzeln.map(zeile)), gruppe('abgesagt', T('art-abgesagt'), g.abgesagt.map(zeile))), el('p', { klasse: 'neben', id: 'kalendernichts', hidden: true, role: 'status' }, T('nichts-gefunden')),
    el('p', { klasse: 'hellfeld', id: 'kalenderinfo' }, T('gelesen-werden'), ' ', el('b', {}, T('teilnehmer-bleiben-draussen')), ' ', T('etappe-waehlst-du-danach')),
    el('div', { klasse: 'reihe' }, kalenderknopf(k, tun), knopf(T('nichts-gehoert-dazu'), () => tun.kalenderNichts(), 'gross', { id: 'kalendernichtsdavon' })), el('p', { klasse: 'neben' }, T('nicht-angekreuzt-satz')),
    el('section', { klasse: 'karte stapel eng', id: 'sobekommstdu' }, el('h2', {}, T('so-bekommst-du-ics')), el('ul', { klasse: 'schmalliste' }, el('li', {}, T('speichere-als-ics-1'), ' ', el('b', {}, '.ics'), T('speichere-als-ics-2')), el('li', {}, T('zieh-in-termine'))), el('p', { klasse: 'neben' }, T('keine-verbindung-kalender'))));
  if (suche) siebe(seite);
  return seite;
}
