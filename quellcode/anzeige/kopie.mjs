// „Als neues Projekt kopieren“: das Fenster davor und der gelbe Hinweis danach
import { T } from '../logik/sprache.mjs';
import { el, knopf } from './bau.mjs';
import { istPm } from '../logik/projekt.mjs';
import { artVon } from '../logik/team.mjs';
import { kopiename, nameVergeben } from '../logik/kopie.mjs';

// Liefert den Namen der Kopie oder null. namen: alle Projekte auf diesem Rechner
export const kopiedialog = (daten, namen, geschuetzt) => new Promise((gut) => {
  let wert = null;
  const pm = istPm(daten);
  const fehler = el('div', { klasse: 'fehlertext', id: 'kopiefehler', role: 'alert' });
  const doppelt = el('div', { id: 'kopiedoppelt', role: 'status' });
  const sieh = () => { fehler.textContent = ''; doppelt.replaceChildren(...(nameVergeben(name.value, namen) ? [el('p', { klasse: 'zielhinweis tunrand' }, T('name-gibt-es-schon'))] : [])); };
  const name = el('input', { type: 'text', id: 'kopiename', autocomplete: 'off', value: kopiename(daten), 'aria-describedby': 'kopiefehler', beiInput: sieh });
  const liste = (titel, punkte, id) => el('section', { klasse: 'kopieliste', id, 'aria-label': titel }, el('h3', {}, titel), el('ul', {}, punkte.map((x) => el('li', {}, x))));
  const d = el('dialog', { klasse: 'kopiedialog', 'aria-labelledby': 'dialogtitel' }, el('form', { klasse: 'passwortform', novalidate: true, beiSubmit: (e) => { e.preventDefault(); if (!name.value.trim()) { fehler.textContent = T('gib-dem-projekt-einen'); name.focus(); return; } wert = name.value.trim(); d.close(); } },
    el('h2', { id: 'dialogtitel' }, T('als-neues-projekt-kopieren')), el('p', {}, T('kopie-original-bleibt')),
    el('label', { klasse: 'feld' }, el('b', {}, T('kopie-wie-heisst')), name), fehler, doppelt,
    el('div', { klasse: 'kopielisten' },
      liste(T('kopie-kommt-mit'), [T('kopie-mit-vorgaben'), T('kopie-mit-entwuerfe'), T('kopie-mit-etappen'), T('kopie-mit-tests'), pm ? T('kopie-mit-einstellungen-pm') : T('kopie-mit-einstellungen')], 'kopiemit'),
      liste(T('kopie-kommt-nicht-mit'), [T('kopie-ohne-ergebnisse'), pm ? T('kopie-ohne-listen-pm') : T('kopie-ohne-listen'), T('kopie-ohne-fragen'), T('kopie-ohne-ausgaben'), T('kopie-ohne-ort')], 'kopieohne')),
    artVon(daten) === 'teil' ? el('p', {}, T('kopie-teil-wird-einzel')) : null, geschuetzt ? el('p', { klasse: 'zielhinweis', id: 'kopieohnepasswort' }, T('kopie-ohne-passwort')) : null,
    el('div', { klasse: 'reihe' }, el('button', { type: 'submit', klasse: 'knopf blau', id: 'kopieanlegen' }, T('kopie-anlegen')), knopf(T('abbrechen'), () => d.close()))));
  d.addEventListener('close', () => { d.remove(); gut(wert); });
  document.body.append(d);
  sieh();
  d.showModal();
  name.focus(); name.select();
});

export const kopiehinweis = (zu) => el('section', { klasse: 'zielhinweis', id: 'kopiehinweis', 'aria-label': T('das-ist-die-kopie') }, el('div', {}, el('b', {}, T('das-ist-die-kopie')), el('p', {}, T('kopie-durchgehen'))), knopf(T('verstanden-zu'), zu, '', { id: 'kopiehinweiszu' }));
