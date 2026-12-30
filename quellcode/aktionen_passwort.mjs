// Passwort abfragen, setzen, ändern und entfernen. Das Passwort selbst wird nirgends aufgehoben, nur der Schlüssel, und der nur in diesem Fenster.
import { T, jeSprache } from './logik/sprache.mjs';
import { el, frage, mehrzahl } from './anzeige/bau.mjs';
import { passwortdialog } from './anzeige/passwort.mjs';
import { liesProjektdatei } from './logik/projektdatei.mjs';
import { neuesGeheimnis, oeffneGeheimnis, pruefePasswort } from './logik/schluessel.mjs';
import { zeitstempel } from './logik/projekt.mjs';

const FALSCH = jeSprache(() => ({ fehler: T('das-passwort-stimmt-nicht'), feld: 'alt' }));

export function passwortaktionen({ tresor, dienst, tun, aendere, einmal, hinweis, zeichne, zeigeStart, verlasseProjekt, melde, raeumeFenster, imFormular, vergissEingefuegt, dateiStimmt, formatErlaubt }) {
  // Fragt nach dem Passwort einer Projektdatei. Kennt dieses Fenster den Schlüssel schon, fragt es nicht.
  // gemerkt: Schlüssel aus demselben Vorgang, damit zwei Dateien eines Projekts nur einmal fragen.
  const fuerDatei = (name, gemerkt = new Map()) => async (schluesseldaten) => {
    const da = tresor.nachSalz(schluesseldaten.salz) || gemerkt.get(schluesseldaten.salz);
    if (da) return da;
    const g = await passwortdialog({ titel: T('ist-geschuetzt', name), text: T('zum-oeffnen-passwort'), felder: [['alt', T('passwort')]], nachsatz: true },
      async ({ alt }) => { const wert = await oeffneGeheimnis(alt, schluesseldaten); return wert ? { wert } : FALSCH; });
    if (g) gemerkt.set(schluesseldaten.salz, g);
    return g;
  };

  // Wie tresor.lies, fragt aber bei einem gesperrten Projekt nach dem Passwort. Liefert „gesperrt“, wenn der Nutzer abbricht.
  // warum: Satz, der erklärt, wozu das Passwort gebraucht wird
  // Liefert null, wenn das Projekt nicht mehr im Browser liegt. Nach Abbruch oder Fehler gilt der Sperrzustand von vorher.
  async function liesAusBrowser(id, warum = '') {
    const vorher = tresor.geheimnis(id);
    let x = 'gesperrt';
    try { x = await frageUndLies(id, warum); } finally { if (x === 'gesperrt') tresor.merke(id, vorher); }
    return x;
  }

  async function frageUndLies(id, warum) {
    try { return await tresor.lies(id); } catch (e) {
      if (e.name !== 'Gesperrt') throw e;
      const satz = (await tresor.innen.liste()).find((x) => x.id === id);
      // Ein anderes Fenster kann es gerade gelöscht oder den Schutz entfernt haben.
      if (!satz) return null;
      if (!satz.kasten) return frageUndLies(id, warum);
      const { name } = satz.schild;
      const g = await passwortdialog({ titel: T('ist-geschuetzt', name), text: [...(warum ? [warum] : []), T('zum-oeffnen-passwort')], felder: [['alt', T('passwort')]], nachsatz: true, vergessen: !dienst.p },
        async ({ alt }) => { const wert = await oeffneGeheimnis(alt, e.schluesseldaten); return wert ? { wert } : FALSCH; });
      if (g === 'vergessen') await vergessen(satz);
      if (!g || g === 'vergessen') return 'gesperrt';
      tresor.merke(id, g);
      return frageUndLies(id, '');
    }
  }

  // Ein anderes Fenster kann das Projekt inzwischen geschützt haben. Dann soll auch eine Kopie aus diesem Fenster geschützt sein.
  // Liefert { geheimnis } oder null, wenn der Nutzer abbricht.
  async function fuerKopie(p) {
    const hier = tresor.geheimnis(p.id);
    if (!p.fremd || await tresor.zustandIm(p.id).catch(() => 'fehlt') !== 'anders') return { geheimnis: hier };
    const satz = (await tresor.innen.liste()).find((x) => x.id === p.id);
    if (!satz || !satz.kasten) return { geheimnis: hier };
    const { schluesseldaten } = satz;
    const g = await passwortdialog({ titel: T('das-projekt-hat-inzwischen'), text: [T('es-wurde-in-einem-anderen'), hier ? T('sonst-gilt-fuer-die-kopie') : T('sonst-kann-jeder-die-kopie')], felder: [['alt', T('passwort')]], los: T('kopie-verschluesseln'), mehr: [{ text: hier ? T('mit-bisherigem-passwort') : T('ohne-schutz-speichern'), wert: 'wie bisher' }] },
      async ({ alt }) => { const wert = await oeffneGeheimnis(alt, schluesseldaten); return wert ? { wert } : FALSCH; });
    return g ? { geheimnis: g === 'wie bisher' ? hier : g } : null;
  }

  // „Gesperrt“ darf nur dastehen, wenn es stimmt. Ist der Speicher voll, liegt im Browser vielleicht noch der alte Stand.
  async function raeumeOffenes(p) {
    await dienst.sichere();
    if (p.offen.size && p.ziel && !p.fremd) await dienst.speichereDatei();
    const wie = await tresor.zustandIm(p.id).catch(() => 'fehlt');
    if (p.fremd || wie === 'geschützt' || wie === 'fehlt') return true;
    const sicher = p.ziel && !p.offen.size && await dateiStimmt(p);
    const wahl = await frage({ titel: T('das-projekt-laesst-sich'), text: [T('im-browser-liegt-noch-ein', wie === 'offen' ? T('ohne-passwort') : T('mit-dem-bisherigen'), p.browserFehler ? ': ' + p.browserFehler : '.'),
      sicher ? T('du-kannst-ihn-aus-dem', p.ziel.name) : T('speichere-das-projekt')],
    knoepfe: [{ text: T('projekt-offen-lassen'), wert: null, klasse: 'blau' }, ...(sicher ? [{ text: T('aus-dem-browser-entfernen'), wert: true, klasse: 'rot' }] : [])] });
    if (!wahl || dienst.p !== p) return false;
    dienst.stoppe();
    await dienst.reihe;
    await dienst.pruefeFremd(p);
    if (p.fremd || p.offen.size) { await melde(p.fremd ? 'fremd' : await dienst.speichereDatei({ nutzer: true })); return false; }
    await tresor.loesche(p.id);
    dienst.verwirf();
    return 'entfernt';
  }

  async function vergessen(satz) {
    const n = satz.offen.length;
    const ja = await frage({ titel: T('ohne-passwort-bleibt-das'), text: [T('niemand-kann-ohne-passwort', satz.schild.name),
      T('du-kannst-das-projekt-aus', n ? T('aber-noch-in-keiner', mehrzahl(n, T('aenderung-steht'), T('aenderungen-stehen')), n === 1 ? T('waere') : T('waeren')) : '')],
    knoepfe: [{ text: T('behalten'), wert: null, klasse: 'blau' }, { text: T('aus-dem-browser-entfernen'), wert: true, klasse: 'rot' }] });
    if (!ja) return;
    await tresor.loesche(satz.id);
    // Beim Anlegen eines Teilprojekts bleiben die Eingaben stehen.
    if (!imFormular()) await zeigeStart();
    hinweis(() => T('ist-aus-diesem-browser', satz.schild.name));
  }

  // Vorher muss alles gesichert sein. Danach öffnet die App die neue Datei zur Probe, erst dann ersetzt sie die alte.
  async function stelleUm(neu, erfolg) {
    const p = dienst.p;
    if (!await formatErlaubt()) { if (dienst.p === p) hinweis(() => T('das-passwort-ist')); return; }
    if (!await dienst.sichere() && !p.fremd) { await frage({ titel: T('nichts-umgestellt'), text: [T('dein-stand-laesst-sich', p.browserFehler), T('das-passwort-bleibt-wie-es')] }); return; }
    if (p.ziel) {
      const vorher = await dienst.speichereDatei({ nutzer: true });
      if (dienst.p !== p) return;
      if (vorher !== 'ok') { await melde(vorher); if (dienst.p === p) await frage({ titel: T('das-passwort-ist-2'), text: T('umgestellt-wird-erst-wenn') }); return; }
    }
    const alt = tresor.geheimnis(p.id);
    const { geaendert_am: zeit } = p.daten.PROJEKT[0];
    // Mit neuer Zeit ist klar, dass dieser Stand jünger ist als eine Kopie ohne oder mit altem Passwort.
    const setze = (an) => { tresor.merke(p.id, an ? neu : alt); p.daten.PROJEKT[0].geaendert_am = an ? zeitstempel() : zeit; p.haltZeit(); };
    const ergebnis = await dienst.stelleUm(setze, async (bytes) => {
      const g = await liesProjektdatei(bytes, () => true, async () => neu);
      if (!!g.geheimnis !== !!neu || g.daten.PROJEKT[0].projekt_id !== p.id || g.anhaenge.size !== p.daten.ANHANG.filter((a) => a.typ === 'datei' && p.anhaenge.has(a.anhang_id)).length) throw new Error(T('die-neue-datei-liess-sich'));
    });
    if (dienst.p !== p) return;
    zeichne();
    if (ergebnis === 'fehler') { await frage({ titel: T('das-umstellen-hat-nicht'), text: [T('der-browser-meldet', p.grundText), T('es-wurde-nichts-umgestellt')] }); return; }
    if (ergebnis === 'fremd' || ergebnis === 'aussen' || ergebnis === 'fehlt' || ergebnis === 'ansehen') { await melde(ergebnis); return; }
    if (!p.ziel) aendere('projekt');
    await frage({ titel: erfolg.titel, text: [...erfolg.text, ...(p.ziel ? [T('ist-umgestellt', p.ziel.name)] : [T('es-ist-kein-ordner')]),
      ...(ergebnis === 'browser' ? [T('die-sicherung-im-browser', p.browserFehler.replace(/\.$/, ''))] : [])], knoepfe: [{ text: T('verstanden'), wert: null, klasse: 'blau' }] });
    if (ergebnis === 'browser') aendere('projekt');
  }

  const ALTE = () => T('aeltere-kopien-im-ordner');
  const NEU = () => [['eins', T('neues-passwort-mindestens')], ['zwei', T('neues-passwort-wiederholen')]];
  const stimmt = (alt) => oeffneGeheimnis(alt, tresor.geheimnis(dienst.p.id).schluesseldaten);
  const neues = async ({ eins, zwei }) => { const fehler = pruefePasswort(eins, zwei); return fehler ? { fehler, feld: 'eins' } : { wert: await neuesGeheimnis(eins) }; };

  Object.assign(tun, {
    passwortSetzen: () => einmal(async () => {
      const g = await passwortdialog({ titel: T('projekt-mit-passwort'), felder: [['eins', T('passwort-mindestens-zwoelf')], ['zwei', T('passwort-wiederholen')]], warnung: true, los: T('verschluesseln'),
        text: [T('verschluesselt-werden-die'), el('p', {}, T('aeltere-kopien-lesbar') + ' ', el('b', {}, T('was-du-an-eine-ki')))] }, neues);
      if (g) await stelleUm(g, { titel: T('das-projekt-ist-jetzt'), text: [T('bewahre-das-passwort', ALTE()), T('reste-deiner-bisherigen')] });
      // Namen von Dateien und Ordnern sollen nicht lesbar im Browser stehen bleiben.
      if (g) { tun.uebergabeSichern(); await tun.vergissOrdner(dienst.p.id); }
    }),
    passwortAendern: () => einmal(async () => {
      const g = await passwortdialog({ titel: T('passwort-aendern'), felder: [['alt', T('bisheriges-passwort')], ...NEU()], warnung: true, los: T('passwort-aendern'), text: T('sie-oeffnen-sich-weiter', ALTE()) },
        async (x) => (await stimmt(x.alt) ? neues(x) : FALSCH));
      if (g) await stelleUm(g, { titel: T('das-neue-passwort-gilt'), text: [T('aeltere-kopien-oeffnen')] });
    }),
    passwortEntfernen: () => einmal(async () => {
      const ja = await passwortdialog({ titel: T('passwort-entfernen'), felder: [['alt', T('bisheriges-passwort')]], los: T('schutz-entfernen'), text: T('danach-kann-jeder-die') },
        async ({ alt }) => (await stimmt(alt) ? { wert: true } : FALSCH));
      if (ja) await stelleUm(null, { titel: T('das-projekt-ist-nicht-mehr'), text: [T('die-projektdatei-oeffnet')] });
    }),
    sperren: () => einmal(async () => {
      const { id } = dienst.p;
      const { name } = dienst.p.daten.PROJEKT[0];
      const zu = await raeumeOffenes(dienst.p);
      if (!zu || (zu !== 'entfernt' && !await verlasseProjekt())) return;
      // Aus dem vollen Browser entfernt: Dieser Weg geht nicht über verlasseProjekt und räumt deshalb hier auf.
      if (zu === 'entfernt') raeumeFenster(true);
      tresor.merke(id, null);
      vergissEingefuegt(id);
      await zeigeStart();
      hinweis(() => zu === 'entfernt' ? T('ist-aus-dem-browser', name) : T('ist-gesperrt-2', name));
    }),
  });

  return { fuerDatei, liesAusBrowser, fuerKopie };
}
