// „Gesamtausgabe“: was mit dem Projekt geschieht, wer baut, was noch fehlt, und alle Ausgaben auf einen Blick.
import { artVon } from '../logik/team.mjs';
import { N, T } from '../logik/sprache.mjs';
import { beschildert, el, knopf, mitDatei, punktzeichen, symbol, uhrzeit } from './bau.mjs';
import { fuehrtZu } from './ziel.mjs';
import { AUSGABEN, TEXT_AUSGABE } from './texte.mjs';
import { achtungKi, fehltKasten, fremdhinweis, istAgent, kiTor, nichtKopiertKarte, ortkarten, sprachwahl, uebergabe, uebergabestand, zumKasten } from './uebergabe.mjs';
import { durchgangsstand } from '../logik/durchgang.mjs';
import { eintragMit, zusatzMit } from '../logik/eintraege.mjs';
import { empfiehltAgent, freigabe } from '../logik/gesamt.mjs';
import { entwurfslage, etappenVon, schnellEtappen } from '../logik/plan.mjs';
import { naechsteVersion, pruefeVersion, tagVon, versionenVon } from '../logik/paket.mjs';
import { kiOffen } from '../logik/pruefung.mjs';
import { aktivieren, fragenKnopf, fragenListe } from './pruefung.mjs';
import { abgewaehltesGehtMit, hauptprojektZeile } from './team.mjs';
import { istUebersprungen } from '../logik/weg.mjs';
import { laufendeEtappe } from '../logik/plan.mjs';
import { wartendeBaurunde, wartendePlanrunde } from '../logik/schleife.mjs';
import { bilderkarten, danachTitel, dauerhinweis, entwurfFehltKarte, merkeWartende, nichtDabeiFeld, rundenfeld } from './runde.mjs';
import { berichtskarte } from './bericht.mjs';
import { standabgabekarte, standmitgabe } from './teilstand.mjs';
import { hatNummern } from '../logik/ordnernamen.mjs';
import { nichtDabei } from '../logik/rueckgabe.mjs';
import { ohneEntwurf } from '../logik/bauprompt.mjs';
import { bauweisesperre, bauweisewahl } from './bauweise.mjs';

const TA = TEXT_AUSGABE;
const KASTEN = { kasten: '#nochnoetig' };
const mitFettem = (schluessel, namen) => { const [vor, nach] = T(schluessel, '\u0000').split('\u0000'); return [vor, el('b', {}, namen.map((n) => T('zeichen', n)).join(', ')), nach]; };
// Was fehlt, beim Namen. Der erste Punkt hat den orangen Knopf, er führt genau zu diesem Feld.
const FEHLT = {
  pflicht: (z) => mitFettem('fehlt-pflicht', z.titel), zwei: (z) => mitFettem(z.zahl === 1 ? 'fehlt-ein-punkt' : 'fehlt-zwei-punkte', z.titel), punkte: (z) => mitFettem('fehlt-punkte', z.titel),
  pruefen: () => T('fehlt-pruefen'), planen: () => T('fehlt-planen'), inhalt: (z) => mitFettem('fehlt-inhalt', z.titel),
};
const fehltknopf = (z) => T({ pruefen: 'jetzt-pruefen-lassen-2', planen: 'jetzt-planen-lassen' }[z.art] || 'jetzt-beschreiben');
function noetig(stand, tun) {
  return fehltKasten('nochnoetig', stand.zeilen.filter((z) => !z.erfuellt).map((z, i) => el('div', { klasse: 'fehltzeile', id: 'noetig-' + z.id }, el('p', {}, FEHLT[z.art](z)),
    el('div', { klasse: 'reihe' }, knopf(fehltknopf(z) + (i ? '' : ' →'), () => tun.beschreibeFehlendes(z), i ? 'hoch' : 'weiter', { 'aria-label': z.titel && z.titel.length ? fehltknopf(z) + ': ' + z.titel[0] : null }),
      z.ueberspringen ? knopf(T('ueberspringen'), () => tun.ueberspringe(z.ueberspringen), 'hoch', { 'aria-label': T('ueberspringen') + ': ' + fehltknopf(z) }) : null))));
}

// Jeder Auftrag hat sein Zuhause auf einer eigenen Seite. Von hier geht es dorthin.
function einzelneAuftraege(d, zustand, tun) {
  const zuletzt = (k) => (zustand.uebergabe.zuletzt || {})[k] || '';
  const version = (art) => versionenVon(d).find((v) => v.art === art);
  const pruefung = [...d.PRUEFUNG].filter((p) => p.ausgegeben_am).sort((a, b) => (a.ausgegeben_am < b.ausgegeben_am ? 1 : -1))[0];
  const wartet = (k) => Object.entries(zustand.uebergabe.arten).some(([s, x]) => s.split(':')[0] === k && x.nr > 1);
  const stand = { pruefung: [pruefung && pruefung.ausgegeben_am, !!pruefung && !pruefung.eingespielt_am], aenderungspaket: [(version('Änderungspaket') || {}).ausgegeben_am, false] };
  for (const k of ['entwurf', 'plan', 'test', 'zweitpruefung']) stand[k] = [zuletzt(k), wartet(k)];
  return el('section', { klasse: 'karte innen stapel', id: 'alleausgaben', 'aria-labelledby': 'einzelntitel' }, el('h2', { id: 'einzelntitel' }, T('einzelnen-auftrag-holen')),
    AUSGABEN.map(([k, name]) => el('div', { klasse: 'eintragszeile', id: 'ausgabe-' + k }, el('b', { klasse: 'luecke' }, name), stand[k][1] ? el('span', { klasse: 'schild gelbschild' }, TA.fehlt) : null, stand[k][0] ? el('span', { klasse: 'neben' }, uhrzeit(stand[k][0])) : null, knopf(TA.hin, () => tun.zurUebergabe(k), '', { ...fuehrtZu('antwort', k), 'aria-label': T('oeffnen-3', name) }))));
}

// Gesamtausgaben, Änderungspakete und Rückgaben, das Neueste oben
function bisherAusgegeben(d) {
  const zeilen = [...versionenVon(d).map((v) => [T('version', v.nummer) + ', ' + (v.art === 'Änderungspaket' ? T('aenderungspaket') : T('gesamtausgabe')), v.ausgegeben_am]),
    // Im Schnellmodus geht ein Prompt zu allen Etappen hinaus. Er steht einmal da.
    ...d.RUNDE.filter((r, i, l) => r.gruppe_id && r.prompt && r.ausgegeben_am && l.findIndex((x) => x.gruppe_id === r.gruppe_id) === i).map((r) => [T('rueckgabe-zu-allen'), r.ausgegeben_am]),
    ...d.RUNDE.filter((r) => r.art === 'etappe' && !r.gruppe_id && r.ausgegeben_am && eintragMit(d, r.etappe_id)).map((r) => [r, etappenVon(d).findIndex((e) => e.eintrag_id === r.etappe_id) + 1])
      // Der erste Auftrag für Etappe 1 steckt in der Gesamtausgabe. Eine Rückgabe ist es erst ab der zweiten Runde.
      .filter(([r, n]) => r.nummer > 1 || n > 1).map(([r, n]) => [T(r.nummer > 1 ? 'rueckgabe-zu-etappe' : 'auftrag-zu-etappe', n), r.ausgegeben_am])].sort((a, b) => ((a[1] || '') < (b[1] || '') ? 1 : -1));
  return zeilen.length ? el('section', { klasse: 'karte innen stapel', id: 'bisherausgegeben', 'aria-labelledby': 'bishertitel' }, el('h2', { id: 'bishertitel' }, T('bisher-ausgegeben')), zeilen.map(([name, wann]) => el('div', { klasse: 'eintragszeile schmalezeile' }, el('b', { klasse: 'luecke' }, name), el('span', { klasse: 'neben' }, wann ? uhrzeit(wann) : T('datum-fehlt'))))) : null;
}

// Der Chat kennt schon Gebautes nur, wenn der Nutzer es anhängt.
const gehtMitFassung = (d) => istUebersprungen(d, 'Bauen') || d.ETAPPE.some((z) => z.gebaut_am || z.abgenommen_am);
const zipSatz = (d) => { const n = entwurfslage(d).mit.flatMap((s) => s.bilder).filter((v) => v.gewaehlt).length; return !n ? T('du-bekommst-zip') : n === 1 ? T('du-bekommst-zip-entwurf') : T('du-bekommst-zip-entwuerfe', n); };

const versionsfeld = (d, zustand) => {
  const fehler = el('p', { klasse: 'fehlertext', role: 'alert', id: 'versionsfehler' });
  const feld = el('input', { type: 'text', id: 'version', autocomplete: 'off', maxlength: 20, value: zustand.version || naechsteVersion(d), 'aria-describedby': 'versionsfehler', beiInput: () => { zustand.version = feld.value; fehler.textContent = ''; feld.removeAttribute('aria-invalid'); } });
  // Liefert die Nummer, oder sagt am Feld, was daran nicht stimmt.
  const nummer = () => { const v = pruefeVersion(d, feld.value); if (!v.fehler) return v.nummer; fehler.textContent = v.fehler; feld.setAttribute('aria-invalid', 'true'); feld.focus(); return ''; };
  return { nummer, zeile: [el('label', { klasse: 'reihe eng versionsreihe' }, el('b', {}, T('versionsnummer')), feld, el('span', { klasse: 'neben' }, T('kannst-du-so-lassen'))), fehler] };
};

// Ohne KI: alles lesbar, kein Auftrag
function dokumentation(d, stand, zustand, tun) {
  const v = versionsfeld(d, zustand);
  const gib = (wie) => { if (!stand.frei) return zumKasten(KASTEN.kasten); const n = v.nummer(); if (n) tun.gibDokumentation(wie, n); };
  return el('section', { klasse: 'karte innen stapel eigenkarte', 'aria-label': T('dokumentation') }, v.zeile,
    el('div', { klasse: 'reihe eng' }, zustand.kannOrdner ? knopf(T('ordner-speichern'), () => gib('ordner'), 'blau hoch', { id: 'holen-ordner' }) : null, knopf(T('als-download'), () => gib('zip'), zustand.kannOrdner ? 'hoch' : 'blau hoch', { id: 'holen' })),
    el('details', { klasse: 'klapptnicht', id: 'mehrholen' }, el('summary', { klasse: 'knopf' }, T('mehr-einstellen')), sprachwahl(zustand, tun)));
}

// Baut die KI gerade mehrere Etappen auf einmal? Wartet sie nur auf eine Rückgabe zu Fertigem, nicht.
const bautAlle = (d) => { const l = schnellEtappen(d); return l.some((e) => !zusatzMit(d, e.eintrag_id).gebaut_am) ? l.length : 0; };
const bautitel = (d) => (bautAlle(d) ? T('jetzt-alle-gebaut', bautAlle(d)) : T('jetzt-wird-gebaut'));

// „Jetzt wird gebaut“: im Reiter „Plan“, nachdem der Plan freigegeben ist
export function bauenseite(p, zustand, tun) {
  const d = p.daten;
  const etappe = laufendeEtappe(d);
  const wartet = wartendeBaurunde(d);
  const runde = wartet && !wartet.prompt ? wartet : null;
  merkeWartende(zustand, 'paket', runde);
  // Nach einem Wechsel der Bauweise gilt der alte Ordner nicht mehr.
  const { ort, bauchat, neuStart } = zustand.uebergabe;
  const agent = neuStart ? '' : zustand.uebergabe.agent;
  const rat = empfiehltAgent(d);
  const pc = ort === 'pc' || (!ort && rat);
  const stand = freigabe(d);
  // Die Versionsnummer vergibt die App.
  const los = (wie, mehr) => (stand.frei ? tun.gibGesamt(wie, naechsteVersion(d), mehr) : zumKasten(KASTEN.kasten));
  const zu = stand.frei ? bauweisesperre(d) : KASTEN;
  const s = uebergabestand(zustand, 'paket');
  const vorn = s.nr === 1 || (zustand.uebergabeOffen && zustand.uebergabeOffen.schluessel === 'paket');
  const beimAgenten = istAgent(zustand, 'paket');
  const neu = pc ? !agent : true;
  const weitere = pc && agent ? knopf(TA.neuerOrdner, () => los(zustand.kannOrdner ? 'ordner' : 'zip', { neu: true }), 'hoch', { id: 'holen-neu', sperre: stand.frei && zu }) : null;
  return el('main', { klasse: 'mitte ablaufseite' }, el('div', { klasse: 'seitenkopf' }, el('h1', { id: 'punkttitel', tabindex: '-1' }, vorn ? T('jetzt-wird-gebaut') : bautitel(d)), vorn || !bautAlle(d) ? null : el('p', { klasse: 'neben', id: 'schnellsatz' }, T('schnell-ein-bericht'))),
    [vorn && !stand.frei ? noetig(stand, tun) : null,
      vorn ? hauptprojektZeile(d, zustand.projekte) : null,
      uebergabe({ schluessel: 'paket', name: { holen: T('gesamtausgabe-holen'), geholt: T('gesamtausgabe-geholt') }, start: 'START_PROMPT.txt', gib: los, zu, neu: true, agentVorne: pc, nummeriert: hatNummern(d),
        oben: neu ? el('section', { klasse: 'karte gelbkarte tunrand', id: 'neuanfangen' }, el('h2', {}, beschildert(pc ? T('nimm-neuen-ordner') : T('fang-neuen-chat-an'))), el('p', {}, T('neuer-chat-grund'), (pc ? zustand.uebergabe.agent : bauchat) ? null : ' ' + T('nur-einmal'))) : null,
        karten: [ortkarten(zustand, tun, { bauen: true, gewaehlt: pc ? 'pc' : 'chat' }), bauweisewahl(d, tun)],
        vorab: [rat && !pc ? el('p', { klasse: 'ratzeile', id: 'agentenrat' }, symbol('info', 20), TA.rat) : null, el('p', {}, T('darin-steht-alles-entschiedene'), ' ', el('b', {}, pc ? T('du-bekommst-einen-ordner-kurz') : zipSatz(d))), abgewaehltesGehtMit(d, zustand, tun, T('in-der-gesamtausgabe'))],
        ohneMehr: true,
        chatknopf: (sperre) => [knopf(T('zip-datei-holen'), () => los('chat'), 'weiter hoch gross', { id: 'holen', sperre })], weitere, bekommst: T('zurueck-paket'),
        haengAn: !beimAgenten && gehtMitFassung(d) ? T('haeng-letzte-fassung-an') : null,
        nichtDabei: nichtDabeiFeld(d, etappe, vorn || !runde ? nichtDabei(d) : runde.nicht_dabei, true), bilder: bilderkarten(d, zustand, 'paket', tun), dauer: bautAlle(d) ? dauerhinweis('paket', zustand, tun) : null,
        dazwischen: etappe && !zusatzMit(d, etappe.eintrag_id).gebaut_am && ohneEntwurf(d) ? entwurfFehltKarte(d, zustand, 'paket', tun, d.ETAPPE.some((z) => z.gebaut_am) || d.RUNDE.some((r) => r.art === 'etappe' && r.eingespielt_am)) : null,
        danach: { titel: danachTitel(runde, beimAgenten), inhalt: rundenfeld(d, runde, 'paket', zustand, tun) } }, zustand, tun)]);
}

export function ansichtAusgabe(p, zustand, tun) {
  const d = p.daten;
  const stand = freigabe(d);
  // Wartet eine Antwort auf diese Gesamtausgabe, gehört sie in das Feld auf dieser Seite.
  const offeneRunde = wartendePlanrunde(d) || wartendeBaurunde(d);
  const runde = offeneRunde && !offeneRunde.prompt ? offeneRunde : null;
  merkeWartende(zustand, 'paket', runde);
  const s = uebergabestand(zustand, 'paket');
  const { ort, agent } = zustand.uebergabe;
  const ohne = d.PROJEKT[0].mit_ki === false;
  const liste = stand.frei ? null : noetig(stand, tun);
  const seite = (titel, satz, ...teile) => el('main', { klasse: 'mitte ablaufseite' }, el('div', { klasse: 'seitenkopf' }, el('h1', { id: 'punkttitel', tabindex: '-1' }, titel), satz ? el('p', { klasse: 'neben hilfe' }, satz) : null, ohne ? null : el('div', { klasse: 'reihe' }, fragenKnopf(d, zustand.fragenOffen, tun))),
    zustand.fragenOffen ? fragenListe(d, 'Vorgaben', tun) : null, teile.flat(5));
  if (ohne && !kiOffen(d, 'paket')) return seite(T('dokumentation'), T('vorgaben-plan-tests'), liste, dokumentation(d, stand, zustand, tun), artVon(d) === 'teil' ? standabgabekarte(tun) : null, el('section', { klasse: 'karte innen stapel', 'aria-labelledby': 'dochtitel' }, el('h2', { id: 'dochtitel' }, T('doch-an-eine-ki-geben')), el('p', {}, T('du-arbeitest-ohne-ki-nur-hier')), aktivieren(d, 'paket', tun, T('nur-hier-mit-ki'), false)));

  const v = versionsfeld(d, zustand);
  const los = (wie, mehr) => { if (!stand.frei) return zumKasten(KASTEN.kasten); const n = v.nummer(); if (n) tun.gibGesamt(wie, n, mehr); };
  const wahlsperre = bauweisesperre(d);
  const zu = stand.frei && wahlsperre;
  const pc = ort === 'pc' || (!ort && empfiehltAgent(d));
  const offen = durchgangsstand(d);
  const fragen = offen.offen + offen.spaeter;
  const fragenhinweis = fragen ? el('p', { klasse: 'neben', id: 'fragenhinweis' }, T('hinweis-noch-offen-die-ki', fragen === 1 ? T('1-frage-oder-vorschlag-ist') : T('fragen-oder-vorschlaege', fragen)), knopf(T('ansehen'), () => tun.geheZiel(offen.offen ? 'durchgang' : 'verschobenes'), 'verweis', { id: 'fragenansehen' })) : null;
  const geholt = s.nr > 1 && !(zustand.uebergabeOffen && zustand.uebergabeOffen.schluessel === 'paket' && zustand.uebergabeOffen.nr === 1);
  const mitFassung = !istAgent(zustand, 'paket') && gehtMitFassung(d);
  if (geholt) return seite(bautitel(d), bautAlle(d) ? T('schnell-ein-bericht') : '', fragenhinweis, kiTor(d, 'paket', TA.titel, tun,
    uebergabe({ schluessel: 'paket', name: { holen: T('gesamtausgabe-holen'), geholt: T('gesamtausgabe-geholt') }, start: 'START_PROMPT.txt', gib: los, neu: true, agentVorne: pc, nummeriert: hatNummern(d),
      // Damit dieselbe Ausgabe noch einmal kommt und keine neue Version entsteht.
      chatknopf: (sperre) => [knopf(T('zip-datei-holen'), () => los('chat'), 'weiter hoch gross', { id: 'holen', sperre })],
      nichtDabei: nichtDabeiFeld(d, laufendeEtappe(d), runde ? runde.nicht_dabei : nichtDabei(d), true), bilder: bilderkarten(d, zustand, 'paket', tun),
      haengAn: mitFassung ? T('haeng-letzte-fassung-an') : null, dauer: bautAlle(d) ? dauerhinweis('paket', zustand, tun) : null,
      danach: runde ? { titel: danachTitel(runde, istAgent(zustand, 'paket')), inhalt: rundenfeld(d, runde, 'paket', zustand, tun) } : { titel: T('danach-weiter'), inhalt: [el('p', {}, T('ki-wartet-auf-dich')), el('div', { klasse: 'reihe' }, knopf(T('weiter-pfeil') + ' →', () => tun.zurSchleife(), 'blau hoch', { ...fuehrtZu('schleife'), id: 'nachpaket' }))] } }, zustand, tun)));

  // Der KI-Chat bekommt nur noch eine ZIP-Datei mit allem.
  const knoepfe = !pc ? [[T('zip-datei-holen'), 'chat', 'holen']] : [[T('gesamtausgabe-holen'), zustand.kannOrdner ? 'ordner' : 'zip', 'holen'], [TA.kopieren, 'text', 'holen-text'], [TA.einzeln, 'chat', 'holen-einzeln', { einzeln: true }], [T('alles-als-zip'), 'zip', 'holen-zip']];
  const bauen = el('div', { klasse: 'uebergabe', id: 'uebergabe-paket', 'data-wer': pc ? 'agent' : 'chat', 'data-bereite': 'paket' }, el('section', { klasse: 'karte innen stapel eigenkarte', 'aria-labelledby': 'schritttitel' }, el('h2', { id: 'schritttitel', tabindex: '-1' }, T('alles-zum-bauen')),
    el('p', {}, T('darin-steht-alles-entschiedene'), pc ? null : [' ', el('b', {}, zipSatz(d))]), v.zeile, el('div', { klasse: 'reihe eng' }, knoepfe.map(([name, wie, id, mehr], i) => knopf(name, () => los(wie, mehr), i ? '' : 'blau', { id, sperre: zu }))),
    achtungKi(), zu ? el('p', { klasse: 'neben', id: 'sperrgrund' }, wahlsperre.grund) : null, nichtKopiertKarte('paket', zustand, tun),
    el('details', { klasse: 'klapptnicht mehrholen', id: 'mehrholen', open: !!zustand.mehrHolen, beiToggle: (e) => { zustand.mehrHolen = e.target.open; } }, el('summary', { klasse: 'knopf' }, T('mehr-einstellen')),
      ortkarten(zustand, tun, { bauen: true, gewaehlt: pc ? 'pc' : 'chat' }), empfiehltAgent(d) ? el('p', { klasse: 'ratzeile', id: 'agentenrat' }, symbol('info', 20), TA.rat) : null, sprachwahl(zustand, tun), abgewaehltesGehtMit(d, zustand, tun, T('in-der-gesamtausgabe')),
      pc && agent ? el('p', { klasse: 'hinweisfeld' }, mitDatei('dein-arbeitsordner-heisst', true, agent)) : null,
      !pc ? null : el('div', { klasse: 'reihe eng' }, agent ? knopf(TA.neuerOrdner, () => los(zustand.kannOrdner ? 'ordner' : 'zip', { neu: true }), '', { id: 'holen-neu', sperre: zu }) : null, knopf(TA.alles, () => los('datei'), '', { id: 'holen-datei', sperre: zu }), el('span', { klasse: 'klein' }, TA.allesWas))),
    s.nr > 1 ? el('div', {}, knopf('← ' + T('zurueck'), () => tun.uebergabeZeige('paket', 2), '', { id: 'schrittzurueck' })) : null));
  return seite(TA.titel, T('alles-was-ki-braucht'), liste, fragenhinweis, kiTor(d, 'paket', TA.titel, tun, fremdhinweis(tun), hauptprojektZeile(d, zustand.projekte), standmitgabe(d), bilderkarten(d, zustand, 'paket', tun).vorher, bauweisewahl(d, tun), nichtDabeiFeld(d, laufendeEtappe(d), nichtDabei(d), true), bauen,
    berichtskarte(d, tun), artVon(d) === 'teil' ? standabgabekarte(tun) : null, el('section', { klasse: 'karte innen stapel', 'aria-labelledby': 'neuerchattitel' }, el('h2', { id: 'neuerchattitel' }, T('in-neuem-chat-weiter')), el('p', {}, T('chat-voll-oder-weg')), el('div', {}, knopf(T('alles-holen'), () => (stand.frei ? tun.neuerChat('paket') : zumKasten(KASTEN.kasten)), '', { id: 'neuerchat', sperre: zu }))),
    einzelneAuftraege(d, zustand, tun), bisherAusgegeben(d)));
}
