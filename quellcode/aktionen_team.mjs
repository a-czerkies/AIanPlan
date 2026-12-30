// Aktionen zu „Hauptprojekt mit Teilprojekten“: Schalter, Verknüpfen, Hauptprojekt lesen.
import { T, jeSprache } from './logik/sprache.mjs';
import { frage, mehrzahl } from './anzeige/bau.mjs';
import { artdialog, teildialog } from './anzeige/team.mjs';
import { ARTNAMEN, aendereVerknuepfung, artVon, hauptAbdruck, setzeProjektart, stellungVon, teilprojekteVon, uebernimmHaupt } from './logik/team.mjs';
import { vieleVomHauptprojekt } from './logik/zuordnung.mjs';
import { nochBeiTeilenSatz } from './logik/teilereignisse.mjs';
import { offenBeiTeilprojekten } from './logik/abgabe.mjs';
import { zeitstempel } from './logik/projekt.mjs';
import { waehleProjektdateien } from './speichern/ordner.mjs';

const ZU = jeSprache(() => ({ text: T('abbrechen'), wert: null }));

export function teamaktionen({ zustand, dienst, sicherung, aendere, zeichneMitFokus, hinweis, ladeListe, einmal, lies, hole }) {
  const hauptliste = () => zustand.projekte.filter((x) => artVon(x) === 'haupt' && !x.daten.PROJEKT[0].archiviert_am && !(dienst.p && dienst.p.id === x.id));
  const hauptMit = (id) => { const x = hauptliste().find((y) => y.id === id); return x ? x.daten.PROJEKT[0] : null; };

  const abdruckVon = (id) => { const x = zustand.projekte.find((y) => y.id === id); return x && !x.gesperrt ? hauptAbdruck(x.daten) : null; };
  const holeMitMeldung = () => holeHaupt().catch(async (e) => { await frage({ titel: T('das-hat-nicht-geklappt'), text: T('der-browser-meldet', e.message) }); return null; });

  // Öffnet die Datei eines Hauptprojekts, ohne die Ansicht zu verlassen. Liefert seine Kennung oder null.
  async function holeHaupt() {
    const [quelle] = await waehleProjektdateien();
    if (!quelle) return null;
    const probleme = [];
    const g = await lies(quelle, probleme);
    if (!g) { await frage({ titel: T('die-datei-liess-sich-nicht'), text: T('an-der-datei-wurde-nichts'), punkte: probleme }); return null; }
    const q = g.daten.PROJEKT[0];
    if (artVon(g) !== 'haupt' || (dienst.p && dienst.p.id === q.projekt_id)) {
      await frage({ titel: T('ist-kein-hauptprojekt', q.name), text: T('es-ist-ein-waehle-die', ARTNAMEN[artVon(g)]) });
      return null;
    }
    const x = await hole(g);
    if (!x) return null;
    // Ließ es sich nicht ablegen, liegt im Browser noch der alte Stand mit seinem Schutz.
    if (x.satz) sicherung.merke(x.id, x.vorher);
    await ladeListe();
    if (x.satz || !hauptMit(x.id)) {
      if (!x.vorher) { sicherung.merke(x.id, null); await ladeListe(); }
      await frage({ titel: T('laesst-sich-hier-nicht', q.name), text: x.satz ? T('der-browser-konnte-es', x.grund) : T('es-ist-im-browser') });
      return null;
    }
    return x.id;
  }

  async function wechsle(ziel) {
    const { p } = dienst;
    const q = p.daten.PROJEKT[0];
    const art = artVon(p);
    let neu = null;
    let angaben = {};
    if (ziel === 'art') {
      neu = await artdialog(art);
      if (!neu) return;
      // Eine bestehende Verknüpfung geht verloren. Das sagt die App vorher.
      if (art !== 'einzel') {
        const n = art === 'haupt' ? teilprojekteVon(zustand.projekte, p.id).length : 0;
        const ja = await frage({ titel: T('soll-daraus-werden', ARTNAMEN[neu]), text: [T('ist-ein', q.name, ARTNAMEN[art], art === 'teil' ? T('die-verknuepfung-mit-geht', q.hauptprojekt_name, q.zustaendig ? T('auch-der-vermerk-wer-es') : '') : n ? T('die-verknuepfung', mehrzahl(n, T('teilprojekt-auf-diesem'), T('teilprojekte-auf-diesem'))) : T('teilprojekte-auf-anderen')), T('deine-inhalte-bleiben'), vieleVomHauptprojekt(p.daten) ? T('geholtes-wird-eigenes') : '', art === 'haupt' && offenBeiTeilprojekten(p.daten).length ? T('abgegebenes-wieder-selbst') : ''].filter(Boolean), knoepfe: [{ text: T('art-aendern', ARTNAMEN[neu]), wert: true, klasse: 'blau' }, ZU] });
        if (!ja) return;
      }
      if (neu === 'teil') {
        const x = await teildialog(hauptliste, holeMitMeldung);
        if (!x) return;
        angaben = { haupt: hauptMit(x.hauptId), zustaendig: x.zustaendig, abdruck: abdruckVon(x.hauptId) };
      }
    }
    if (dienst.p !== p) return;
    if (neu) setzeProjektart(p.daten, neu, angaben);
    if (ziel !== 'art') Object.assign(q, { mit_ki: ziel !== 'ohne', geaendert_am: zeitstempel() });
    aendere('ki');
    if (ziel === 'art') { zeichneMitFokus(); const k = document.querySelector('.projektwahl'); if (k) k.focus(); } else zeichneMitFokus('stellung-' + ziel);
    if (neu && neu !== 'einzel') hinweis(() => T('das-ist-jetzt-ein-unter', ARTNAMEN[neu]));
  }

  async function aendereVerknuepfungDialog() {
    const { p } = dienst;
    const q = p.daten.PROJEKT[0];
    const x = await teildialog(hauptliste, holeMitMeldung, { hauptId: q.hauptprojekt_id, zustaendig: q.zustaendig || '', bisher: { id: q.hauptprojekt_id, name: q.hauptprojekt_name || T('hauptprojekt') } });
    if (!x || dienst.p !== p) return;
    // Was schon geholt ist, bleibt da und gehört dann diesem Projekt. Das sagt die App vorher.
    if (x.hauptId !== q.hauptprojekt_id && vieleVomHauptprojekt(p.daten) && !await frage({ titel: T('anderes-hauptprojekt-nehmen'), text: T('geholtes-wird-eigenes'), knoepfe: [{ text: T('hauptprojekt-wechseln'), wert: true, klasse: 'blau' }, ZU] })) return;
    if (dienst.p !== p || !aendereVerknuepfung(p.daten, { haupt: hauptMit(x.hauptId), abdruck: abdruckVon(x.hauptId), zustaendig: x.zustaendig })) return;
    aendere('hauptprojekt');
    zeichneMitFokus();
    const k = document.querySelector('.projektwahl');
    if (k) k.focus();
    hinweis(() => T('verknuepfung-geaendert'));
  }

  return {
    hauptliste, hauptMit, abdruckVon,
    verknuepfungAendern: () => einmal(aendereVerknuepfungDialog),
    holeHaupt: () => new Promise((gut) => { einmal(async () => { gut(await holeHaupt()); }).then(() => gut(null)); }),
    stelle: (ziel) => { zustand.kiblase = null; if ((stellungVon(dienst.p.daten) === 'ohne') !== (ziel === 'ohne')) einmal(() => wechsle(ziel)); },
    projektartAendern: () => einmal(() => wechsle('art')),
    hauptUebernommen: () => {
      const id = dienst.p.daten.PROJEKT[0].hauptprojekt_id;
      const x = zustand.projekte.find((y) => y.id === id);
      if (!x || x.gesperrt) return;
      uebernimmHaupt(dienst.p.daten, x.daten.PROJEKT[0], zeitstempel(), hauptAbdruck(x.daten));
      aendere('hauptprojekt');
      zeichneMitFokus('reiter-aktiv');
    },
    // Für das Paket. Nach dem Passwort wird hier nie gefragt, die Ausgabe sagt, was fehlt.
    liesHaupt: async (daten) => {
      if (artVon(daten) !== 'teil') return null;
      try {
        const x = await sicherung.lies(daten.PROJEKT[0].hauptprojekt_id);
        return x && artVon(x.satz) === 'haupt' ? { daten: x.satz.daten, anhaenge: x.anhaenge } : null;
      } catch (e) { if (e.name === 'Gesperrt') return null; throw e; }
    },
    // Vor dem Archivieren eines Hauptprojekts mit Teilprojekten
    darfArchivieren: async (p) => {
      const n = artVon(p) === 'haupt' ? teilprojekteVon(zustand.projekte, p.id).length : 0;
      const beiTeilen = p.daten ? nochBeiTeilenSatz(p.daten) : '';
      return !(n || beiTeilen) || await frage({ titel: T('hauptprojekt-archivieren'), text: [n ? teilezahl(n) : '', beiTeilen].filter(Boolean), knoepfe: [{ text: T('archivieren'), wert: true, klasse: 'blau' }, ZU] }) === true;
    },
  };
}

export const teilezahl = (n) => T('dazu-auf-diesem-rechner', n === 1 ? T('gehoert-1-teilprojekt') : T('gehoeren-teilprojekte', n), n === 1 ? T('es-bleibt') : T('sie-bleiben'));
