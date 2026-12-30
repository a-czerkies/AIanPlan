// Bericht zum Projektstand, alles für einen neuen Chat und der Abschluss eines Projekts
import { T, inSprache, mitSprache } from './logik/sprache.mjs';
import { frage } from './anzeige/bau.mjs';
import { skizzeAlsPng } from './anzeige/skizze.mjs';
import { bildmasse, zeichneTafel } from './anzeige/tafel.mjs';
import { baueBericht, berichtsanleitung, berichtsdatei, berichtsstand, entferneBericht, gibBerichtAus, letzterBericht, merkeBericht } from './logik/bericht.mjs';
import { bauePmChatzip } from './logik/pmausgabe.mjs';
import { MAX_ANHANG, entferneAnhang, fuegeDateiHinzu, groesseAlsText } from './logik/projekt.mjs';
import { alsDateiteil } from './logik/pruefung.mjs';
import { schreibeZip } from './logik/zip.mjs';
import { tagWort } from './logik/termine.mjs';
import { heuteTag } from './logik/heute.mjs';
import { waehleZip } from './speichern/ordner.mjs';

export function berichtsaktionen({ zustand, dienst, tun, einmal, aendere, mitRueckweg, zeichne, zeichneMitFokus, zumTitel, hinweis, kopiere, waehleDateien }) {
  const daten = () => dienst.p.daten;
  const seite = (teil) => { Object.assign(zustand, { seite: null, reiter: 'Vorgaben', ablage: null, teil, fragenOffen: false, namensfeld: false, gesucht: null }); zeichne(); zumTitel(); };
  // „Speichern unter“ kommt vor dem Bauen, sonst lässt der Browser es nicht zu.
  const mitZiel = async (name, tu) => { const ziel = await waehleZip(name, dienst.p.id); if (!ziel) return null; try { return await tu(ziel); } finally { await ziel.raeumeAuf(); } };
  const wo = (ziel) => T(ziel.gespeichert ? 'zip-ist-gespeichert' : 'liegt-jetzt-in-deinem', ziel.name);
  const holtag = (id) => tagWort(heuteTag(new Date(daten().BERICHT.find((z) => z.eintrag_id === id).geholt_am)));

  return {
    zumAbschluss: () => seite('abschluss'),
    zumBericht: (art = 'zwischenbericht') => { zustand.berichtseite = { ...zustand.berichtseite, art, auf: [], stand: null, vorne: false }; seite('bericht'); },
    berichtVorne: (an) => { zustand.berichtseite.vorne = an; zeichne(); zumTitel(); },
    berichtForm: (form) => { zustand.berichtseite.form = form; zeichneMitFokus('form-' + form); },
    berichtAuf: (art) => { const { auf } = zustand.berichtseite; zustand.berichtseite.auf = auf.includes(art) ? auf.filter((x) => x !== art) : [...auf, art]; zeichneMitFokus('ansehen-' + art); },
    berichtStand: (id) => { zustand.berichtseite.stand = zustand.berichtseite.stand === id ? null : id; zeichneMitFokus('stand-' + id); },
    berichtHolen: (wie) => einmal(async () => {
      const p = dienst.p;
      const { art, form } = zustand.berichtseite;
      const jetzt = new Date();
      const stand = { ...berichtsstand(p.daten, jetzt), form };
      const letzter = letzterBericht(p.daten);
      const [abschrift, anhaenge] = [structuredClone(p.daten), new Map(p.anhaenge)];
      const baue = (dazu) => inSprache(tun.ausgabesprache(), () => baueBericht(abschrift, anhaenge, { art, form, stand, alt: letzter ? letzter.stand : null }, dazu, jetzt));
      let meldung = null;
      if (wie === 'text') {
        const x = await baue({});
        if (dienst.p !== p) return;
        if (!await kopiere(x.text, { still: true })) { await kopiere(x.text); if (dienst.p !== p) return; }
        meldung = () => T('kopiert');
      } else {
        const name = mitSprache(tun.ausgabesprache(), () => T('bericht-zip', alsDateiteil(stand.name), stand.tag)) + '.zip';
        const da = await mitZiel(name, async (ziel) => {
          const x = await baue({ macheBild: skizzeAlsPng, masse: bildmasse, macheTafel: zeichneTafel, weiter: () => berichtsanleitung(ziel.name) });
          if (dienst.p !== p) return null;
          await ziel.schreibe(schreibeZip(x.dateien));
          return { satz: () => wo(ziel), ohnePlatz: x.ohnePlatz };
        });
        if (!da || dienst.p !== p) return;
        if (da.ohnePlatz.length) await frage({ titel: T('nicht-alles-passt-hinein'), text: T('diese-entwuerfe-fehlen', da.ohnePlatz.join(', ')) });
        if (dienst.p !== p) return;
        meldung = da.satz;
      }
      gibBerichtAus(p.daten, { art, form }, jetzt);
      aendere('bericht');
      Object.assign(zustand.berichtseite, { vorne: false, wie });
      seite('bericht');
      hinweis(meldung);
    }, () => (wie === 'zip' ? T('zip-wird-erstellt') : T('prompt-wird-erstellt'))),
    berichtMerken: (id) => {
      const tag = holtag(id);
      const { ergebnis, zurueck } = mitRueckweg('bericht', () => merkeBericht(daten(), id));
      if (!ergebnis) return;
      Object.assign(zustand.berichtseite, { vorne: false, auf: [] });
      zeichne();
      zumTitel();
      hinweis(() => T('bericht-gemerkt', tag), zurueck);
    },
    berichtNicht: (id) => {
      const tag = holtag(id);
      const { zurueck } = mitRueckweg('bericht', () => entferneBericht(daten(), dienst.p.anhaenge, id));
      zustand.berichtseite.vorne = false;
      zeichne();
      zumTitel();
      hinweis(() => T('bericht-nicht-gemerkt', tag), zurueck);
    },
    berichtLoeschen: async (id) => {
      const p = dienst.p;
      const tag = holtag(id);
      if (!await frage({ titel: T('bericht-loeschen-frage', tag), text: T('bericht-loeschen-text'), knoepfe: [{ text: T('loeschen'), wert: true, klasse: 'rot' }, { text: T('abbrechen'), wert: null }] }) || dienst.p !== p) return;
      const { zurueck } = mitRueckweg('bericht', () => entferneBericht(daten(), p.anhaenge, id));
      zeichne();
      zumTitel();
      hinweis(() => T('bericht-geloescht', tag), zurueck);
    },
    berichtDateiWaehlen: async (id) => { const l = await waehleDateien(); if (l.length) await tun.berichtDatei(id, l); },
    berichtDatei: async (id, dateien) => {
      const p = dienst.p;
      const f = [...dateien][0];
      if (!f) return;
      if (f.size > MAX_ANHANG) { await frage({ titel: T('nicht-angehaengt'), text: T('gross-erlaubt-sind-10-mb', groesseAlsText(f.size)) }); return; }
      const inhalt = new Uint8Array(await f.arrayBuffer());
      if (dienst.p !== p || !p.daten.BERICHT.some((z) => z.eintrag_id === id)) return;
      const alt = berichtsdatei(p.daten, id);
      const { zurueck } = mitRueckweg('bericht', () => { if (alt) entferneAnhang(p.daten, p.anhaenge, alt.anhang_id); return fuegeDateiHinzu(p.daten, p.anhaenge, id, { name: f.name, medientyp: f.type, inhalt }); });
      zeichneMitFokus('berichtdatei');
      hinweis(() => T('wird-mit-aufgehoben', f.name), zurueck);
    },
    gibPmChat: () => einmal(async () => {
      const p = dienst.p;
      const [abschrift, anhaenge] = [structuredClone(p.daten), new Map(p.anhaenge)];
      const x = await inSprache(tun.ausgabesprache(), () => bauePmChatzip(abschrift, anhaenge, skizzeAlsPng));
      if (dienst.p !== p) return;
      const da = await mitZiel(x.name + '.zip', async (ziel) => { await ziel.schreibe(schreibeZip(x.dateien)); return () => wo(ziel); });
      if (!da || dienst.p !== p) return;
      const weg = [...x.ohnePlatz, ...x.fehlt];
      if (weg.length) await frage({ titel: T('nicht-alles-passt-hinein'), text: T('diese-dateien-fehlen', weg.join(', ')) });
      hinweis(da);
    }, () => T('zip-wird-erstellt')),
  };
}
