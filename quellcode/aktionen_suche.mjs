// Woher die KI die Unterlagen bekommt: Ordner auf dem PC oder eine Suche mit der eigenen KI. Die App schreibt nur Texte, sie sucht nie selbst.
import { T, mitSprache, oberflaechensprache, sprache } from './logik/sprache.mjs';
import { ausgabespracheVon } from './anzeige/uebergabe.mjs';
import { angabenAus, beginneSuche, dateinameSuche, fehltFuerSuche, gemeinsameFunde, hakeFund, istLang, laufendeSuche, naechsteRunde, nimmFundliste, suchprompt, wegVonAbgleich } from './logik/unterlagensuche.mjs';
import { dateinamePm, gibAbgleichAus, pmNummer, promptAbgleich, promptStand, wartenderAbgleich } from './logik/pmprompts.mjs';
import { heuteTag } from './logik/heute.mjs';
import { ladeHerunter } from './speichern/ordner.mjs';
import { ortZurKi } from './logik/quellen.mjs';
import { pruefeFundliste } from './logik/fundliste.mjs';
import { zeitstempel } from './logik/projekt.mjs';
import { zuletztAbgeglichen } from './logik/pmweg.mjs';

const SUCHSCHRITTE = ['setzeSuchweg', 'setzeSuche', 'beginneSuche', 'holeSuchzug', 'holePmOrdner', 'zurRunde', 'zurFundliste', 'rundenzeit', 'holeSuchprompt', 'liesSuche', 'ueberspringSuche', 'naechsteSuche', 'sucheNeu', 'hakeFund', 'eigenerFund', 'eigenerFundWeg', 'holeSuchende'];

export function suchaktionen({ zustand, dienst, tun, aendere, zeichne, zeichneMitFokus, zumTitel, hinweis, kopiere }) {
  const daten = () => dienst.p.daten;
  const inSprache = (tu) => mitSprache(ausgabespracheVon(zustand.uebergabe) || oberflaechensprache(), tu);
  const seite = () => zustand.pmseite;
  // Die Suche, die gerade zu sehen ist, auch wenn ihr letzter Prompt schon hinausging
  const suche = () => { const s = seite(); const l = laufendeSuche(daten(), s.art, s.termin_id || null); if (l) return l; const w = wartenderAbgleich(daten(), s.art, s.termin_id || null); return wegVonAbgleich(w) === 'schritt' ? w : null; };
  const zeige = (mehr) => { zustand.pmfehler = null; zustand.nichtsDa = null; zustand.roh2.pm = ''; Object.assign(seite(), { vorne: false, geholt: false, datei: null, kuerzer: false }, mehr); zeichne(); zumTitel(); };
  const neueAngaben = (alt = null) => {
    const seit = seite().art === 'neues' && zuletztAbgeglichen(daten());
    if (alt) return { ki: alt.ki, ort: alt.ort, worte: alt.worte || daten().PROJEKT[0].name, ohne: !alt.worte, zeitraum: 'eigen', von: alt.von, bis: alt.bis, wie: 'schritt' };
    return { ki: '', ort: '', worte: daten().PROJEKT[0].name, ohne: false, zeitraum: seit ? 'eigen' : '', von: seit ? heuteTag(new Date(seit)) : '', bis: heuteTag(), wie: '' };
  };
  // Gibt einen Prompt hinaus, als Text oder als Datei. Klappt das Kopieren nicht, zeigt die App ihn an.
  async function gibHinaus(x, wie) {
    const [p, s] = [dienst.p, seite()];
    if (wie === 'datei') ladeHerunter(x.datei, new TextEncoder().encode(x.text), 'text/markdown');
    else if (!await kopiere(x.text, { still: true })) await kopiere(x.text);
    if (dienst.p !== p || seite() !== s) return false;
    Object.assign(s, { vorne: false, neu: false, liste: false, geholt: true, datei: wie === 'datei' ? { name: x.datei, sprache: x.sprache } : null });
    zustand.pmfehler = null;
    zeichne();
    const f = document.getElementById('schritttitel');
    if (f) f.focus({ preventScroll: true });
    scrollTo(0, 0);
    hinweis(() => (wie === 'datei' ? T('liegt-in-downloads', x.datei) : T('kopiert')));
    return true;
  }
  // Fehlt eine Angabe, sagt es die Seite an der Stelle.
  const vollstaendig = () => {
    const fehlt = fehltFuerSuche(seite().such);
    seite().suchfehlt = fehlt.length > 0;
    if (!fehlt.length) return true;
    zeichne();
    const k = document.getElementById('suche-' + ({ zeitraum: 'zeit' }[fehlt[0]] || fehlt[0]));
    if (k) { k.scrollIntoView({ block: 'center' }); const f = k.querySelector('button, input:not([disabled])'); if (f) f.focus({ preventScroll: true }); }
    return false;
  };
  const letzterText = (weg, mehr) => { const { art, termin_id: t = null } = seite(); return art === 'stand' ? promptStand(daten(), 'x', new Date(), weg, mehr).text : promptAbgleich(daten(), 'x', new Date(), t, weg, mehr).text; };

  const aktionen = {
    setzeSuchweg: (w) => { Object.assign(seite(), { weg: w, suchfehlt: false }); if (w === 'sucht') seite().such ||= neueAngaben(); zeichneMitFokus('weg-' + w); },
    setzeSuche: (x) => {
      const s = seite().such;
      Object.assign(s, x);
      if (x.ki && ortZurKi(x.ki)) s.ort = ortZurKi(x.ki);
      if (x.zeitraum || x.von !== undefined || x.bis !== undefined) s.wie = '';
      if (x.zeitraum === 'eigen' && !s.bis) s.bis = heuteTag();
      const f = document.activeElement;
      zeichneMitFokus(f && f.id ? f.id : 'suchki');
    },
    // „Noch einmal kopieren“ bei einer Suche in einem Zug zeigt die Angaben wieder.
    suchangabenZurueck: () => { const w = wartenderAbgleich(daten(), seite().art, seite().termin_id || null); if (wegVonAbgleich(w) === 'zug') seite().such = { ...neueAngaben(w.suche), wie: 'zug' }; },
    // Weg „Ordner auf meinem PC“: Der Pfad geht vom Feld in den Prompt und wird nirgends behalten.
    holePmOrdner: async (wie) => {
      const feld = document.getElementById('ordnerpfad');
      const pfad = feld ? feld.value.trim() : '';
      if (!pfad) { const f = document.getElementById('pfadfehlt'); if (f) f.hidden = false; if (feld) feld.focus(); return; }
      const { art, termin_id: t = null } = seite();
      const x = inSprache(() => ({ ...gibAbgleichAus(daten(), art, { termin_id: t, weg: 'ordner', pfad }), datei: dateinamePm(art), sprache: sprache() }));
      feld.value = '';
      aendere('abgleich');
      await gibHinaus(x, wie);
    },
    suchzugLang: () => { const s = seite().such; return !fehltFuerSuche(s).length && istLang(letzterText('zug', { suche: angabenAus(s) })); },
    holeSuchzug: async (wie) => {
      if (!vollstaendig()) return;
      const { art, termin_id: t = null, such } = seite();
      const x = inSprache(() => ({ ...gibAbgleichAus(daten(), art, { termin_id: t, weg: 'zug', angaben: angabenAus(such) }), datei: dateinamePm(art), sprache: sprache() }));
      aendere('abgleich');
      await gibHinaus(x, wie);
    },

    // ---------- Schritt für Schritt ----------
    beginneSuche: () => {
      if (!vollstaendig()) return;
      const { art, termin_id: t = null, such } = seite();
      beginneSuche(daten(), art, angabenAus(such), pmNummer(daten()), { termin_id: t });
      aendere('abgleich');
      delete seite().such; delete seite().zuletztGelesen;
      zeige({ weg: null, neu: false, runde: 0, liste: false });
    },
    zurRunde: (i, kuerzer = false) => { delete seite().zuletztGelesen; zeige({ runde: i, liste: false, kuerzer }); },
    zurFundliste: () => { delete seite().zuletztGelesen; zeige({ liste: true }); },
    naechsteSuche: () => { const i = naechsteRunde(suche().suche); delete seite().zuletztGelesen; zeige(i < 0 ? { liste: true } : { runde: i, liste: false }); },
    ueberspringSuche: (i) => { const s = suche().suche; s.runden[i].uebersprungen = true; aendere('abgleich'); tun.naechsteSuche(); },
    rundenzeit: (i, f, x) => { const r = suche().suche.runden[i]; r[f] = x || null; aendere('abgleich'); },
    holeSuchprompt: async (i, wie) => {
      const a = suche();
      const x = inSprache(() => ({ text: suchprompt(daten(), a, i), datei: dateinameSuche(i), sprache: sprache() }));
      a.suche.runden[i].geholt_am = zeitstempel();
      seite().runde = i;
      aendere('abgleich');
      await gibHinaus(x, wie);
    },
    // Welche Runde gerade auf eine Antwort wartet, sonst null
    suchrunde: () => { const [s, a] = [seite(), suche()]; if (!a || a.ausgegeben_am && s.runde === undefined || s.liste) return null; const i = s.runde ?? naechsteRunde(a.suche); return i < 0 ? null : i; },
    liesSuche: (trotzdem = false) => {
      const [a, i] = [suche(), tun.suchrunde()];
      const x = pruefeFundliste(zustand.roh2.pm || '', a, i);
      if (x.fehler && !(['offen', 'suchnummer'].includes(x.fehler) && trotzdem)) { zustand.pmfehler = x.fehler; zeichneMitFokus('pmantwort'); const k = document.getElementById('pmfehler'); if (k) k.scrollIntoView({ block: 'nearest' }); return; }
      // Einmal „Trotzdem nehmen“ gilt auch für die nächsten Listen mit dieser Nummer.
      if (x.nummer) a.suche.fremd = x.nummer;
      nimmFundliste(daten(), a, i, x.gelesen);
      aendere('abgleich');
      const n = naechsteRunde(a.suche);
      zeige({ zuletztGelesen: i, ...(n < 0 ? { liste: true } : { runde: n, liste: false }) });
    },
    sucheNeu: () => { const a = suche(); const alt = a && a.suche; zeige({ weg: 'sucht', neu: true, liste: false, runde: undefined, such: neueAngaben(alt) }); },

    // Eine Suche, die sich nicht lesen lässt, geht nur auf diesen Klick aus dem Projekt und kommt mit „Rückgängig“ zurück.
    sucheVerwerfen: () => { const a = suche(); if (!a) return; const alt = a.suche; a.suche = null; aendere('abgleich'); zeige({ weg: 'sucht', neu: true, liste: false, runde: undefined, such: neueAngaben() }); hinweis(() => T('suche-verworfen'), () => { a.suche = alt; aendere('abgleich'); if (zustand.pmseite) zeige({ weg: null, neu: false }); else zeichne(); }); },

    // ---------- Die gemeinsame Liste ----------
    hakeFund: (nr, an) => { if (hakeFund(suche().suche, nr, an)) { aendere('abgleich'); delete seite().zuletztGelesen; zeichneMitFokus('fundan-' + nr); } },
    eigenerFund: (text) => { const s = suche().suche; s.eigene = [...(s.eigene || []), { name: text.replace(/\s+/g, ' ').trim() }]; aendere('abgleich'); zeichneMitFokus('eigenerfund'); },
    eigenerFundWeg: (i) => { const s = suche().suche; const [weg] = s.eigene.splice(i, 1); aendere('abgleich'); zeichneMitFokus('eigenerfund'); hinweis(() => T('zeile-entfernt'), () => { s.eigene.splice(i, 0, weg); aendere('abgleich'); zeichne(); }); },
    suchendeLang: () => istLang(letzterText('schritt', { suche: suche().suche })),
    holeSuchende: async (wie) => {
      const a = suche();
      if (!gemeinsameFunde(a.suche).some((f) => f.an) && !(a.suche.eigene || []).length) return hinweis(() => T('nichts-angehakt'));
      const { art, termin_id: t = null } = seite();
      const x = inSprache(() => ({ ...gibAbgleichAus(daten(), art, { termin_id: t, weg: 'schritt', abgleich: a }), datei: dateinamePm(art), sprache: sprache() }));
      a.ausgegeben_am = zeitstempel();
      aendere('abgleich');
      seite().runde = undefined;
      await gibHinaus(x, wie);
    },
  };
  // Nach einer Pause kann die Seite schon verlassen sein.
  for (const n of SUCHSCHRITTE) { const tu = aktionen[n]; aktionen[n] = (...x) => (dienst.p && zustand.pmseite && zustand.pmseite.wo === 'uebergabe' ? tu(...x) : undefined); }
  return aktionen;
}
