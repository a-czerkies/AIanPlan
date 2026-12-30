// Was von „Mehrere arbeiten mit dieser Datei“ zu sehen ist: Frage nach dem Namen, Warnung beim Öffnen, Zeilen im Projektmenü.
import { T } from '../logik/sprache.mjs';
import { MAX_NAME } from '../logik/belegung.mjs';
import { el, frage, knopf, uhrzeit } from './bau.mjs';

export const wer = (e) => e.name || T('jemand');

// Liefert den eingegebenen Namen, auch leer, oder null, wenn der Nutzer abbricht. sonst: Text des zweiten Knopfs
export function fragName(bisher, sonst) {
  return new Promise((gut) => {
    let wert = null;
    const feld = el('input', { type: 'text', id: 'meinname', autocomplete: 'off', maxlength: MAX_NAME, value: bisher });
    const d = el('dialog', { 'aria-labelledby': 'dialogtitel' },
      el('form', { klasse: 'passwortform', novalidate: true, beiSubmit: (e) => { e.preventDefault(); wert = feld.value; d.close(); } },
        el('h2', { id: 'dialogtitel' }, T('wie-heisst-du')), el('p', {}, T('andere-sehen-den-namen')),
        el('label', { klasse: 'feld' }, el('b', {}, T('dein-name')), feld),
        el('div', { klasse: 'reihe' }, el('button', { type: 'submit', klasse: 'knopf blau' }, T('uebernehmen-2')), knopf(sonst, () => d.close()))));
    d.addEventListener('close', () => { d.remove(); gut(wert); });
    document.body.append(d);
    d.showModal();
    feld.focus();
  });
}

// Schalter und Name in einem. Liefert { an, name } oder null.
export function fragTeilen(war, bisher) {
  return new Promise((gut) => {
    let [wert, an] = [null, war];
    const feld = el('input', { type: 'text', id: 'meinname', autocomplete: 'off', maxlength: MAX_NAME, value: bisher, placeholder: T('zum-beispiel-sabine'), 'aria-describedby': 'namewas' });
    const wahl = [[T('ja'), true], [T('nein'), false]].map(([n, w]) => el('button', { type: 'button', id: 'teilen-' + (w ? 'ja' : 'nein'), 'aria-pressed': String(w === an), beiClick: () => { an = w; wahl.forEach((k) => k.setAttribute('aria-pressed', String((k.id === 'teilen-ja') === an))); } }, n));
    const d = el('dialog', { 'aria-labelledby': 'dialogtitel' },
      el('form', { klasse: 'passwortform', novalidate: true, beiSubmit: (e) => { e.preventDefault(); wert = { an, name: feld.value }; d.close(); } },
        el('h2', { id: 'dialogtitel' }, T('mehrere-arbeiten-mit')), el('p', {}, T('mehrere-arbeiten-satz')), el('div', { klasse: 'umschalter jaschalter', role: 'group', 'aria-label': T('mehrere-arbeiten-mit') }, wahl),
        el('label', { klasse: 'feld' }, el('b', {}, T('dein-name-in-der-warnung')), feld), el('p', { klasse: 'neben', id: 'namewas' }, T('andere-sehen-den-namen')),
        el('div', { klasse: 'reihe' }, el('button', { type: 'submit', klasse: 'knopf blau' }, T('uebernehmen-2')), knopf(T('abbrechen'), () => d.close()))));
    d.addEventListener('close', () => { d.remove(); gut(wert); });
    document.body.append(d);
    d.showModal();
    wahl[an ? 0 : 1].focus();
  });
}

const satzZu = (e) => (e.hier ? T('offen-anderes-fenster', uhrzeit(e.seit)) : e.frisch ? T('offen-seit', wer(e), uhrzeit(e.seit)) : T(new Date(e.zuletzt).toDateString() === new Date().toDateString() ? 'offen-zuletzt' : 'offen-zuletzt-am', wer(e), uhrzeit(e.zuletzt)));

// Liefert true für „Trotzdem bearbeiten“. Escape heißt wie „Nur ansehen“.
export const fragBelegt = async (andere) => await frage({
  titel: T('mehrere-haben-es-offen'),
  text: [...andere.map((e) => el('p', {}, el('b', {}, satzZu(e)))), T('belegt-erklaerung')],
  knoepfe: [{ text: T('nur-ansehen'), wert: false, klasse: 'blau' }, { text: T('trotzdem-bearbeiten'), wert: true }],
}) === true;

export const belegungszeilen = (projekt, tun) => [
  el('button', { type: 'button', id: 'geteilt', klasse: 'zweizeilig', 'aria-pressed': String(!!projekt.geteilt), beiClick: tun.teilen },
    el('b', {}, T('mehrere-arbeiten-mit') + ': ' + (projekt.geteilt ? T('ja') : T('nein'))), el('span', { klasse: 'klein' }, T('mehrere-arbeiten-was'))),
];
