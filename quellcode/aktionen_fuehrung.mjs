// Aktionen der Führung. Sie steht am Rand, wo sonst Hilfe und Ablauf stehen, bei wenig Platz als Streifen über der Seite. Sie ändert nie das Projekt.
import { T } from './logik/sprache.mjs';
import { el } from './anzeige/bau.mjs';
import { ordne, passtDaneben } from './anzeige/geruest.mjs';
import { zielangabe } from './anzeige/ziel.mjs';
import { ansichtFuehrung, fuehrungsbildschirm, fuehrungslage } from './anzeige/fuehrung.mjs';
import { naechsterSchritt } from './logik/weg.mjs';
import { wartendeAntwort } from './anzeige/weg.mjs';

const LAGER_EINGEFUEGT = 'cockpit-eingefuegt';

// feld: der Platz am Rand. frei(): Steht dort gerade weder Hilfe noch Ablauf? stoerung(): was mit dem Speichern nicht stimmt. einOranger(keiner, ziel): höchstens ein Knopf der Seite ist orange, oder nur die, die zu diesem Ziel führen.
export function fuehrungaktionen({ dienst, zustand, tun, merke, feld, inhalt, frei, erlaubt, stoerung, einOranger }) {
  let gezeichnet = '';
  let wo = '';
  let punkt = null;
  let lage = null;
  let gesagt = '';
  let auf = false;
  let uhr = 0;
  // Welche Übergabe der Nutzer schon in die KI eingefügt hat, je Projekt
  let eingefuegt = {};
  try { const x = JSON.parse(merke(LAGER_EINGEFUEGT) || '{}'); if (x && typeof x === 'object' && !Array.isArray(x)) eingefuegt = x; } catch { /* dann fragt sie noch einmal */ }
  const stimme = el('div', { klasse: 'nurfuervorlesen', id: 'fuehrungsage', 'aria-live': 'polite' });
  document.body.append(stimme);

  const soll = () => (!tun.fuehrt() || zustand.ansicht !== 'projekt' || !dienst.p || !erlaubt() || !frei() ? '' : passtDaneben() ? 'rand' : 'streifen');
  // Wer einen Punkt gerade ausfüllt, soll ihn zu Ende schreiben können. Die Karte wechselt erst, wenn er die Seite verlässt.
  function merkePunkt() {
    const da = zustand.reiter === 'Vorgaben' && zustand.teil === 'punkt' && !zustand.ablage && zustand.punkt;
    if (!da || punkt !== zustand.punkt) punkt = null;
    if (da && naechsterSchritt(dienst.p.daten, wartendeAntwort(zustand, dienst.p.daten)).ziel === 'punkt') punkt = zustand.punkt;
  }
  function stelle(neu) {
    if (neu === wo) return false;
    wo = neu;
    gezeichnet = '';
    if (neu) document.documentElement.dataset.fuehrung = neu; else delete document.documentElement.dataset.fuehrung;
    if (neu === 'rand') { feld.dataset.fuehrung = ''; feld.removeAttribute('data-breit'); feld.setAttribute('aria-label', T('fuehrung-titel')); feld.hidden = false; feld.scrollTop = 0; }
    else if ('fuehrung' in feld.dataset) { delete feld.dataset.fuehrung; if (frei()) { feld.hidden = true; feld.replaceChildren(); } }
    if (neu !== 'streifen') { const s = inhalt.querySelector('#fuehrung'); if (s) s.remove(); }
    return true;
  }

  // Zeichnet nur, wenn sich etwas geändert hat. Liefert, ob sie zu sehen ist.
  function zeichne() {
    const anders = stelle(soll());
    if (!wo) { lage = null; punkt = null; if (gesagt) { gesagt = ''; stimme.textContent = ''; } if (anders) { einOranger(); ordne(); } return false; }
    merkePunkt();
    einOranger();
    const p = dienst.p;
    lage = fuehrungslage(p.daten, zustand, inhalt, { punkt, geholt: (k) => !!k && eingefuegt[p.id] === k, gespeichert: stoerung(), ungespeichert: stoerung(true) });
    const b = fuehrungsbildschirm(lage, zustand);
    // Beim Schreiben bleibt „Weiter“ auf der Seite der nächste Handgriff, auch wenn der letzte Punkt gerade voll wird.
    // Ist nichts zu tun oder erst zu speichern, lockt auf der Seite auch kein oranger Knopf woanders hin.
    // Führt ein Knopf der Seite genau dorthin, wohin auch die Führung führt, ist er ebenso orange.
    if (lage.art === 'weiter' || lage.n.ruhig || lage.sichern) einOranger('keiner', b.knopf && b.knopf.art === 'weiter' && b.knopf.orange ? zielangabe(lage.n.ziel, lage.n.id) : ''); else if (punkt && !lage.stoert) einOranger('punkt');
    const jetzt = JSON.stringify([p.id, wo, b]);
    const raum = wo === 'rand' ? feld : inhalt.querySelector('.vorspann');
    if (jetzt === gezeichnet && raum && raum.querySelector('#fuehrung')) { if (anders) ordne(); return true; }
    const war = raum && raum.contains(document.activeElement) && document.activeElement.closest('#fuehrung') ? document.activeElement.id : null;
    const neu = ansichtFuehrung(b, lage, tun, { streifen: wo === 'streifen', auf });
    if (wo === 'rand') { feld.replaceChildren(neu); if (jetzt !== gezeichnet) feld.scrollTop = 0; }
    else if (raum) { const alt = raum.querySelector('#fuehrung'); if (alt) alt.replaceWith(neu); else { const w = raum.querySelector(':scope > .weg'); if (w) w.after(neu); else raum.prepend(neu); } }
    if (war !== null) (document.getElementById(war) || document.getElementById('fuehrungstitel')).focus({ preventScroll: true });
    gezeichnet = jetzt;
    // Vorgelesen wird nur der große Satz, und nur, wenn er sich ändert.
    if (gesagt !== b.titel) { const erstes = !gesagt; gesagt = b.titel; if (!erstes) stimme.textContent = b.titel; }
    if (anders || wo === 'streifen') ordne();
    return true;
  }
  const bald = () => { if (!tun.fuehrt() || uhr) return; uhr = requestAnimationFrame(() => { uhr = 0; zeichne(); }); };
  // Meldungen und Felder kommen auch dazu, ohne dass die ganze Seite neu entsteht.
  const beobachter = new MutationObserver(bald);
  beobachter.observe(inhalt, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'open'] });
  // Auch die gelbe Leiste: Ist gespeichert, geht es sofort weiter.
  beobachter.observe(document.querySelector('.warnplatz'), { childList: true });
  inhalt.addEventListener('input', bald);

  function zeig(x) {
    for (let d = x.closest('details'); d; d = d.parentElement.closest('details')) if (!x.closest('summary')) d.open = true;
    x.scrollIntoView({ block: x.offsetHeight > innerHeight * 0.6 ? 'start' : 'center' });
    if (x.matches('button, input, textarea, select, [tabindex]')) x.focus({ preventScroll: true });
    for (const alt of document.querySelectorAll('[data-gezeigt]')) delete alt.dataset.gezeigt;
    x.dataset.gezeigt = '';
    setTimeout(() => delete x.dataset.gezeigt, 2500);
  }

  Object.assign(tun, {
    fuehrungstat: () => {
      zeichne();
      if (!lage) return undefined;
      const { art, stelle: x, n, kennung } = lage;
      if (art === 'weiter') return tun.geheZiel(n.ziel, n.id);
      if (art === 'eingefuegt') {
        const { [dienst.p.id]: weg, ...rest } = eingefuegt;
        eingefuegt = Object.fromEntries([...Object.entries(rest).slice(-49), [dienst.p.id, kennung]]);
        merke(LAGER_EINGEFUEGT, JSON.stringify(eingefuegt));
        zeichne();
        if (lage && lage.stelle) zeig(lage.stelle);
        return undefined;
      }
      if (x && x.isConnected) zeig(x);
      return undefined;
    },
    fuehrungKlappt: (an) => { if (auf === an) return; auf = an; ordne(); },
  });
  return { zeichne, bald, da: () => wo };
}
