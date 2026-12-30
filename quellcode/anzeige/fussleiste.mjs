// Die schmale Leiste am unteren Rand: Sprache und Barrierefreiheit. Alles gilt nur in diesem Browser, nie in der Projektdatei.
import { T } from '../logik/sprache.mjs';
import { el, knopf, svg } from './bau.mjs';
import { APP_VERSION } from '../logik/projekt.mjs';
import { TEXT_RAND } from './texte.mjs';

const SCHRIFTEN = [100, 115, 130, 150];
const SCHALTER = ['kontrast', 'abstand', 'bewegung', 'rahmen'];
const LAGER_RAND = 'cockpit-barrierefrei';

const maennchen = () => svg('svg', { width: 24, height: 24, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' },
  svg('circle', { cx: 12, cy: 12, r: 10.5 }), svg('circle', { cx: 12, cy: 6.6, r: 1.1, fill: 'currentColor' }), svg('path', { d: 'M6.8 9.8l5.2 1 5.2-1M12 10.8v3.4M9.4 18.6l2.6-4.4 2.6 4.4' }));

// Beim ersten Start gilt, was im Betriebssystem eingestellt ist.
const vomSystem = () => ({ schrift: 100, kontrast: matchMedia('(prefers-contrast: more)').matches, abstand: false, bewegung: matchMedia('(prefers-reduced-motion: reduce)').matches, rahmen: false });

function liesEinstellungen(merke) {
  const start = vomSystem();
  try {
    const x = JSON.parse(merke(LAGER_RAND));
    if (!x) return start;
    return { schrift: SCHRIFTEN.includes(x.schrift) ? x.schrift : 100, ...Object.fromEntries(SCHALTER.map((k) => [k, typeof x[k] === 'boolean' ? x[k] : start[k]])) };
  } catch { return start; }
}

// Wie viel größer als gewöhnlich die Schrift ist, samt der Grundeinstellung des Browsers
export const schriftfaktor = () => (parseFloat(getComputedStyle(document.documentElement).fontSize) || 16) / 16;

// merke liest und schreibt im Browser. nachher: was nach einer Änderung neu ausgerichtet werden muss. sprache: { gilt(), setze(kennung) } oder null
export function fussleiste({ merke, vergiss, nachher, zeigeTasten, sprache }) {
  let werte = liesEinstellungen(merke);
  let menue = null;
  const knopfMensch = el('button', { type: 'button', id: 'barrierefrei', klasse: 'randknopf', 'aria-haspopup': 'dialog', 'aria-expanded': 'false', beiClick: () => (menue ? schliesse() : oeffne()) }, maennchen());
  // Kann der Browser kein Vollbild, fehlt der Knopf. Mit F11 gestartetes Vollbild meldet der Browser nicht.
  const knopfVoll = document.fullscreenEnabled ? el('button', { type: 'button', id: 'vollbild', klasse: 'randknopf randwort', beiClick: () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => { /* der Browser erlaubt es gerade nicht */ }) }) : null;
  const zeigeVoll = () => { if (!knopfVoll) return; const an = !!document.fullscreenElement; knopfVoll.textContent = an ? TEXT_RAND.vollbildAus : TEXT_RAND.vollbild; knopfVoll.dataset.an = an ? 'ja' : 'nein'; };
  document.addEventListener('fullscreenchange', () => { zeigeVoll(); nachher(); });
  const platzSprache = el('div', {});
  const platzVersion = el('div', { klasse: 'versionsplatz' });
  const leiste = el('footer', { klasse: 'fussleiste', id: 'fussleiste' }, platzVersion, knopfVoll, platzSprache, knopfMensch);

  function wende() {
    const d = document.documentElement;
    d.dataset.schrift = werte.schrift;
    for (const k of SCHALTER) if (werte[k]) d.dataset[k] = 'an'; else delete d.dataset[k];
  }
  function stelle(mehr) {
    werte = { ...werte, ...mehr };
    merke(LAGER_RAND, JSON.stringify(werte));
    wende();
    maleMenue();
    nachher();
  }
  function schliesse(zurueck = true) {
    if (!menue) return;
    const d = menue;
    menue = null;
    d.close();
    d.remove();
    knopfMensch.setAttribute('aria-expanded', 'false');
    if (zurueck) knopfMensch.focus({ preventScroll: true });
  }
  function maleMenue() {
    if (!menue) return;
    const war = menue.contains(document.activeElement) ? document.activeElement.id : '';
    const groesse = (n) => el('button', { type: 'button', id: 'schrift-' + n, 'aria-pressed': String(werte.schrift === n), 'aria-label': n + ' %', beiClick: () => stelle({ schrift: n }) }, n === 150 ? '150 %' : String(n));
    const wahl = (k, an) => el('button', { type: 'button', id: (an ? 'schalter-' : 'aus-') + k, 'aria-pressed': String(werte[k] === an), beiClick: () => stelle({ [k]: an }) }, an ? T('an') : T('aus-schalter'));
    const WAS = { kontrast: T('was-kontrast'), abstand: T('was-abstand'), bewegung: T('was-bewegung'), rahmen: T('was-rahmen') };
    const schalter = (k) => el('div', { klasse: 'schaltzeile', role: 'group', 'aria-labelledby': 'name-' + k, 'aria-describedby': 'was-' + k }, el('div', { klasse: 'schaltname' }, el('span', { id: 'name-' + k }, TEXT_RAND[k]), el('span', { klasse: 'schaltwas', id: 'was-' + k }, WAS[k])), el('div', { klasse: 'zweiwahl' }, wahl(k, false), wahl(k, true)));
    menue.replaceChildren(el('div', { klasse: 'randkopf' }, el('h2', { id: 'randtitel' }, TEXT_RAND.titel), knopf(T('schliessen') + ' ✕', () => schliesse(), '', { id: 'randzu', 'aria-label': T('schliessen') })),
      el('div', { klasse: 'schaltzeile', role: 'group', 'aria-labelledby': 'schriftname', 'aria-describedby': 'was-schrift' }, el('div', { klasse: 'schaltname' }, el('span', { id: 'schriftname' }, TEXT_RAND.schrift), el('span', { klasse: 'schaltwas', id: 'was-schrift' }, T('was-schrift'))), el('div', { klasse: 'zweiwahl' }, SCHRIFTEN.map(groesse))),
      ...SCHALTER.map(schalter),
      el('div', { klasse: 'reihe' }, knopf(TEXT_RAND.tasten, () => { schliesse(false); zeigeTasten(); }, '', { id: 'tastenansehen' }),
        knopf(TEXT_RAND.zurueck, () => { vergiss(LAGER_RAND); werte = vomSystem(); wende(); maleMenue(); nachher(); }, '', { id: 'randzurueck' })));
    if (war) { const f = document.getElementById(war); if (f) f.focus({ preventScroll: true }); }
  }
  function oeffne() {
    menue = el('dialog', { klasse: 'randmenue', id: 'randmenue', 'aria-labelledby': 'randtitel',
      beiCancel: (e) => { e.preventDefault(); schliesse(); },
      // Ein Klick neben das Fenster schließt es.
      beiPointerdown: (e) => { const r = menue.getBoundingClientRect(); if (e.target === menue && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) { e.preventDefault(); schliesse(); } } });
    document.body.append(menue);
    menue.showModal();
    knopfMensch.setAttribute('aria-expanded', 'true');
    maleMenue();
    document.getElementById('schrift-' + werte.schrift).focus({ preventScroll: true });
  }

  function male() {
    leiste.setAttribute('aria-label', TEXT_RAND.leiste);
    knopfMensch.setAttribute('aria-label', TEXT_RAND.titel);
    knopfMensch.title = TEXT_RAND.titel;
    zeigeVoll();
    platzVersion.replaceChildren(el('span', { id: 'versionunten' }, T('version-nr', APP_VERSION)), el('span', { klasse: 'namensplatz' }, el('span', { id: 'versionname' }, T('version-von'))));
    platzSprache.replaceChildren(...(sprache ? [el('div', { klasse: 'sprachwahl', role: 'group', 'aria-label': TEXT_RAND.sprache }, [['de', T('deutsch')], ['en', T('english')]].map(([k, n]) => el('button', { type: 'button', id: 'sprache-' + k, lang: k, title: n, 'aria-label': n, 'aria-pressed': String(sprache.gilt() === k), beiClick: () => { sprache.setze(k); const f = document.getElementById('sprache-' + k); if (f) f.focus({ preventScroll: true }); } }, k.toUpperCase())))] : []));
    maleMenue();
  }
  wende();
  male();
  return { leiste, male };
}
