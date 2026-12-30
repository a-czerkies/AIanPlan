// „Stand fürs Hauptprojekt“ im Teilprojekt und „Stände der Teilprojekte“ im Hauptprojekt. Alles aus Stand-Dateien erscheint nur als Text.
import { T } from '../logik/sprache.mjs';
import { ablagefeld, el, tunhinweis, knopf, mehrzahl, symbol, uhrzeit } from './bau.mjs';
import { typName } from './projekttyp.mjs';
import { heuteTag } from '../logik/heute.mjs';
import { tagWort } from '../logik/termine.mjs';
import { baueStanddatei, standzeilen } from '../logik/teilstand.mjs';
import { bekannteTeile, eintraegeFuer } from '../logik/abgabe.mjs';
import { abgabehinweis } from './abgabe.mjs';
import { austauschzurueck, teilekopf, teilgruppe } from './austausch.mjs';
import { tagMitJahr } from '../logik/ideen.mjs';
import { standLesbar } from '../logik/lesbar.mjs';
import { standabschnitte, standkurz, teilstaendeVon } from '../logik/teilstandtext.mjs';

const wannWort = (zeit) => tagWort(heuteTag(new Date(zeit))) + ', ' + new Date(zeit).toTimeString().slice(0, 5);
export const standVom = (teil) => T('stand-vom', wannWort(teil.erstellt_am));

// Der ganze Inhalt eines Stands. ebene: Überschrift der Abschnitte
const standinhalt = (teil, ebene = 'h3') => {
  const teile = standabschnitte(teil);
  return el('div', { klasse: 'standinhalt' }, !teile.length ? el('p', {}, T('stand-leer')) : teile.map((a) => el('section', {}, el(ebene, {}, a.titel), el('ul', {}, a.zeilen.map((z) => el('li', {}, el('b', {}, z.titel), z.teile.length ? ' · ' + z.teile.join(' · ') : null, z.rot ? [' · ', el('b', { klasse: 'rotschrift' }, z.rot)] : null))))));
};

const entfernenreihe = (z, tun) => el('div', { klasse: 'reihe' }, knopf(T('stand-entfernen'), () => tun.standEntfernen(z.id), 'hoch rotschrift', { id: 'standweg-' + z.id, 'aria-describedby': 'standwegwas-' + z.id }), el('span', { klasse: 'neben luecke', id: 'standwegwas-' + z.id }, T('stand-entfernen-daneben')));

// Was der Stand zu den Einträgen des Hauptprojekts meldet
function austauschliste(d, austausch) {
  if (!austausch || !austausch.eintraege.length) return null;
  const titel = (x) => { const g = d.GEHOLT.find((y) => y.quelle_id === x.kennung); return (d.EINTRAG.find((e) => e.eintrag_id === g.eintrag_id) || g.inhalt).titel; };
  const am = (x) => (x.am ? tagMitJahr(new Date(x.am)) : '');
  const wort = (x) => [x.zustand === 'offen' ? T('noch-offen-klein') : x.zustand === 'verworfen' ? T('verworfen-am', am(x)) : T('erledigt-am-tag', am(x)), x.grund ? T('grund-doppelpunkt', x.grund) : '', x.zurueckgezogen ? T('dort-zurueckgezogen') : ''].filter(Boolean).join(' · ');
  return el('div', { klasse: 'standinhalt', id: 'standaustausch' }, el('section', {}, el('h3', {}, T('vom-hauptprojekt')), el('ul', {}, austausch.eintraege.map((x) => el('li', {}, el('b', {}, titel(x)), ' · ' + wort(x))))));
}

export function ansichtStandAbgeben(p, zustand, tun) {
  const { datei, fehlt } = baueStanddatei(p.daten);
  const t = { ...datei.teilprojekt, erstellt_am: datei.erstellt_am, stand: datei.stand };
  const angabe = (name, wert) => el('li', {}, el('b', {}, name + ': '), wert);
  const g = zustand.standGespeichert;
  const ordner = tun.ordnername();
  return el('main', { klasse: 'mitte ablaufseite', id: 'standabgeben' }, el('div', { klasse: 'seitenkopf' }, austauschzurueck(zustand, tun), el('h1', { id: 'punkttitel', tabindex: '-1' }, T('stand-fuers-hauptprojekt')), el('p', { klasse: 'neben hilfe' }, T('stand-abgeben-satz', datei.hauptprojekt.name))),
    el('section', { klasse: 'karte stapel', id: 'standabgabe', 'aria-label': T('ans-hauptprojekt-abgeben') }, tun.standMitPasswort() ? el('p', { klasse: 'zielhinweis', id: 'standoffen' }, T('stand-nicht-geschuetzt')) : null,
      el('div', { klasse: 'reihe' }, ordner ? knopf(T('in-ordner-legen'), () => tun.standInOrdner(), 'weiter hoch gross', { id: 'standinordner' }) : null, knopf(ordner ? T('datei-speichern') : T('stand-speichern'), () => tun.standSpeichern(), ordner ? 'hoch' : 'weiter hoch gross', { id: 'standspeichern' })),
      g ? el('p', { klasse: 'reihe eng', id: 'standgespeichert', role: 'status' }, symbol('haken', 22), el('b', {}, T('stand-gespeichert', g.datei))) : null, el('p', {}, ordner && !g ? T('kommt-in-ordner', ordner) : T('stand-wohin'))),
    el('section', { klasse: 'karte stapel', 'aria-labelledby': 'vorschautitel', id: 'standvorschau' }, el('h2', { id: 'vorschautitel' }, T('das-steht-in-der-datei')),
      el('ul', { klasse: 'schmalliste' }, angabe(T('teilprojekt'), t.name), t.zustaendig ? angabe(T('wer-wort'), t.zustaendig) : null, angabe(T('stand-projekttyp'), typName(t.projekttyp)), angabe(T('stand-gehoert-zu'), datei.hauptprojekt.name), angabe(T('stand-zeitpunkt'), wannWort(t.erstellt_am))),
      standinhalt(t), austauschliste(p.daten, datei.austausch), fehlt ? el('p', { klasse: 'zielhinweis' }, T('stand-gekuerzt', fehlt)) : null, el('p', { klasse: 'neben' }, T('stand-dazu-kennung')), el('p', { id: 'standnicht' }, el('b', {}, T('stand-nicht-dabei')), ' ', T('stand-nicht-dabei-was'))));
}
// In der Gesamtausgabe eines Teilprojekts
export const standabgabekarte = (tun) => el('section', { klasse: 'karte innen stapel', id: 'standkarte', 'aria-labelledby': 'standkartetitel' }, el('h2', { id: 'standkartetitel' }, T('stand-fuers-hauptprojekt')), el('p', {}, T('stand-karte-satz')), el('div', {}, knopf(T('stand-ansehen-speichern') + ' →', () => tun.zumStandAbgeben(true), '', { id: 'zumstandabgeben' })));

// ebene: Rang der Überschriften in „Ansehen“, eins unter dem Namen der Seite oder der Karte
function teilstandzeileVon(z, zustand, tun, ebene) {
  const kaputt = !!z.teil && !standLesbar(z.teil);
  const kurz = z.teil && !kaputt ? standkurz(z.teil) : null;
  const auf = !!z.teil && zustand.standAuf === z.id;
  const einzeln = 'standinhalt-' + z.id;
  return el('div', { klasse: 'teilstandzeile', id: 'teilstand-' + z.id, role: 'group', 'aria-label': z.name }, el('div', { klasse: 'reihe' },
    el('div', { klasse: 'luecke' }, el('div', {}, el('b', { klasse: 'standname' }, z.name), z.wer ? ' · ' + z.wer : null), kurz ? el('div', {}, kurz.etappe) : null,
      kurz ? el('div', { klasse: 'reihe eng standmarken' }, kurz.ueberfaellig ? el('b', { klasse: 'rotschrift' }, T('stand-n-ueberfaellig', kurz.ueberfaellig)) : null, kurz.nichtGut ? el('b', { klasse: 'rotschrift' }, kurz.nichtGut) : null, kurz.fragen ? el('span', {}, mehrzahl(kurz.fragen, T('eine-offene-frage'), T('mehr-offene-fragen'))) : null, el('span', { klasse: 'neben' }, standVom(z.teil))) : kaputt ? el('div', { klasse: 'standkaputt' }, tunhinweis(T('stand-nicht-lesbar'))) : el('div', { klasse: 'neben' }, T('noch-kein-stand'))),
    el('div', { klasse: 'reihe eng' }, z.teil ? knopf(auf ? T('zuklappen') : T('ansehen'), () => tun.standAufklappen(z.id), 'hoch', { id: 'standauf-' + z.id, 'aria-expanded': String(auf), 'aria-controls': einzeln, 'aria-label': (auf ? T('zuklappen') : T('ansehen')) + ': ' + z.name }) : null,
      z.hier && !z.hier.gesperrt ? knopf(T('stand-von-hier'), () => tun.standVonHier(z.id), 'hoch', { id: 'standhier-' + z.id, 'aria-label': T('stand-von-hier') + ': ' + z.name }) : null)),
  z.hier && z.hier.gesperrt && !z.teil ? el('p', { klasse: 'neben' }, T('stand-hier-gesperrt')) : null,
  auf ? el('div', { klasse: 'hellfeld', id: einzeln }, kaputt ? null : standinhalt(z.teil, ebene), entfernenreihe(z, tun)) : null);
}

const teilliste = (d, zustand, tun, ebene) => {
  const zeilen = standzeilen(d, zustand.projekte);
  const feld = ablagefeld('ablageflaeche standablage', (dateien) => tun.standDateien(dateien));
  feld.append(el('span', { klasse: 'luecke' }, el('b', {}, T('stand-hineinziehen')), el('br'), T('stand-hineinziehen-was')), knopf(T('stand-einlesen'), () => tun.standEinlesen(), zeilen.some((z) => z.teil) ? 'hoch' : 'blau hoch', { id: 'standeinlesen' }));
  return [zeilen.length ? el('div', { klasse: 'teilstandliste' }, zeilen.map((z) => teilstandzeileVon(z, zustand, tun, ebene))) : el('p', { id: 'keinteilprojekt' }, T('stand-noch-keiner')), feld];
};
// Im Reiter „Plan“ des Hauptprojekts, unter den Etappen
export const teilstandkarte = (d, zustand, tun) => el('section', { klasse: 'karte stapel', id: 'teilstandkarte', 'aria-labelledby': 'teilstandtitel' }, el('h2', { id: 'teilstandtitel' }, T('teilprojekte-seite')), teilliste(d, zustand, tun, 'h3'), el('div', {}, knopf(T('teilprojekte-seite') + ' →', () => tun.zuTeilstaenden(), '', { id: 'planzudenteilen' })));
export function ansichtTeilstaende(p, zustand, tun) {
  const d = p.daten;
  const zeilen = teilgruppen(d, zustand);
  return el('main', { klasse: 'mitte ablaufseite', id: 'teilstaende' }, teilekopf(d, zustand, tun), zeilen.length ? zeilen.map((z) => teilgruppe(d, z, zustand, tun, { hinweis: abgabehinweis, ...standangaben(z, tun) })) : el('p', { id: 'keinteilprojekt' }, T('stand-noch-keiner')));
}
// Auch Teilprojekte ohne Stand, die hier etwas zu tun haben oder hatten
function teilgruppen(d, zustand) {
  const zeilen = standzeilen(d, zustand.projekte);
  for (const [id, name] of bekannteTeile(d)) if (!zeilen.some((z) => z.id === id) && eintraegeFuer(d, id).length) zeilen.push({ id, name, wer: null, teil: null, hier: null });
  return zeilen.sort((a, b) => String(a.name).localeCompare(String(b.name), 'de'));
}
function standangaben(z, tun) {
  const kaputt = !!z.teil && !standLesbar(z.teil);
  const k = z.teil && !kaputt ? standkurz(z.teil) : null;
  return { kurz: kaputt ? tunhinweis(T('stand-nicht-lesbar')) : k ? el('div', { klasse: 'reihe eng standmarken' }, z.wer ? el('span', {}, z.wer) : null, el('span', {}, k.etappe), k.ueberfaellig ? el('b', { klasse: 'rotschrift' }, T('stand-n-ueberfaellig', k.ueberfaellig)) : null, k.nichtGut ? el('b', { klasse: 'rotschrift' }, k.nichtGut) : null, k.fragen ? el('span', {}, mehrzahl(k.fragen, T('eine-offene-frage'), T('mehr-offene-fragen'))) : null) : z.hier && z.hier.gesperrt ? el('p', { klasse: 'neben' }, T('stand-hier-gesperrt')) : null,
    inhalt: z.teil ? el('div', { klasse: 'hellfeld', id: 'standinhalt-' + z.id }, kaputt ? null : standinhalt(z.teil), entfernenreihe(z, tun)) : null };
}

// Auf jeder Seite, auf der die Stände an die KI mitgehen
export const standmitgabe = (d) => { const l = teilstaendeVon(d); return l.length ? el('div', { klasse: 'hellfeld', id: 'standmitgabe' }, el('b', {}, T('stand-geht-mit')), el('ul', { klasse: 'schmalliste' }, l.map((t) => el('li', {}, t.name + ': ' + standVom(t))))) : null; };
