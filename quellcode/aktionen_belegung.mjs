// Verbindet die Warnung „jemand anderes hat das Projekt offen“ mit der App. Ohne diese Datei läuft alles andere wie vorher.
import { T } from './logik/sprache.mjs';
import { neueKennung, zeitstempel } from './logik/projekt.mjs';
import { saubererName } from './logik/belegung.mjs';
import { Belegung } from './speichern/belegung.mjs';
import { fragBelegt, fragName, fragTeilen, wer } from './anzeige/belegung.mjs';

const TAKT_MS = 60 * 1000;
// So lange darf jemand fehlen, bevor die Rückkehr wieder gemeldet wird. Schreiben zwei gleichzeitig, fehlt ein Eintrag kurz.
const WEG_MS = 3 * TAKT_MS;
// Zweites Eintragen kurz nach dem ersten
const NACHTRAG_MS = 5000;
const SPERRNAME = 'cockpit-fenster-';

// Jedes Fenster hält eine Sperre im Browser. Ist sie weg, ist das Fenster zu, auch nach einem Absturz.
function fensterkennung(merke) {
  let browser = merke('cockpit-browserkennung');
  if (!/^[0-9a-f]{8}$/.test(browser || '')) { browser = neueKennung().slice(0, 8); merke('cockpit-browserkennung', browser); }
  const fenster = browser + '-' + neueKennung().slice(0, 8);
  let haelt = false;
  try { navigator.locks.request(SPERRNAME + fenster, () => { haelt = true; return new Promise(() => {}); }).catch(() => {}); } catch { /* Dann entscheidet nur die Zeit. */ }
  const lebt = async (k) => {
    if (!haelt) return null;
    try { return (await navigator.locks.query()).held.some((x) => x.name === SPERRNAME + k); } catch { return null; }
  };
  return { fenster, lebt };
}

export function belegungsaktionen({ dienst, zustand, tun, merke, erlaubt, aendere, zeichne, hinweis, einmal }) {
  let name = merke('cockpit-mein-name');
  const belegung = new Belegung({ ...fensterkennung(merke), name: () => name || '' });
  // Projekte, die hier nur angesehen werden. Das gilt auch nach dem Schließen, sonst schriebe die Startseite sie doch in die Datei.
  const angesehen = new Set((() => { try { const x = JSON.parse(merke('cockpit-nur-ansehen')); return Array.isArray(x) ? x : []; } catch { return []; } })());
  const merkeAngesehen = (id, an) => { if (an === angesehen.has(id)) return; if (an) angesehen.add(id); else angesehen.delete(id); merke('cockpit-nur-ansehen', JSON.stringify([...angesehen])); };
  // Wer dazugekommen ist und noch gemeldet werden muss
  let zuMelden = null;
  // Projekt, bei dem gerade gefragt wird. Bis zur Antwort schreibt niemand in seine Datei.
  let wartet = null;
  // Wen wir bei diesem Projekt schon gesehen haben: { id, bekannt: Map Fenster → Eintrag }
  let gesehen = { id: null, bekannt: new Map() };

  const geteilt = (p) => !!p && !!p.daten.PROJEKT[0].geteilt && !!p.ziel && p.ziel.art === 'ordner';
  const nurAnsehen = (p) => !!p && (angesehen.has(p.id) || wartet === p.id) && geteilt(p);
  // „Nur ansehen“ und eine Datei im älteren Format werden nicht beschrieben, also auch nicht belegt.
  const soll = (p) => geteilt(p) && !nurAnsehen(p) && !dienst.altesFormat(p) && !p.fremd && zustand.ansicht === 'projekt';

  function merkeGesehen(p, andere) {
    if (gesehen.id !== p.id) gesehen = { id: p.id, bekannt: new Map() };
    const jetzt = Date.now();
    const neue = andere.filter((e) => !(jetzt - (gesehen.bekannt.get(e.fenster) || { zuletztDa: 0 }).zuletztDa < WEG_MS));
    andere.forEach((e) => gesehen.bekannt.set(e.fenster, { ...e, zuletztDa: e.frisch ? jetzt : 0 }));
    return neue;
  }

  const darfSchreiben = async (p) => { try { return await erlaubt(p.ziel, false); } catch { return false; } };

  // Trägt ein oder erneuert. Kam jemand dazu, sagt das ein Hinweis.
  async function erneuere() {
    const { p } = dienst;
    if (!soll(p) || !await darfSchreiben(p) || dienst.p !== p || !soll(p)) return;
    const neue = merkeGesehen(p, await belegung.belege(p.ziel));
    if (dienst.p !== p) { belegung.gibFrei(); return; }
    if (neue.length) { zuMelden = { id: p.id, e: neue[0] }; meldeDazu(); }
  }

  // Wartet, bis kein Dialog mehr offen ist. Die Meldung bleibt stehen, auch wenn gerade jemand tippt.
  function meldeDazu() {
    if (!zuMelden) return;
    const { id, e } = zuMelden;
    if (!dienst.p || dienst.p.id !== id) { zuMelden = null; return; }
    if (document.querySelector('dialog[open]')) { setTimeout(meldeDazu, 1000); return; }
    zuMelden = null;
    hinweis(() => (e.hier ? T('auch-anderes-fenster') : T('auch-offen', wer(e))), null, false, true);
  }

  // Kommt der Eintrag im selben Augenblick wie ein anderer, geht einer davon verloren. Kurz danach steht er wieder da.
  async function trageEin() { await erneuere(); setTimeout(erneuere, NACHTRAG_MS); }

  // Steht unser Eintrag schon neben dieser Datei?
  async function stehtHier(ziel) {
    const da = belegung.steht && belegung.steht.ziel;
    if (!da || da.name !== ziel.name) return false;
    try { return da.ordner === ziel.ordner || await da.ordner.isSameEntry(ziel.ordner); } catch { return false; }
  }

  // Läuft nach jeder Änderung am Speicherstand. Ist das Projekt zu oder liegt es woanders, verschwindet unser Eintrag.
  function gleicheAb() {
    const { p } = dienst;
    const da = belegung.steht && belegung.steht.ziel;
    if (!da) return;
    if (!soll(p) || p.ziel.name !== da.name) { belegung.gibFrei(); return; }
    if (p.ziel.ordner === da.ordner) return;
    const { ziel } = p;
    da.ordner.isSameEntry(ziel.ordner).then((gleich) => {
      if (!belegung.steht || belegung.steht.ziel !== da) return;
      if (gleich) belegung.steht.ziel = ziel; else belegung.gibFrei();
    }, () => {});
  }

  function loeseWarten(p) {
    wartet = null;
    if (dienst.p === p && !nurAnsehen(p) && p.grund === 'ansehen') { p.grund = ''; dienst.stelleUhr(); }
    dienst.melde();
  }

  // Fragt, wenn jemand anderes das Projekt offen hat. Liefert true, wenn bearbeitet werden darf.
  async function frageWennBelegt(p) {
    const andere = await belegung.andere(p.ziel);
    if (dienst.p !== p) return false;
    merkeGesehen(p, andere);
    const nur = !!andere.length && !await fragBelegt(andere);
    merkeAngesehen(p.id, nur);
    if (dienst.p !== p) return false;
    loeseWarten(p);
    return !nur;
  }

  async function fragNachName() {
    if (merke('cockpit-mein-name') !== null || name !== null) return;
    name = saubererName(await fragName('', T('ohne-namen')) || '');
    merke('cockpit-mein-name', name);
  }

  setInterval(erneuere, TAKT_MS);
  addEventListener('focus', erneuere);
  addEventListener('pagehide', () => { belegung.gibFrei(); });

  Object.assign(tun, {
    teilen: () => einmal(async () => {
      const { p } = dienst;
      const projekt = p.daten.PROJEKT[0];
      const x = await fragTeilen(!!projekt.geteilt, name || '');
      if (!x || dienst.p !== p) return;
      const { an } = x;
      if (an) { name = saubererName(x.name); merke('cockpit-mein-name', name); }
      if (an === !!projekt.geteilt) { zeichne(); await erneuere(); return; }
      // Ausschalten hebt „Nur ansehen“ nicht still auf.
      if (!an && nurAnsehen(p) && !await frageWennBelegt(p)) return;
      if (dienst.p !== p) return;
      if (an) wartet = p.id;
      projekt.geteilt = an;
      projekt.geaendert_am = zeitstempel();
      if (!an) merkeAngesehen(p.id, false);
      aendere('geteilt');
      zeichne();
      hinweis(() => (an ? T('geteilt-an') : T('geteilt-aus')));
      if (!an) return;
      try { if (geteilt(p) && await darfSchreiben(p) && await frageWennBelegt(p)) await trageEin(); } finally { loeseWarten(p); }
    }),
  });

  return {
    gleicheAb,
    nurAnsehen,
    frageWennBelegt,
    erneuere,
    name: () => name || '',
    // Beim Öffnen, vor dem ersten Schreiben. Nach dem Klick darf der Browser nach der Freigabe fragen, ohne sie gäbe es keine Warnung.
    // nurNeu: Der Stand kam gerade aus der Datei. Gefragt wird nur, wenn vorher noch nicht gefragt wurde.
    async beimOeffnen(nurNeu = false) {
      const { p } = dienst;
      if (!geteilt(p) || dienst.altesFormat(p)) return;
      if (nurNeu && (angesehen.has(p.id) || await stehtHier(p.ziel))) return;
      wartet = p.id;
      try {
        if (!await erlaubt(p.ziel, true)) return;
        await fragNachName();
        if (dienst.p === p && await frageWennBelegt(p)) await trageEin();
      } catch { /* Ohne Freigabe gibt es keine Warnung, geöffnet und gespeichert wird trotzdem. */ } finally { loeseWarten(p); }
    },
    // Namen anderer gehören zum Projekt und gehen mit ihm.
    vergiss: () => { zuMelden = null; gesehen = { id: null, bekannt: new Map() }; },
    // Für den Vergleich, wenn jemand anderes gespeichert hat
    bekannte: (p) => (gesehen.id === p.id ? [...new Set([...gesehen.bekannt.values()].filter((e) => !e.hier && e.name).map((e) => e.name))] : []),
  };
}
