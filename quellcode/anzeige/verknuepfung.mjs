// Verknüpfungen: Kärtchen, die sich darunter aufklappen, und das Fenster, in dem man sich einen Eintrag zum Verknüpfen aussucht.
import { N, ST, T, jeSprache, zeigeText } from '../logik/sprache.mjs';
import { reiterName } from '../logik/team.mjs';
import { el, knopf, uhrzeit } from './bau.mjs';
import { eintraegeVon, eintragMit, reiterZu, statusName, zusatzMit } from '../logik/eintraege.mjs';
import { KLASSEN, kurzerTag } from '../logik/ideen.mjs';
import { ERGEBNISWORT, ergebnisVon, etappenVon, mangelVon, sollVon } from '../logik/plan.mjs';
import { bautKi, textVon } from '../logik/projekt.mjs';
import { ersetztVon, versuchZu, versuchsnummer } from '../logik/versuche.mjs';
import { brauchtEtappe, freieTests, istErgebnis, verknuepftMit } from '../logik/verknuepfung.mjs';

const ARTNAME = jeSprache(() => ({ aenderung: T('aenderung'), aufgabe: T('aufgabe'), idee: T('idee-wort'), test: T('test') }));
const LIEGT = jeSprache(() => ({ archiv: T('im-archiv-2'), papierkorb: T('im-papierkorb-3') }));
const TESTART = { bestanden: 'gut', 'mit Mangel': 'mangel', nicht: 'fehl' };
const kurzerZeitpunkt = (zeit) => { const x = uhrzeit(zeit); return kurzerTag(zeit) + ', ' + x.slice(x.lastIndexOf(',') + 1).trim(); };
// Der Mangel und wer ihn angenommen hat, überall gleich
export function mangelfeld(d, testId) {
  const m = mangelVon(d, testId);
  return !m ? null : el('div', { klasse: 'mangelfeld', id: 'mangel-' + testId }, el('p', { klasse: 'fliess' }, el('b', {}, T('mangel-vorne')), ' ', m.text || T('ohne-beschreibung')), el('p', { klasse: 'neben' }, T('von-dir-angenommen', kurzerZeitpunkt(m.zeit)), !bautKi(d) ? null : ' ' + T('ki-laesst-es-so')));
}
const testwort = (d, id) => { const erg = ergebnisVon(d, id); return ({ gut: '✓ ', fehl: '✕ ', mangel: '! ' }[TESTART[erg]] || '') + (ERGEBNISWORT[erg] || T('noch-nicht-getestet')); };

// Beim Schreiben stimmen auch die Titel in den Zeilen und Kärtchen.
export function frischeNamen(daten, inhalt) {
  for (const x of inhalt.querySelectorAll('[data-name-von]')) { const e = eintragMit(daten, x.dataset.nameVon); if (e && x.textContent !== N(e)) x.textContent = N(e); }
}

// Ein Test ohne Etappe braucht nach dem Lösen einen anderen Platz. Gibt es keine Etappe, sagt der Knopf das.
const loesesperre = (d, testId) => (brauchtEtappe(d, testId) && !etappenVon(d).length ? { grund: T('sperr-loesen'), ausweg: null } : null);

const kurzfeld = (name, wert, klasse = '') => el('div', { klasse: 'hellfeld' + klasse }, el('b', {}, name), el('div', { klasse: 'fliess' }, wert));
// Was im aufgeklappten Kärtchen steht. Ändern lässt es sich in seinem eigenen Reiter.
function kurzinhalt(d, e) {
  const z = zusatzMit(d, e.eintrag_id);
  const leer = T('noch-nicht-beschrieben-kurz');
  if (e.art === 'test') { const ist = istErgebnis(d, e.eintrag_id); return [kurzfeld(T('testablauf-das-machst-du'), z.vorgehen || leer), kurzfeld(T('soll-das-muss-passieren'), sollVon(d, e.eintrag_id) || leer), ist ? kurzfeld(T('ist-das-ist-passiert'), ist.notiz || leer, ' rotrand') : null, mangelfeld(d, e.eintrag_id)]; }
  const mehr = e.art === 'aufgabe' ? [[T('woher-kommt-sie'), zeigeText(z.quelle)], [T('notiz'), textVon(d, e.eintrag_id)]]
    : e.art === 'aenderung' ? [[T('was-ist-es'), KLASSEN[z.klasse]], [T('ist-wie-jetzt'), z.ist], [T('soll-wie-sein'), z.soll]] : [[T('beschreibung'), textVon(d, e.eintrag_id)]];
  return [e.status_id ? kurzfeld(T('status'), ST(statusName(d, e))) : null, ...mehr.filter(([, wert]) => String(wert || '').trim()).map(([name, wert]) => kurzfeld(name, wert))];
}

function kaertchen(d, e, zustand, tun) {
  const auf = zustand.kaertchen === e.eintrag_id;
  const stand = [e.art === 'test' ? testwort(d, e.eintrag_id) : e.status_id ? ST(statusName(d, e)) : '', LIEGT[e.ablage]].filter(Boolean).join(', ');
  const farbe = e.art === 'test' ? TESTART[ergebnisVon(d, e.eintrag_id)] || '' : '';
  return el('button', { type: 'button', klasse: 'kaertchen' + (auf ? ' gewaehlt' : ''), id: 'kaertchen-' + e.eintrag_id, 'aria-expanded': String(auf), beiClick: () => tun.kaertchenUm(auf ? null : e.eintrag_id) }, el('b', {}, ARTNAME[e.art] + ': ', el('span', { 'data-name-von': e.eintrag_id }, N(e))), stand ? el('span', { klasse: 'klein ' + farbe }, stand) : null);
}

// An einer Änderung oder Aufgabe: aus welchem Versuch sie entstanden ist, und ob es danach mit einer anderen weiterging.
export function ausDemTest(d, e, tun) {
  const x = versuchZu(d, e.eintrag_id);
  if (!x) return null;
  const weiter = ersetztVon(d, e.eintrag_id);
  return el('div', { klasse: 'hellfeld ausdemtest' }, el('div', { klasse: 'reihe eng' }, el('span', { klasse: 'luecke' }, T('aus-dem-test-versuch', N(eintragMit(d, x.test_id)), versuchsnummer(d, x))), knopf(T('ansehen'), () => tun.zeigeEintrag(x.test_id), '', { id: 'zumtest-' + e.eintrag_id, 'aria-label': T('ansehen') + ': ' + N(eintragMit(d, x.test_id)) })),
    weiter ? el('p', {}, T('test-danach-wieder-nicht', N(weiter))) : null);
}

// Kärtchen nebeneinander. Ein Klick klappt den Eintrag darunter auf.
export function kaertchenreihe(d, liste, zustand, tun, hinweis = '', knoepfe = null) {
  const auf = liste.find((e) => e.eintrag_id === zustand.kaertchen);
  const weg = auf && auf.ablage === 'papierkorb';
  const name = auf && ARTNAME[auf.art] + ': ' + N(auf);
  return !liste.length ? [knoepfe] : [el('div', { klasse: 'kaertchenreihe' }, liste.map((e) => kaertchen(d, e, zustand, tun))), hinweis ? el('p', { klasse: 'neben' }, hinweis) : null, knoepfe,
    auf ? el('section', { klasse: 'karte kaertchenauf', id: 'kaertchenauf', 'aria-label': name, beiKeydown: (x) => { if (x.key === 'Escape' && !x.defaultPrevented) { x.preventDefault(); tun.kaertchenUm(null); } } },
      el('div', { klasse: 'reihe kaertchenkopf' }, el('h3', { klasse: 'luecke', id: 'kaertchentitel', tabindex: '-1' }, name), knopf(T('schliessen-kreuz'), () => tun.kaertchenUm(null), '', { id: 'kaertchenzu', 'aria-label': T('schliessen') + ': ' + name })), kurzinhalt(d, auf),
      el('div', { klasse: 'reihe eng' }, weg ? knopf(T('zurueckholen'), () => tun.partnerHolen(auf.eintrag_id), '', { id: 'hole-' + auf.eintrag_id, 'aria-label': T('zurueckholen-2', N(auf)) }) : knopf(T('in-reiter-oeffnen', reiterName(d, reiterZu(auf.art))), () => tun.zeigeEintrag(auf.eintrag_id), '', { id: 'kaertchenhin' }), el('div', { klasse: 'luecke' }),
        auf.art === 'test' ? knopf(T('verknuepfung-loesen'), () => tun.loeseTest(auf.eintrag_id), '', { id: 'loese-' + auf.eintrag_id, sperre: loesesperre(d, auf.eintrag_id) }) : null)) : null];
}

// Die eine Verknüpfung eines Tests. Lösen lässt sie sich auch von hier.
export function testverknuepfung(d, t, zustand, tun, hinweis = '') {
  const e = verknuepftMit(d, t.eintrag_id);
  if (!e) return null;
  const teile = kaertchenreihe(d, [e], zustand, tun, hinweis);
  return el('div', { klasse: 'feld' }, el('b', {}, T('verknuepft-mit')), teile, el('div', {}, knopf(T('verknuepfung-loesen'), () => tun.loeseTest(t.eintrag_id), '', { id: 'loese-' + t.eintrag_id, sperre: loesesperre(d, t.eintrag_id), 'aria-label': T('verknuepfung-loesen') + ': ' + N(e) })));
}

// ---------- Auswählen, womit verknüpft wird ----------

// Fenster mit Suche. An Änderung und Aufgabe: Tests ohne Verknüpfung. Am Test: Änderungen oder Aufgaben.
// Liefert { id } oder { neu: Art, name } oder null.
export function waehleVerknuepfung(d, e) {
  return new Promise((gut) => {
    let [ergebnis, wahl, art, wort] = [null, null, 'aenderung', ''];
    const amTest = e.art === 'test';
    const schluss = (x) => { ergebnis = x; f.close(); };
    const liste = el('div', { klasse: 'stapel verknuepfliste', id: 'verknuepfliste' });
    const los = el('div', { klasse: 'reihe' });
    const suche = el('input', { type: 'search', id: 'verknuepfsuche', placeholder: T('suchen-kurz'), autocomplete: 'off', beiInput: () => { wort = suche.value; male(); } });
    const arten = amTest ? [['aenderung', T('aenderungen-wort')], ['aufgabe', T('aufgaben-wort')]].map(([a, name]) => el('button', { type: 'button', id: 'verknuepfart-' + a, beiClick: () => { art = a; wahl = null; male(); } }, name)) : [];
    const waehle = (id) => { wahl = id; male(); const k = document.getElementById('verknuepfen-los'); if (k) k.focus(); };
    function male() {
      const w = wort.trim().toLocaleLowerCase('de');
      const alle = amTest ? eintraegeVon(d, art) : freieTests(d);
      const da = alle.filter((x) => !w || N(x).toLocaleLowerCase('de').includes(w));
      // Was die Suche ausblendet, ist nicht mehr gewählt. Sonst würde mit etwas Unsichtbarem verknüpft.
      if (!da.some((x) => x.eintrag_id === wahl)) wahl = null;
      arten.forEach((k) => k.setAttribute('aria-pressed', String(k.id === 'verknuepfart-' + art)));
      liste.replaceChildren(...da.map((x) => {
        const an = x.eintrag_id === wahl;
        const farbe = { gut: ' gutschild', fehl: ' fehlerschild', mangel: ' mangelschild' }[x.art === 'test' && TESTART[ergebnisVon(d, x.eintrag_id)]] || '';
        return el('div', { klasse: 'eintragszeile' + (an ? ' gewaehlt' : '') }, el('b', { klasse: 'luecke' }, N(x)), el('span', { klasse: 'schild' + farbe }, x.art === 'test' ? testwort(d, x.eintrag_id) : ST(statusName(d, x))),
          an ? el('b', { role: 'status' }, '✓ ' + T('ausgewaehlt')) : knopf(T('auswaehlen'), () => waehle(x.eintrag_id), '', { id: 'waehle-' + x.eintrag_id, 'aria-label': T('auswaehlen') + ': ' + N(x) }));
      }), ...(da.length ? [] : [el('p', { klasse: 'neben' }, alle.length ? T('nichts-gefunden') : amTest ? T(art === 'aufgabe' ? 'noch-keine-aufgaben' : 'noch-keine-aenderungen') : T('kein-freier-test'))]));
      los.replaceChildren(knopf(T('verknuepfen'), () => schluss({ id: wahl }), 'blau', { id: 'verknuepfen-los', sperre: !wahl && T('sperr-waehl-zuerst') }), knopf(T('schliessen'), () => f.close(), '', { id: 'verknuepfzu' }),
        ...(amTest ? [knopf('+ ' + T(art === 'aufgabe' ? 'neue-aufgabe' : 'neue-aenderung'), () => schluss({ neu: art, name: wort }), '', { id: 'verknuepfneu' })] : []));
    }
    const f = el('dialog', { id: 'verknuepfwahl', 'aria-labelledby': 'verknuepftitel' }, el('h2', { id: 'verknuepftitel' }, amTest ? T('womit-verknuepfen') : T('welcher-test')),
      amTest ? el('div', { klasse: 'umschalter', role: 'group', 'aria-label': T('womit-verknuepfen') }, arten) : null, el('label', { klasse: 'feld' }, el('b', {}, T('suchen')), suche), liste, los);
    male();
    f.addEventListener('close', () => { f.remove(); gut(ergebnis); });
    document.body.append(f);
    f.showModal();
    suche.focus();
  });
}
export const verknuepfKnopf = (e, tun, text = T('verknuepfen')) => knopf(text, () => tun.verknuepfen(e.eintrag_id), '', { id: 'verknuepfe-' + e.eintrag_id, 'aria-label': text + ': ' + N(e) });
