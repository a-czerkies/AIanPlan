// Sieht von selbst nach, ob es im Austausch etwas Neues gibt, und zeigt nur eine Zahl. Übernommen wird nichts, gefragt und gemeldet auch nichts.
import { T, inOberflaeche } from './logik/sprache.mjs';
import { el, frage } from './anzeige/bau.mjs';
import { neuplatz } from './anzeige/austausch.mjs';
import { liesAbgabedatei } from './logik/abgabe.mjs';
import { MAX_STAND, liesStanddatei } from './logik/teilstand.mjs';
import { artVon } from './logik/team.mjs';
import { darfTauschordner, TAUSCHGRENZEN } from './speichern/austauschordner.mjs';
import { seheStillNach } from './speichern/nachsehen.mjs';

const NACHSEH_TAKT = 180000;
const NOCHMAL_NACH = 5000;
const NACHSEH_ABSTAND = 2000;

export function nachsehaktionen({ zustand, dienst, tun, einmal, frischeListe, hinweis }) {
  let uhr = 0;
  let lauf = null;
  let zuletzt = 0;
  let offen = null;
  let angesagt = 0;
  let ansage = null;
  let haengt = new Set();
  const tauschtAus = (p) => !!p && ['haupt', 'teil'].includes(artVon(p.daten));
  const sichtbar = () => document.visibilityState === 'visible';
  // Solange die App speichert, holt oder abgibt, ist Ruhe.
  const beschaeftigt = () => !!(zustand.beschaeftigt || zustand.geholt || (dienst.p && dienst.p.laeuft));
  const plane = (ms) => { clearTimeout(uhr); uhr = setTimeout(sieh, ms); };
  const merker = (p) => { if (!zustand.nachsehen || zustand.nachsehen.id !== p.id) zustand.nachsehen = { id: p.id, lage: '', gesehen: new Map(), abgabe: null, teile: [] }; return zustand.nachsehen; };
  const meiner = () => (dienst.p && zustand.nachsehen && zustand.nachsehen.id === dienst.p.id ? zustand.nachsehen : null);
  const neuzahl = () => { const n = meiner(); return artVon(dienst.p.daten) === 'haupt' ? tun.neuVonTeilen(n ? n.teile : []) : tun.neuVomHaupt(n ? n.abgabe : null); };

  // Tauscht nur die Zahl und den Rand am Knopf aus. Eingaben, Schreibmarke und Rollstand bleiben, wie sie sind.
  function zeigeZahl(p) {
    const n = neuzahl();
    const alt = document.getElementById('neuplatz');
    if (alt) {
      const neu = inOberflaeche(() => neuplatz(tun));
      const holen = document.getElementById(artVon(p.daten) === 'haupt' ? 'teileholen' : 'hauptholen');
      if (alt.textContent !== neu.textContent) { const fokus = alt.contains(document.activeElement); alt.replaceWith(neu); if (fokus) (neu.querySelector('button') || holen).focus({ preventScroll: true }); }
      if (holen) holen.classList.toggle('tunrand', n > 0);
    }
    // Vorgelesen wird eine neue Zahl einmal. Das Schild selbst meldet sich nicht.
    if (n && n !== angesagt) { if (!ansage) { ansage = el('p', { klasse: 'nurfuervorlesen', role: 'status', id: 'neuansage' }); document.body.append(ansage); } ansage.textContent = inOberflaeche(() => T(artVon(p.daten) === 'haupt' ? 'austausch-mit-teilen' : 'austausch-mit-haupt') + ': ' + T('n-neu', n)); }
    angesagt = n;
  }

  // Ein Durchgang. vonHand: nach dem Klick auf „Ordner neu prüfen“. Liefert, wie er ausging.
  async function gehDurch(p, griff, vonHand) {
    const meins = {};
    lauf = meins;
    const n = merker(p);
    const haupt = artVon(p.daten) === 'haupt';
    const gestoppt = () => lauf !== meins || dienst.p !== p || zustand.nachsehen !== n || (!vonHand && (!sichtbar() || beschaeftigt()));
    // Dieselbe Prüfung wie beim Holen. Von Dateien, die nicht hierher gehören, bleibt nichts.
    const pruefe = (bytes) => {
      if (haupt) { const { teil } = liesStanddatei(bytes, p.id); return teil ? { zeit: Date.parse(teil.erstellt_am), teil: { teilprojekt_id: teil.teilprojekt_id, erstellt_am: teil.erstellt_am } } : null; }
      const { abgabe } = liesAbgabedatei(bytes, p.id, p.daten.PROJEKT[0].hauptprojekt_id);
      return abgabe ? { zeit: Date.parse(abgabe.erstellt_am), abgabe } : null;
    };
    try {
      for (let zweiter = false; ; zweiter = true) {
        const { art, da } = await seheStillNach(griff, haupt ? 'stand' : 'abgabe', MAX_STAND, n.gesehen, pruefe, { gestoppt, haengt });
        if (gestoppt()) return 'gestoppt';
        n.lage = art === 'aufgegeben' ? 'voll' : '';
        if (art !== 'fertig') { Object.assign(n, { teile: [], abgabe: null }); return art; }
        if (haupt) { n.teile = da.map(([, w]) => w.teil); return art; }
        // In jeder Abgabe steht alles. Es zählt die jüngste, von den übrigen reicht die Zeit.
        const beste = da.sort((a, b) => b[1].zeit - a[1].zeit)[0];
        if (beste && !beste[1].abgabe && !zweiter) { n.gesehen.delete(beste[0]); continue; }
        for (const [, w] of da) if (!beste || w !== beste[1]) w.abgabe = null;
        n.abgabe = beste ? beste[1].abgabe : null;
        return art;
      }
    } finally { if (lauf === meins) { lauf = null; zuletzt = Date.now(); } }
  }

  async function sieh() {
    clearTimeout(uhr);
    const { p } = dienst;
    if (!tauschtAus(p) || !sichtbar() || lauf) return;
    if (beschaeftigt()) { plane(NOCHMAL_NACH); return; }
    if (Date.now() - zuletzt < NACHSEH_ABSTAND) { plane(NACHSEH_ABSTAND); return; }
    const meins = {};
    lauf = meins;
    let griff = null;
    let darf = false;
    try { await frischeListe(); griff = await tun.tauschgriff(p); darf = !!griff && await darfTauschordner(griff, 'read'); } catch { griff = null; }
    if (lauf !== meins) return;
    lauf = null;
    if (dienst.p !== p) return;
    if (griff && !darf) Object.assign(merker(p), { lage: 'frage', teile: [], abgabe: null });
    else if (griff && !(meiner() && meiner().lage === 'voll')) {
      // Was hier schiefgeht, bleibt still. Der Klick auf „Holen“ erklärt es.
      const art = await gehDurch(p, griff, false).catch(() => 'weg');
      if (dienst.p !== p) return;
      if (art === 'gestoppt') { if (!lauf && sichtbar()) plane(NOCHMAL_NACH); return; }
    }
    if (zustand.ansicht === 'projekt' && !beschaeftigt()) zeigeZahl(p);
  }

  addEventListener('focus', () => sieh());
  document.addEventListener('visibilitychange', () => { if (sichtbar()) sieh(); });
  setInterval(() => sieh(), NACHSEH_TAKT);

  return {
    neuzahl,
    // Fehlt die Erlaubnis oder ist der Ordner zu voll, steht statt der Zahl ein Knopf.
    ordnerPruefbar: () => !!(meiner() && meiner().lage) && !!tun.ordnername(),
    nachsehenBald: () => { if (meiner()) zustand.nachsehen = null; plane(500); },
    // Nach jedem Zeichnen: Ist ein anderes Projekt offen als vorher, beginnt das Nachsehen.
    nachsehenBeimOeffnen: () => { if (offen === dienst.p) return; offen = dienst.p; angesagt = 0; if (tauschtAus(offen)) plane(300); },
    vergissNachsehen: () => { clearTimeout(uhr); lauf = null; offen = null; angesagt = 0; haengt = new Set(); zustand.nachsehen = null; if (ansage) ansage.textContent = ''; },
    ordnerPruefen: () => einmal(async () => {
      const { p } = dienst;
      const o = await tun.oeffneTauschordner(p, 'read', false);
      if (!o.griff || dienst.p !== p) return;
      const art = await gehDurch(p, o.griff, true);
      if (dienst.p !== p || art === 'gestoppt') return;
      zeigeZahl(p);
      if (art === 'aufgegeben') await frage({ titel: T('ordner-voll-titel', o.griff.name), text: T('ordner-voll-was', TAUSCHGRENZEN.dateien) });
      else if (art === 'weg') await tun.ordnerIstWeg(p, o.griff.name);
      else if (!neuzahl()) hinweis(() => T('im-ordner-nichts-neues'));
    }),
  };
}
