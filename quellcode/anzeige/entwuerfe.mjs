// Reiter „Entwürfe“: die KI zeichnen lassen, eigene Bilder einfügen, ansehen und bestätigen. Zu jeder Seite gehört genau ein Bild.
import { N, T } from '../logik/sprache.mjs';
import { beschildert, ablageflaeche, beschreibungsfeld, bildAdresse, el, gelbhinweis, kiHinweis, knopf } from './bau.mjs';
import { ablageknoepfe, leistentitel, namensfeld, notizfeld, randleiste, randpunkt, titelfeld, titelreihe } from './liste.mjs';
import { fremdhinweis, fuerKi, istAgent, kiTor, uebergabe, uebergabestand } from './uebergabe.mjs';
import { eintraegeVon, eintragMit } from '../logik/eintraege.mjs';
import { entwurfslage, gewaehlteVariante, variantenVon } from '../logik/plan.mjs';
import { kiOffen } from '../logik/pruefung.mjs';
import { wegVon, naechsterSchritt, ENTWUERFE } from '../logik/weg.mjs';

// Der fertige Satz für denselben Chat
export const aenderungssatz = (seite, wunsch) => T('bild-aenderungssatz', seite, wunsch.trim().replace(/([^.!?…])$/, '$1.'));
// Zu welchen Bildern gerade ein neues bestellt ist. Verworfenes zählt nicht mehr.
export const offeneBildwuensche = (daten, zustand) => entwurfslage(daten).mit.flatMap((s) => s.bilder).filter((v) => (zustand.uebergabe.bildwunsch || {})[v.variante_id]).map((v) => ({ id: v.variante_id, ...zustand.uebergabe.bildwunsch[v.variante_id] }));

function ansichtenrand(d, zustand, tun) {
  const wahl = zustand.ablage ? '' : zustand.wahl['Entwürfe'];
  const { seiten, neu, doppelt, mit } = entwurfslage(d);
  return randleiste(d, zustand, tun, [seiten.length ? leistentitel(T('seiten-titel')) : null, seiten.length ? randpunkt('alle', !mit.length ? 'leer' : neu.length || doppelt.length ? 'entwurf' : 'gut', T('alle-seiten'), '', !wahl && !zustand.ablage && !zustand.stufe['Entwürfe'], tun.alleSeiten, T('alle-seiten-nebeneinander')) : null, ...seiten.map(({ eintrag: e, bilder }) => {
    const [art, info] = !bilder.length ? ['leer', T('noch-kein-bild')] : gewaehlteVariante(d, e.eintrag_id) && bilder.length === 1 ? ['gut', T('bild-ausgewaehlt')] : ['entwurf', T('noch-nicht-gewaehlt')];
    return randpunkt(e.eintrag_id, art, N(e), '', wahl === e.eintrag_id, () => tun.waehleEintrag(e.eintrag_id), info);
  }), namensfeld(T('seite-hinzufuegen'), T('name-der-seite'), zustand, tun, tun.neueAnsicht)]);
}

// Steht immer direkt über dem Feld, in das die Bilder der KI kommen. Er sperrt nichts.
const zuerstAnsehen = (agent) => el('div', { klasse: 'zuerstansehen' }, gelbhinweis(el('b', {}, agent ? T('entwuerfe-zuerst-agent') : T('entwuerfe-zuerst-chat')), ' ', agent ? T('entwuerfe-zuerst-agent-satz') : T('entwuerfe-zuerst-chat-satz')));

// Eine Seite des Ablaufs: Überschrift, ein Satz und ein Knopf darunter
const ablauf = (titel, satz, knoepfe, ...x) => el('main', { klasse: 'mitte ablaufseite' }, el('div', { klasse: 'seitenkopf' }, el('h1', { id: 'listentitel', tabindex: '-1' }, titel), satz ? el('p', { klasse: 'neben' }, satz) : null, knoepfe ? el('div', { klasse: 'reihe eng' }, knoepfe) : null), ...x.flat(4));

// „Welche Seite zeigt jedes Bild?“: eingefügte Bilder, zu denen noch die Seite fehlt
function bilderseite(d, zustand, tun, { zurueck, unten = null }) {
  const liste = zustand.neueBilder;
  const felder = liste.map((b, i) => el('input', { type: 'text', id: 'bildseite-' + i, value: b.seite, maxlength: 120, autocomplete: 'off', list: 'seitennamen', placeholder: T('zum-beispiel-startseite'), beiInput: (e) => { b.seite = e.target.value; e.target.removeAttribute('aria-invalid'); } }));
  const ablegen = bilderfeld(liste.length ? T('weitere-bilder-hineinziehen') : T('bilder-hineinziehen'), tun.bilderDazu, tun.bilderWaehlen, { hauptknopf: liste.length ? '' : 'blau' });
  return ablauf(!liste.length ? T('wie-soll-es-aussehen') : liste.length === 1 ? T('welche-seite-zeigt-das-2') : T('welche-seite-zeigt-jedes'), liste.length ? T('name-steht-oben-im-bild') : T('sammle-bilder-fuer-jede'), zurueck ? knopf(T('zurueck-zu-den-entwuerfen'), zurueck, 'gross', { id: 'stufezurueck' }) : null, ablegen,
    !liste.length ? null : el('form', { klasse: 'stapel neuebilder', id: 'neuebilder', novalidate: true, beiSubmit: (e) => { e.preventDefault(); const leer = felder.find((g) => !g.value.trim()); if (leer) { leer.setAttribute('aria-invalid', 'true'); leer.focus(); } else tun.speichereBilder(); } },
      el('datalist', { id: 'seitennamen' }, eintraegeVon(d, 'ansicht').map((e) => el('option', { value: N(e) }))),
      el('div', { klasse: 'varianten' }, liste.map((b, i) => el('section', { klasse: 'karte variante', 'aria-label': T('eingefuegtes-bild', i + 1) }, el('b', {}, T('eingefuegtes-bild', i + 1)), el('img', { src: bildAdresse(b.inhalt, b.medientyp), alt: T('eingefuegtes-bild', i + 1) }), el('label', { klasse: 'feld' }, el('b', {}, T('name-der-seite')), felder[i]), el('div', {}, knopf(T('verwerfen'), () => tun.verwirfBild(i), 'rahmenrot', { 'aria-label': T('verwerfen') + ': ' + T('eingefuegtes-bild', i + 1) }))))),
      el('div', { klasse: 'reihe' }, el('button', { type: 'submit', klasse: 'knopf blau hoch', id: 'bilderspeichern' }, T('bilder-uebernehmen')))), unten);
}

// fuer: Das Bild gehört schon zu einer Seite. Dann muss beim Einfügen klar sein, zu welcher.
const bilderfeld = (fett, nimm, waehle, { hauptknopf = 'blau', id = 'bildwahl', fuer = '' } = {}) => ablageflaeche({ klasse: 'bildfeld' + (fuer ? ' ersatzfeld' : ''), fett, zusatz: fuer ? '' : T('mehrere-gehen-auch'), nimm, fuer, knoepfe: knopf(T(fuer ? 'bild-auswaehlen' : 'bilder-auswaehlen'), waehle, hauptknopf, { id }) });

function entwurfsuebergabe(p, zustand, tun, erste) {
  const d = p.daten;
  const wer = zustand.seitenwahl;
  const seiten = el('input', { type: 'text', id: 'seiten', value: zustand.seiten, maxlength: 300, autocomplete: 'off', placeholder: T('zum-beispiel-startseite-2'), 'aria-label': T('welche-seiten'), beiInput: () => { zustand.seiten = seiten.value; } });
  const wahl = (w, name) => el('button', { type: 'button', id: 'seiten-' + w, 'aria-pressed': String(wer === w), beiClick: () => tun.seitenwahl(w) }, name);
  const welche = el('div', { klasse: 'karte welcheseiten' }, el('h2', {}, T('welche-seiten-soll-sie')), el('div', { klasse: 'umschalter sprachschalter', role: 'group', 'aria-label': T('welche-seiten-soll-sie') }, wahl('ki', T('die-ki-schlaegt-vor')), wahl('ich', T('ich-nenne-sie'))), wer === 'ich' ? el('label', { klasse: 'feld' }, el('b', {}, T('welche-seiten')), seiten) : null);
  const bildsatz = fuerKi(zustand, 'entwurf', () => T('gib-bilder-noch-einmal'));
  const agent = istAgent(zustand, 'entwurf');
  return uebergabe({ schluessel: 'entwurf', was: erste ? T('entwurf-was-erste') : T('darin-stehen-der-auftrag'), start: 'Entwurfsauftrag.md', gib: (wie) => tun.gibAuftrag('entwurf', wie), oben: erste || uebergabestand(zustand, 'entwurf').nr > 1 && !zustand.uebergabeOffen ? null : welche, einstellen: erste ? welche : null, bekommst: erste ? T('zurueck-entwurf-erste') : T('zurueck-entwurf'),
    danach: { titel: agent ? T('danach-agent-bilder') : T('danach-chat-bilder'), inhalt: [el('p', {}, el('b', {}, agent ? T('bilder-aus-dem-ordner') : T('bilder-als-zip'))), agent ? null : el('p', {}, T('bilder-aus-dem-chat')), zuerstAnsehen(agent), bilderfeld(T('bilder-hineinziehen'), (l) => tun.bilderDazu(l), tun.bilderWaehlen, { hauptknopf: agent ? 'blau' : 'rahmen' }),
      el('details', { klasse: 'klapptnicht' }, el('summary', { klasse: 'knopf' }, T('es-kam-nichts')), el('p', {}, T('schreib-der-ki')), el('div', { klasse: 'kisatz' }, el('p', {}, T('zeichen', bildsatz)), knopf(T('satz-kopieren'), () => tun.kopiere(bildsatz), 'rahmen', { 'aria-label': T('satz-fuer-die-ki-kopieren') })), el('p', {}, el('b', {}, T('bekommst-du-eine-webseite')), T('oeffne-sie-und-mach-einen')))] } }, zustand, tun);
}

// Beim Ändern: erst schreiben, dann warten, bis das neue Bild da ist
function wunschfeld(d, e, v, wunsch, zustand, tun) {
  const id = v.variante_id;
  if (wunsch.stand === 'auf') {
    const f = el('textarea', { id: 'wunsch-' + id, rows: 3, placeholder: T('wunsch-platz'), beiInput: () => tun.bildwunschText(id, f.value) });
    f.value = wunsch.text;
    return [fremdhinweis(tun), el('label', { klasse: 'feld' }, el('b', {}, T('was-soll-anders-sein')), f), el('div', { klasse: 'reihe' }, knopf(T('satz-fuer-ki-kopieren'), () => tun.bildSatz(id), 'blau hoch', { id: 'bildsatz-' + id }), knopf(T('abbrechen'), () => tun.bildwunschWeg(id), 'hoch'))];
  }
  const satz = aenderungssatz(N(e), wunsch.text);
  const agent = istAgent(zustand, 'entwurf');
  return [!wunsch.text.trim() ? null : el('div', { klasse: 'hellfeld' }, el('b', {}, wunsch.selbst ? T('satz-selbst-kopieren') : T('dieser-satz-ist-kopiert')), ' ', el('span', { klasse: 'fliess', id: 'wunschsatz-' + id }, satz)), v.herkunft === 'selbst' ? el('p', {}, T('haeng-dein-bild-an')) : null,
    el('p', {}, el('b', {}, agent ? T('neues-bild-agent') : beschildert(T('neues-bild-chat')))),
    v.herkunft === 'selbst' ? null : zuerstAnsehen(agent),
    bilderfeld(T('neues-bild-hineinziehen'), (l) => tun.ersetzeBild(id, l), () => tun.ersatzWaehlen(id), { hauptknopf: '', id: 'ersatz-' + id, fuer: N(e) }),
    el('div', { klasse: 'reihe eng' }, knopf(T('altes-bild-behalten'), () => tun.bildwunschWeg(id), 'hoch', { id: 'altesbild-' + id }), knopf(T('satz-aendern'), () => tun.bildAendern(id), 'hoch'))];
}

const bildname = (e, tun) => el('button', { type: 'button', klasse: 'bildname', title: T('seite-oeffnen'), beiClick: () => tun.waehleEintrag(e.eintrag_id) }, N(e));

// buchstabe: nur wenn eine Seite mehrere Bilder hat. ganz: auf der Seite selbst, dort sind Name und Beschreibung schon zu sehen.
function bildkarte(p, e, v, buchstabe, zustand, tun, ganz = false) {
  const d = p.daten;
  const a = d.ANHANG.find((x) => x.anhang_id === v.anhang_id);
  const bytes = a && p.anhaenge.get(a.anhang_id);
  const wunsch = (zustand.uebergabe.bildwunsch || {})[v.variante_id];
  const name = N(e) + (buchstabe ? ', ' + T('bild-n', buchstabe) : '');
  return el('article', { klasse: 'karte variante' + (buchstabe ? ' doppelt' : v.gewaehlt ? ' gewaehlt' : '') + (wunsch ? ' gross' : ''), id: 'bild-' + v.variante_id, tabindex: '-1', 'aria-label': name },
    el('div', { klasse: 'bildkopf reihe eng' }, buchstabe ? el('b', {}, T('bild-n', buchstabe)) : null, ganz ? null : bildname(e, tun)),
    bytes ? el('button', { type: 'button', klasse: 'bildknopf', 'aria-label': T('bild-gross-ansehen', name), beiClick: () => tun.zeigeBild(a, name) }, el('img', { src: bildAdresse(bytes, a.medientyp), alt: a.beschreibung ? name + ': ' + a.beschreibung : name })) : el('p', { klasse: 'neben innenabstand' }, T('der-inhalt-von-fehlt', a ? a.name : T('bild'))),
    el('div', { klasse: 'variantentext' }, ganz && a ? beschreibungsfeld(a.anhang_id, a.beschreibung, name, (x) => tun.setzeBeschreibung('ANHANG', a.anhang_id, x)) : null,
      ganz && v.vorteil ? el('p', { klasse: 'klein' }, el('b', {}, T('gut-2')), ' ', v.vorteil) : null, ganz && v.nachteil ? el('p', { klasse: 'klein' }, el('b', {}, T('schlecht')), ' ', v.nachteil) : null,
      wunsch ? wunschfeld(d, e, v, wunsch, zustand, tun) : el('div', { klasse: 'reihe eng' }, bytes ? knopf(T('gross-ansehen'), () => tun.zeigeBild(a, name), 'hoch', { 'aria-label': T('gross-ansehen') + ': ' + name }) : null, kiOffen(d, 'entwurf') ? knopf(T('aendern-lassen'), () => tun.bildAendern(v.variante_id), 'hoch', { id: 'aendern-' + v.variante_id, 'aria-label': T('aendern-lassen') + ': ' + name }) : null, knopf(T('verwerfen'), () => tun.verwirfVariante(v.variante_id), 'rahmenrot hoch', { id: 'verwirf-' + v.variante_id, 'aria-label': T('verwerfen') + ': ' + name }))));
}

function verworfeneBilder(p, s, tun) {
  const l = s.verworfen;
  if (!l.length) return null;
  return el('section', { klasse: 'karte innen verworfen', 'aria-label': T('verworfenes-bild-zu', N(s.eintrag)) }, l.map((v, i) => {
    const a = p.daten.ANHANG.find((x) => x.anhang_id === v.anhang_id);
    const bytes = a && p.anhaenge.get(a.anhang_id);
    return el('div', { klasse: 'reihe eng' }, l.length > 1 && bytes ? el('img', { src: bildAdresse(bytes, a.medientyp), alt: T('verworfenes-bild-zu', N(s.eintrag)) }) : null,
      el('div', { klasse: 'luecke' }, i ? null : el('b', {}, l.length === 1 ? T('ein-verworfenes-bild') : T('n-verworfene-bilder', l.length)), el('div', { klasse: 'neben' }, N(s.eintrag) + (l.length > 1 ? ', ' + T('bild-n', i + 1) : ''))),
      knopf(T('wieder-holen'), () => tun.holeVariante(v.variante_id), '', { 'aria-label': T('wieder-holen') + ': ' + T('verworfenes-bild-zu', N(s.eintrag)) }));
  }));
}

const leereSeite = (p, s, zustand, tun) => el('article', { klasse: 'karte variante leer', id: 'leer-' + s.eintrag.eintrag_id, tabindex: '-1', 'aria-label': N(s.eintrag) },
  el('div', { klasse: 'bildkopf' }, bildname(s.eintrag, tun)),
  el('div', { klasse: 'variantentext' }, el('p', { klasse: 'neben' }, kiOffen(p.daten, 'entwurf') ? T('seite-ohne-bild-ki') : T('zu-dieser-seite-gibt-es')), el('div', {}, knopf(T('bild-auswaehlen'), () => tun.variantenWaehlen(s.eintrag.eintrag_id), 'rahmen', { 'aria-label': T('bild-auswaehlen') + ': ' + N(s.eintrag) })), verworfeneBilder(p, s, tun)));

// Alle Seiten nebeneinander. Solange etwas zu bestätigen ist, heißt die Seite „Passen die Entwürfe?“.
function alleSeiten(p, zustand, tun, frage) {
  const d = p.daten;
  const { seiten, doppelt } = entwurfslage(d);
  const verworfen = seiten.filter((s) => s.bilder.length && s.verworfen.length);
  return [frage && seiten.some((s) => s.bilder.some((v) => v.herkunft === 'KI-Chat')) ? kiHinweis() : null, doppelt.map((s) => el('section', { klasse: 'karte gelbkarte tunrand', role: 'note', 'data-doppelt': s.eintrag.eintrag_id }, el('h2', {}, s.bilder.length === 2 ? T('zwei-bilder-fuer', N(s.eintrag)) : T('n-bilder-fuer', s.bilder.length, N(s.eintrag))), el('p', {}, el('b', {}, s.bilder.length === 2 ? T('nur-eins-gebaut') : T('nur-eins-gebaut-mehrere'))))),
    el('div', { klasse: 'varianten' }, seiten.map((s) => (s.bilder.length ? s.bilder.map((v, i) => bildkarte(p, s.eintrag, v, s.bilder.length > 1 ? String.fromCharCode(65 + (i % 26)) : '', zustand, tun)) : leereSeite(p, s, zustand, tun)))),
    frage ? el('div', { klasse: 'reihe eng' }, dazuknoepfe(d, tun)) : null, verworfen.map((s) => verworfeneBilder(p, s, tun))];
}
const dazuknoepfe = (d, tun, art = 'hoch') => [knopf('+ ' + T('bild-oder-skizze'), () => tun.stufe2('Entwürfe', 'eigene'), art, { id: 'eigenebilder' }), kiOffen(d, 'entwurf') || d.PROJEKT[0].mit_ki === false ? knopf(T('weitere-seiten-zeichnen'), () => tun.stufe2('Entwürfe', 'ki'), art, { id: 'start-entwurf' }) : null].filter(Boolean);

export function ansichtEntwuerfe(p, zustand, tun) {
  const d = p.daten;
  const e = eintragMit(d, zustand.wahl['Entwürfe']);
  const { seiten, mit, neu, doppelt } = entwurfslage(d);
  const da = seiten.length > 0;
  const ki = kiOffen(d, 'entwurf');
  const stufe = zustand.stufe['Entwürfe'];
  const heim = () => tun.stufe2('Entwürfe', null);
  const rahmen = (...x) => el('div', { klasse: 'zweiteilig' }, el('main', { klasse: 'mitte' }, ...x.flat(3)), ansichtenrand(d, zustand, tun));
  const nochDran = d.PROJEKT[0].mit_ki === false ? naechsterSchritt(d).ziel === 'entwuerfe' : wegVon(d).schritte.find((s) => s.name === ENTWUERFE).stand !== 'fertig';
  // Abgelegte Seiten stehen in der Leiste. Dort gibt es auch den Schalter zum Archiv.
  const abgelegt = !da && d.EINTRAG.some((x) => x.art === 'ansicht' && x.ablage !== 'aktiv');
  const lieberAnders = (mitEigenen) => (mitEigenen || nochDran ? el('section', { klasse: 'karte lieberanders', 'aria-label': T('lieber-anders') }, el('h2', {}, T('lieber-anders')), el('div', { klasse: 'reihe eng' }, mitEigenen ? knopf(T('eigene-bilder'), () => tun.stufe2('Entwürfe', 'eigene'), 'hoch', { id: 'eigenebilder' }) : null, nochDran ? knopf(T('ohne-entwuerfe-weiter'), tun.ohneEntwuerfe, 'hoch', { id: 'ohneentwuerfe' }) : null), nochDran && ki ? el('p', { klasse: 'neben' }, T('ohne-entwuerfe-skizze')) : null) : null);
  const eigene = zustand.neueBilder.length > 0 || stufe === 'eigene' || (!da && !e && !ki);
  if (eigene) return bilderseite(d, zustand, tun, { zurueck: zustand.neueBilder.length ? tun.verwirfBilder : stufe === 'eigene' ? heim : null, unten: zustand.neueBilder.length || da ? null : [abgelegt ? null : namensfeld(T('seite-hinzufuegen'), T('name-der-seite'), zustand, tun, tun.neueAnsicht), ki ? null : kiTor(d, 'entwurf', T('entwuerfe-von-einer-ki'), tun), lieberAnders(false), abgelegt ? ansichtenrand(d, zustand, tun) : null] });
  if (stufe === 'ki' || (!da && !e)) {
    const bau = kiTor(d, 'entwurf', T('entwuerfe-von-einer-ki'), tun, entwurfsuebergabe(p, zustand, tun, !da));
    const vorn = (zustand.uebergabeOffen || uebergabestand(zustand, 'entwurf')).nr === 1;
    return ablauf(da ? T('weitere-seiten-zeichnen') : T('wie-soll-es-aussehen'), '', da ? knopf(T('zurueck-zu-den-entwuerfen'), heim, 'gross', { id: 'stufezurueck' }) : null, bau, !da && vorn ? lieberAnders(true) : null, abgelegt ? ansichtenrand(d, zustand, tun) : null);
  }
  if (!e) {
    const wuensche = offeneBildwuensche(d, zustand);
    if (!neu.length && !doppelt.length && !wuensche.length) return rahmen(titelreihe(d, T('entwuerfe'), zustand, tun, { satz: mit.length ? T('so-sieht-sie-aus') : T('sammle-bilder-fuer-jede'), knoepfe: dazuknoepfe(d, tun, 'gross') }), alleSeiten(p, zustand, tun, false), mit.length ? null : lieberAnders(false));
    const frei = neu.length && !doppelt.length && !wuensche.length;
    return ablauf(T('passen-die-entwuerfe'), T('was-du-bestaetigst'), frei ? knopf(T('entwuerfe-bestaetigen') + ' →', tun.bestaetigeEntwuerfe, 'weiter gross', { id: 'bestaetigen' }) : null,
      wuensche.length ? el('section', { klasse: 'karte gelbkarte tunrand', role: 'note', id: 'bildfehlt' }, el('b', {}, T('erst-neues-bild'))) : null, alleSeiten(p, zustand, tun, true));
  }
  const bilder = variantenVon(d, e.eintrag_id);
  const v = gewaehlteVariante(d, e.eintrag_id);
  return rahmen(knopf('← ' + T('alle-seiten'), tun.alleSeiten, '', { id: 'alleseiten' }), titelreihe(d, N(e), zustand, tun),
    el('p', { klasse: 'neben hilfe' }, !bilder.length ? T('zu-dieser-seite-gibt-es') : bilder.length > 1 ? T('nur-eins-gebaut-mehrere') : v ? T('bestaetigt-genau-so') : T('noch-nicht-bestaetigt-satz')), !v && bilder.some((y) => y.herkunft === 'KI-Chat') ? kiHinweis() : null,
    bilder.length ? el('div', { klasse: 'varianten' }, bilder.map((y, i) => bildkarte(p, e, y, bilder.length > 1 ? String.fromCharCode(65 + (i % 26)) : '', zustand, tun, true))) : null,
    bilderfeld(bilder.length ? T('weitere-bilder-hineinziehen') : T('bilder-hineinziehen'), (l) => tun.neueVarianten(e.eintrag_id, l), () => tun.variantenWaehlen(e.eintrag_id), { hauptknopf: bilder.length ? 'rahmen' : 'blau' }),
    verworfeneBilder(p, seiten.find((s) => s.eintrag === e) || { verworfen: [] }, tun),
    bilder.length ? notizfeld(d, e, T('worauf-kommt-es-an'), tun, { id: 'gefaellt', placeholder: T('aufbau-farben-oder') }) : null,
    el('div', { klasse: 'feld' }, el('b', {}, T('name-der-seite')), titelfeld(e, tun)), ablageknoepfe(e, tun));
}
export const frischEntwuerfe = (p, zustand, tun) => [['.punkte', ansichtenrand(p.daten, zustand, tun)]];
