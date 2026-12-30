// Alles rund ums Passwort, was zu sehen ist: Felder, Dialog und der Kasten bei „Neues Projekt“.
import { T } from '../logik/sprache.mjs';
import { el, knopf } from './bau.mjs';
import { kannVerschluesseln } from '../logik/schluessel.mjs';

export const passwortwarnung = () => el('p', { klasse: 'warnkasten' }, el('b', { klasse: 'rotschrift' }, T('vergessen-heisst-verloren')), T('ohne-das-passwort-kommt'));

// Kein Name und „autocomplete: off“, damit der Browser möglichst nicht anbietet, das Passwort zu speichern.
export const passwortfeld = (text, mehr = {}) => el('input', { type: 'password', autocomplete: 'off', spellcheck: 'false', maxlength: 200, 'aria-label': text, ...mehr });

const beschriftet = (text, feld) => el('label', { klasse: 'feld' }, el('b', {}, text), feld);

// felder: Liste aus [Kennung, Beschriftung]. pruefe({ Kennung: Eingabe }) liefert { fehler } oder { wert }.
// vergessen: Der Satz unter den Knöpfen führt dann auch dazu, das Projekt aus dem Browser zu nehmen.
// mehr: weitere Knöpfe wie bei „frage“. Ergebnis: der Wert aus pruefe oder null, wenn der Nutzer abbricht.
export function passwortdialog({ titel, text = [], felder, warnung = false, los = T('oeffnen-2'), mehr = [], nachsatz = false, vergessen = false }, pruefe) {
  return new Promise((gut) => {
    let wert = null;
    let laeuft = false;
    const eingaben = felder.map(([k, name]) => [k, name, passwortfeld(name, { id: 'passwort-' + k, 'aria-describedby': 'passwortfehler' })]);
    const fehler = el('div', { klasse: 'fehlertext', id: 'passwortfehler', role: 'alert' });
    const start = el('button', { type: 'submit', klasse: 'knopf blau' }, los);
    const d = el('dialog', { 'aria-labelledby': 'dialogtitel' },
      el('form', { klasse: 'passwortform', novalidate: true, beiSubmit: async (e) => {
        e.preventDefault();
        if (laeuft) return;
        laeuft = true;
        start.textContent = T('einen-moment');
        fehler.textContent = '';
        let x;
        try { x = await pruefe(Object.fromEntries(eingaben.map(([k, , f]) => [k, f.value]))); } catch (y) { x = { fehler: T('der-browser-meldet', y.message) }; }
        laeuft = false;
        if (!d.isConnected) return;
        if (!x.fehler) { wert = x.wert; d.close(); return; }
        start.textContent = los;
        fehler.textContent = x.fehler;
        const f = (eingaben.find(([k]) => k === x.feld) || eingaben[0])[2];
        f.focus();
        f.select();
      } },
      el('h2', { id: 'dialogtitel' }, titel), [text].flat().map((t) => (t instanceof Element ? t : el('p', {}, t))),
      eingaben.map(([, name, f]) => beschriftet(name, f)), fehler, warnung ? passwortwarnung() : null,
      el('div', { klasse: 'reihe' }, start, mehr.map((k) => knopf(k.text, () => { wert = k.wert; d.close(); }, k.klasse || '')), knopf(T('abbrechen'), () => d.close())),
      nachsatz ? el('p', { klasse: 'neben' }, vergessen ? knopf(T('passwort-vergessen') + '?', () => { wert = 'vergessen'; d.close(); }, 'verweis', { id: 'passwortvergessen' }) : T('passwort-vergessen') + '?', ' ' + T('passwort-vergessen-satz')) : null));
    d.addEventListener('close', () => { eingaben.forEach(([, , f]) => { f.value = ''; }); d.remove(); gut(wert); });
    document.body.append(d);
    d.showModal();
    eingaben[0][2].focus();
  });
}

// Kasten bei „Neues Projekt“. werte() liefert null ohne Haken, sonst beide Eingaben.
export function passwortkasten() {
  const kann = kannVerschluesseln();
  const eins = passwortfeld(T('passwort-mindestens-zwoelf'), { id: 'neuespasswort', 'aria-describedby': 'passwortfehler' });
  const zwei = passwortfeld(T('passwort-wiederholen'), { id: 'neuespasswort2', 'aria-describedby': 'passwortfehler' });
  const fehler = el('div', { klasse: 'fehlertext', id: 'passwortfehler', role: 'alert' });
  const unten = el('div', { klasse: 'passwortfelder', hidden: true }, el('div', { klasse: 'zweispaltig' }, beschriftet(T('passwort-mindestens-zwoelf'), eins), beschriftet(T('passwort-wiederholen'), zwei)), fehler, el('p', {}, el('b', { klasse: 'rotschrift' }, T('vergessen-heisst-verloren')), T('ohne-das-passwort-kommt')));
  const haken = el('input', { type: 'checkbox', id: 'mitpasswort', sperre: !kann && T('dieser-browser-kann-nicht'), beiChange: () => { unten.hidden = !haken.checked; haken.closest('form').querySelectorAll('input[type="text"]').forEach((f) => { f.spellcheck = !haken.checked; }); if (haken.checked) eins.focus(); else { eins.value = zwei.value = ''; fehler.textContent = ''; } } });
  return {
    kasten: el('div', { klasse: 'passwort' }, el('label', { klasse: 'haken' + (kann ? '' : ' mitsperre') }, haken, el('b', {}, T('mit-passwort-2')), kann ? null : el('span', { klasse: 'klein' }, T('dieser-browser-kann-nicht'))), unten),
    werte: () => (haken.checked ? { eins: eins.value, zwei: zwei.value } : null),
    melde: (text) => { fehler.textContent = text; eins.focus(); },
  };
}
