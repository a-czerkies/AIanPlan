// Neues Projekt und Reiterleiste. Sie zeigen nur an und melden Klicks an „tun“.
import { T, jeSprache, W } from '../logik/sprache.mjs';
import { ORDNERHINWEIS, el, knopf, ordnerkasten, symbol, unterkante } from './bau.mjs';
import { wohinDamit, zuMehreren } from './wohin.mjs';
import { suchfeld } from './projektansicht.mjs';
import { belegungszeilen } from './belegung.mjs';
import { passwortkasten } from './passwort.mjs';
import { reiterknoepfe } from './reiter.mjs';
import { artschild, artzeilen, teilfelder } from './team.mjs';
import { ichfelder, typVon, typkacheln, typschild } from './projekttyp.mjs';
import { ARTNAMEN, artVon } from '../logik/team.mjs';
import { FARBEN } from '../logik/projekt.mjs';

const DATEIWEG = jeSprache(() => ([T('projektdatei-oeffnen'), T('eine-oder-mehrere-dateien')]));

const farbfeld = (farbe, klasse = 'farbe') => el('span', { klasse, farbe, 'aria-hidden': 'true' });

// halb: was beim Zurückgehen schon eingegeben war. Das Passwort gehört nicht dazu, das gibt man neu ein.
export function ansichtNeu(kannOrdner, tun, halb = {}) {
  let farbe = halb.farbe || FARBEN[3][1];
  let mitKi = halb.mitKi !== false;
  let art = halb.art || 'einzel';
  let ordner = halb.ordner || null;
  let fuehrt = halb.fuehrt === undefined ? tun.fuehrungVorschlag() : halb.fuehrt;
  // Bei einem Hauptprojekt schlägt die App „Ja“ vor, bis der Nutzer selbst wählt. Damit das zu sehen ist, geht „Mehr einstellen“ dann auf.
  let geteilt = halb.geteilt;
  const teiltJetzt = () => (geteilt === undefined ? art === 'haupt' : geteilt);
  const auswahl = (knoepfe, wert) => knoepfe.forEach(([k, w]) => k.setAttribute('aria-pressed', String(w === wert)));
  const schalter = (paare, id, tu) => paare.map(([n, w]) => [el('button', { type: 'button', id: id + (w ? 'ja' : 'nein'), beiClick: () => tu(w) }, n), w]);
  const name = el('input', { type: 'text', id: 'name', autocomplete: 'off', 'aria-describedby': 'neufehler', value: halb.name || '' });
  const fehler = el('div', { klasse: 'fehlertext', id: 'neufehler', role: 'alert' });
  const farben = FARBEN.map(([n, f]) => [el('button', { type: 'button', klasse: 'farbwahl', 'aria-label': W(n), title: W(n), farbe: f, beiClick: () => { farbe = f; auswahl(farben, f); } }, '✓'), f]);
  const ki = schalter([[T('ohne-ki'), false], [T('mit-ki'), true]], 'ki-', (w) => { mitKi = w; auswahl(ki, w); kiwahl.classList.toggle('an', w); kisatz.hidden = !w; kostenlos.hidden = !w; });
  const kisatz = el('span', { klasse: 'kifehler', id: 'kifehler', hidden: !mitKi }, el('br'), T('ki-kann-fehler') + ' ' + T('ki-kann-fehler-satz'));
  const kostenlos = el('div', { id: 'kostenlos', klasse: 'gelbkasten', hidden: !mitKi }, el('b', {}, T('kostenlos-titel')), el('p', {}, T('kostenlos-satz'), ' ', el('span', { klasse: 'neben' }, T('kostenlos-stand'))));
  const kiwahl = el('div', { klasse: 'umschalter kiwahl' + (mitKi ? ' an' : ''), role: 'group' }, ki.map(([k]) => k));
  // Die Wahl gilt für die Person und steht nur im Browser.
  const fuehrwahl = [[true, 'fuehrung-ja', [T('fuehrung-ja'), T('fuehrung-ja-was')]], [false, 'fuehrung-nein', [T('fuehrung-nein'), T('fuehrung-nein-was')]]].map(([w, id, [name1, was]]) => { const haken = el('b', { klasse: 'typhaken' }, '✓ ' + T('ausgewaehlt')); return { w, haken, k: el('button', { type: 'button', klasse: 'fuehrwahl', id, beiClick: () => { fuehrt = w; zeigeFuehrwahl(); } }, el('b', { klasse: 'fuehrname' }, name1), el('span', {}, was), haken) }; });
  const zeigeFuehrwahl = () => fuehrwahl.forEach(({ w, haken, k }) => { k.setAttribute('aria-pressed', String(w === fuehrt)); haken.hidden = w !== fuehrt; });
  zeigeFuehrwahl();
  // „Projektmanagement“ hat eigene Worte und fragt nach deinem Namen.
  const [kifrage, kiwas] = [el('b', {}), el('span', {})];
  const ich = ichfelder(halb.ich);
  const ichkasten = el('section', { klasse: 'karte', id: 'ichkasten', 'aria-label': T('wie-heisst-du-im-projekt') }, el('b', {}, T('wie-heisst-du-im-projekt')), ich.felder);
  const typ = typkacheln(halb.typ, () => zeigeTyp());
  const zeigeTyp = () => {
    const pm = typ.wert() === 'projektmanagement';
    ichkasten.hidden = !pm;
    kifrage.textContent = pm ? T('hilft-eine-ki') : T('baut-eine-ki');
    kiwahl.setAttribute('aria-label', kifrage.textContent);
    kiwas.textContent = ' ' + (pm ? T('mit-ki-was-pm') : T('mit-ki-was'));
    name.placeholder = art === 'teil' ? T('zum-beispiel-terminkalender') : pm ? T('zum-beispiel-umzug') : T('zum-beispiel-vereinsliste');
  };
  const teilen = schalter([[T('nein'), false], [T('ja'), true]], 'teilen-', (w) => { geteilt = w; zeigeTeilen(); });
  const mehrere = zuMehreren();
  const zeigeTeilen = () => { auswahl(teilen, teiltJetzt()); mehrere.hidden = !teiltJetzt(); };
  zeigeTeilen();
  auswahl(farben, farbe);
  auswahl(ki, mitKi);
  const teil = teilfelder(tun.hauptliste, tun.holeHaupt, halb.teil);
  const teilkasten = el('div', { klasse: 'teilkasten' }, teil.kasten);
  const titel = el('h1', {});
  const arten = el('div', { klasse: 'stapel eng' });
  const schutz = passwortkasten();
  const mehr = el('section', { klasse: 'karte mehrkasten', id: 'mehrkasten', 'aria-label': T('mehr-einstellen'), hidden: true },
    el('div', { klasse: 'feld', role: 'group', 'aria-label': T('farbe') }, el('b', {}, T('farbe')), el('div', { klasse: 'reihe eng' }, farben.map(([k]) => k)), el('span', { klasse: 'neben', id: 'farbefest' }, T('farbe-steht-fest'))), el('hr'),
    el('div', { klasse: 'feld', role: 'group', 'aria-label': T('mehrere-arbeiten-mit') }, el('b', {}, T('mehrere-arbeiten-mit')), el('div', { klasse: 'reihe eng' }, el('div', { klasse: 'umschalter jaschalter' }, teilen.map(([k]) => k)), el('span', { klasse: 'neben' }, T('mehrere-arbeiten-was'))), mehrere), el('hr'), schutz.kasten);
  const mehrzeile = el('div', { klasse: 'reihe eng' }, knopf(T('mehr-einstellen'), () => { zeigeMehr(); farben.find(([, f]) => f === farbe)[0].focus(); }, 'hoch', { id: 'mehreinstellen' }), el('span', { klasse: 'neben' }, T('mehr-einstellen-was')));
  const zeigeMehr = () => { mehr.hidden = false; mehrzeile.hidden = true; };
  const setzeArt = (w) => {
    art = w;
    titel.textContent = w === 'teil' ? T('neues-teilprojekt') : T('neues-projekt');
    zeigeTyp();
    arten.replaceChildren(...artzeilen(w, T('ausgewaehlt'), (x) => { setzeArt(x); document.getElementById('art-' + x).focus(); }));
    teilkasten.hidden = w !== 'teil';
    zeigeTeilen();
    if (w === 'haupt') zeigeMehr();
  };
  setzeArt(art);
  if (halb.mehr) zeigeMehr();
  tun.neuStand = () => ({ name: name.value, farbe, mitKi, fuehrt, art, ordner, geteilt, typ: typ.wert(), ich: ich.werte(), mehr: !mehr.hidden, teil: teil.werte() });
  const imOrdner = (o) => (o ? T('ordner-die-datei-heisst', o.name) : kannOrdner ? T('noch-kein-ordner-satz') : T('dieser-browser-speichert'));
  const ort = el('span', { id: 'ort', klasse: 'neben' }, imOrdner(ordner));
  const kasten = kannOrdner ? ordnerkasten() : null;
  if (kasten) kasten.hidden = !!ordner;
  const waehle = knopf(T('ordner-waehlen'), async () => {
    const o = await tun.waehleOrdner();
    if (o === 'download') { ordner = null; ort.textContent = T('kein-ordner-du-speicherst'); } else if (o) { ordner = o; ort.textContent = imOrdner(o); }
    if (kasten) kasten.hidden = !!ordner;
  }, 'hoch', { id: 'ordnerwahl', title: ORDNERHINWEIS(), sperre: !kannOrdner && T('sperr-ordner') });
  const formular = el('form', { klasse: 'ablaufseite neu', novalidate: true, beiSubmit: (e) => {
    e.preventDefault();
    if (!typ.wert()) { typ.melde(); return; }
    if (!name.value.trim()) {
      fehler.textContent = T('gib-dem-projekt-einen');
      name.setAttribute('aria-invalid', 'true');
      name.focus();
      return;
    }
    if (art === 'teil' && !teil.pruefe()) return;
    tun.anlegen({ name: name.value, farbe, mitKi, art, typ: typ.wert(), ich: ich.werte(), geteilt: teiltJetzt(), ...(art === 'teil' ? teil.werte() : {}) }, ordner, schutz.werte(), schutz.melde, fuehrt);
  } },
  el('div', { klasse: 'seitenkopf' }, titel, el('p', { klasse: 'neben' }, T('alles-laesst-sich-aendern'))),
  el('section', { klasse: 'karte unsicher', id: 'unsicher', 'aria-label': T('noch-unsicher') }, el('div', {}, el('h2', {}, T('noch-unsicher')), el('p', {}, T('sieh-dir-ablauf-an'))), knopf(T('ablaeufe-ansehen'), tun.hilfeAblaeufe, '', { id: 'ablaeufeansehen' })),
  typ.kasten,
  el('section', { klasse: 'karte' }, el('label', { klasse: 'feld' }, el('b', {}, T('wie-heisst-es')), name, el('span', { klasse: 'neben', id: 'namefest' }, T('name-steht-fest'))), fehler), ichkasten,
  el('section', { klasse: 'karte' }, kifrage, kiwahl, el('p', {}, el('b', {}, T('mit-ki') + ':'), kiwas, el('br'), el('b', {}, T('ohne-ki') + ':'), ' ' + T('ohne-ki-was')), el('p', { klasse: 'neben' }, el('b', {}, T('spaeter-umschalten')), kisatz), kostenlos),
  el('section', { klasse: 'karte', id: 'fuehrungkarte', role: 'group', 'aria-label': T('fuehrung-frage') }, el('b', {}, T('fuehrung-frage')), el('div', { klasse: 'fuehrreihe' }, fuehrwahl.map(({ k }) => k)), el('p', { klasse: 'neben' }, T('fuehrung-umschalten'))),
  el('section', { klasse: 'karte', 'aria-label': T('was-fuer-ein-projekt') }, el('b', {}, T('was-fuer-ein-projekt')), arten, teilkasten),
  el('section', { klasse: 'karte' }, el('b', {}, T('wo-speichern')), el('div', { klasse: 'reihe eng' }, waehle, ort), kasten, wohinDamit()), mehrzeile, mehr,
  el('div', { klasse: 'reihe eng' }, el('button', { type: 'submit', id: 'projektanlegen', klasse: 'knopf weiter gross' }, T('projekt-anlegen') + ' →'), knopf(T('abbrechen'), () => tun.abbrechen(), 'hoch', { id: 'neuzurueck' })));
  return el('main', {}, formular);
}

// alle: die ganze Projektliste, auch das offene und archivierte Projekte
export function reiterleiste(p, aktiv, alle, tun, geschuetzt) {
  const projekt = p.daten.PROJEKT[0];
  const menue = el('div', { klasse: 'menue', id: 'projektmenue', hidden: true },
    el('div', { klasse: 'menuekopf' }, typschild(projekt)),
    el('button', { type: 'button', id: 'projektwechseln', klasse: 'zweizeilig', beiClick: tun.projekteZeigen }, el('b', {}, T('projekt-wechseln')), el('span', { klasse: 'klein' }, T('alle-projekte-auf-diesem'))),
    el('button', { type: 'button', title: DATEIWEG[1], beiClick: tun.dateiOeffnen }, DATEIWEG[0]),
    el('button', { type: 'button', beiClick: tun.neu }, T('neues-projekt-2')),
    el('button', { type: 'button', id: 'projektkopieren', klasse: 'zweizeilig', beiClick: tun.projektKopieren }, el('b', {}, T('als-neues-projekt-kopieren')), el('span', { klasse: 'klein' }, T('als-neues-projekt-kopieren-was'))),
    tun.kannUmsteigen() ? el('button', { type: 'button', id: 'mitagentweiter', klasse: 'zweizeilig', beiClick: tun.zumUmstieg }, el('b', {}, T('mit-agent-weiter')), el('span', { klasse: 'klein' }, T('mit-agent-weiter-was'))) : null, el('hr'),
    el('button', { type: 'button', id: 'projektartaendern', klasse: 'zweizeilig', beiClick: tun.projektartAendern }, el('b', {}, T('projektart-aendern')), el('span', { klasse: 'klein' }, T('projektart-jetzt', ARTNAMEN[artVon(p)]))),
    artVon(p) === 'teil' ? el('button', { type: 'button', id: 'verknuepfungaendern', klasse: 'zweizeilig', beiClick: tun.verknuepfungAendern }, el('b', {}, T('verknuepfung-aendern')), el('span', { klasse: 'klein' }, T('verknuepfung-aendern-jetzt', projekt.hauptprojekt_name || T('hauptprojekt')))) : null,
    artVon(p) === 'teil' ? el('button', { type: 'button', id: 'standfuershaupt', klasse: 'zweizeilig', beiClick: () => tun.zumStandAbgeben(true) }, el('b', {}, T('stand-fuers-hauptprojekt')), el('span', { klasse: 'klein' }, T('stand-fuers-hauptprojekt-was', projekt.hauptprojekt_name || T('hauptprojekt')))) : null,
    artVon(p) === 'haupt' ? el('button', { type: 'button', id: 'staendederteile', klasse: 'zweizeilig', beiClick: () => tun.zuTeilstaenden(true) }, el('b', {}, T('teilprojekte-seite')), el('span', { klasse: 'klein' }, T('staende-der-teilprojekte-was'))) : null,
    typVon(projekt) === 'projektmanagement' ? el('button', { type: 'button', id: 'ichaendern', klasse: 'zweizeilig', beiClick: tun.ichAendern }, el('b', {}, T('dein-name-im-projekt')), el('span', { klasse: 'klein' }, [projekt.ich_vorname, projekt.ich_nachname].filter(Boolean).join(' ') || T('noch-nicht-eingetragen'))) : null,
    el('button', { type: 'button', id: 'menueladen', klasse: 'zweizeilig', beiClick: tun.projektdateiLaden }, el('b', {}, T('projektdatei-herunterladen')), el('span', { klasse: 'klein' }, T('eine-kopie-fuer-downloads'))),
    geschuetzt ? [el('button', { type: 'button', klasse: 'zweizeilig', beiClick: tun.sperren }, el('b', {}, T('jetzt-sperren')), el('span', { klasse: 'klein' }, T('speichert-und-schliesst'))),
      el('button', { type: 'button', beiClick: tun.passwortAendern }, T('passwort-aendern')), el('button', { type: 'button', beiClick: tun.passwortEntfernen }, T('passwort-entfernen'))]
      : el('button', { type: 'button', klasse: 'zweizeilig', beiClick: tun.passwortSetzen }, el('b', {}, T('mit-passwort-schuetzen')), el('span', { klasse: 'klein' }, T('verschluesselt-die'))),
    belegungszeilen(projekt, tun), el('button', { type: 'button', id: 'menuefuehrung', klasse: 'zweizeilig', beiClick: () => tun.fuehrungUm() }, el('b', {}, T(tun.fuehrt() ? 'fuehrung-aus' : 'fuehrung-an')), el('span', { klasse: 'klein' }, T(tun.fuehrt() ? 'fuehrung-aus-was' : 'fuehrung-ja-was'))), el('button', { type: 'button', id: 'tutorialneu', klasse: 'zweizeilig', beiClick: tun.rundgangNeu }, el('b', {}, T('tutorial-neu')), el('span', { klasse: 'klein' }, T('tutorial-neu-was'))), el('hr'),
    typVon(projekt) === 'projektmanagement' ? el('button', { type: 'button', id: 'menueabschluss', klasse: 'zweizeilig', beiClick: () => tun.zumAbschluss() }, el('b', {}, T('projekt-abschliessen')), el('span', { klasse: 'klein' }, T('menue-abschluss-was'))) : null,
    el('button', { type: 'button', klasse: 'zweizeilig', beiClick: tun.projektArchivieren }, el('b', {}, T('projekt-archivieren')), el('span', { klasse: 'klein' }, T('verschwindet-aus-heute-und'))),
    el('button', { type: 'button', klasse: 'zweizeilig rotschrift', beiClick: tun.projektLoeschen }, el('b', {}, T('projekt-loeschen-2')), el('span', { klasse: 'klein' }, T('mit-rueckfrage-die'))));
  // Es endet über der Fußleiste. Was nicht hineinpasst, lässt sich rollen.
  const zeige = (an) => { menue.hidden = !an; if (an) menue.style.maxHeight = Math.max(200, unterkante() - menue.getBoundingClientRect().top - 8) + 'px'; schalter.setAttribute('aria-expanded', String(an)); };
  const schalter = el('button', { type: 'button', klasse: 'projektwahl', 'aria-expanded': 'false', 'aria-controls': 'projektmenue', title: projekt.name, beiClick: () => zeige(menue.hidden) },
    farbfeld(projekt.farbe, 'farbe hoch'), el('span', { klasse: 'wahlname' }, projekt.name), artschild(p), el('span', { 'aria-hidden': 'true' }, '▾'));
  const huelle = el('div', { klasse: 'projektplatz',
    beiKeydown: (e) => { if (e.key === 'Escape' && !menue.hidden) { zeige(false); schalter.focus(); } },
    beiFocusout: (e) => { if (!huelle.contains(e.relatedTarget)) zeige(false); } }, schalter, menue);
  // Nach der Wahl zu, sonst steht das Menü hinter einer Rückfrage offen.
  menue.addEventListener('click', (e) => { if (e.target.closest('button')) zeige(false); });
  return el('div', { klasse: 'reiterleiste', 'data-reiter': aktiv, 'data-typ': typVon(projekt) === 'projektmanagement' ? 'pm' : null }, huelle, reiterknoepfe(p, aktiv, tun), el('div', { klasse: 'kopfende' }, suchfeld(p, tun), el('button', { type: 'button', id: 'verlaufknopf', klasse: 'kopfknopf', 'aria-current': aktiv === 'Projektverlauf' ? 'page' : null, beiClick: () => tun.zeigeReiter('Projektverlauf'), title: typVon(projekt) === 'projektmanagement' ? T('projektverlauf') : null }, symbol('verlauf', 20), el('span', { klasse: 'verlaufwort' }, T('projektverlauf')))));
}
