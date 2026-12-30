// Liste zum Ankreuzen, wenn in einem Ordner mehrere Projekte liegen.
import { T } from '../logik/sprache.mjs';
import { el, knopf, sperre, symbol, tagesdatum } from './bau.mjs';

// unlesbar: Dateien, die sich nicht lesen ließen, mit Grund
// zeilen: Liste aus { name, wann, datei, mehr, geschuetzt }. Liefert die Nummern der angekreuzten Zeilen, bei Abbrechen oder Escape null.
export function waehleProjekte(zeilen, unlesbar = []) {
  return new Promise((gut) => {
    let wert = null;
    const haken = zeilen.map((z, i) => el('input', { type: 'checkbox', id: 'auswahl-' + i, checked: true, beiChange: () => zaehle() }));
    const los = el('button', { type: 'submit', klasse: 'knopf blau', id: 'auswahlauf' });
    const zaehle = () => { const n = haken.filter((h) => h.checked).length; los.textContent = T('oeffnen-4', n); sperre(los, !n && T('sperr-kein-projekt')); };
    const alle = (an) => { haken.forEach((h) => { h.checked = an; }); zaehle(); };
    const d = el('dialog', { 'aria-labelledby': 'dialogtitel', klasse: 'auswahldialog' }, el('form', { klasse: 'stapel', beiSubmit: (e) => { e.preventDefault(); wert = haken.flatMap((h, i) => (h.checked ? [i] : [])); d.close(); } },
      el('h2', { id: 'dialogtitel' }, T('welche-projekte-moechtest')),
      el('p', {}, T('diese-projekte-liegen')),
      el('div', { klasse: 'reihe eng' }, knopf(T('alle'), () => alle(true), ''), knopf(T('keins'), () => alle(false), '')),
      el('ul', { klasse: 'auswahlliste' }, zeilen.map((z, i) => el('li', { klasse: 'wahlkasten', title: z.datei }, el('label', { klasse: 'haken' }, haken[i], el('b', {}, z.geschuetzt ? z.datei : z.name)),
        el('span', { klasse: 'neben' }, z.geschuetzt ? null : T('geaendert', z.wann ? tagesdatum(z.wann) : T('unbekannt')), z.mehr ? [z.geschuetzt ? null : el('br'), z.mehr === 1 ? T('ein-aelterer-stand') : T('n-aeltere-staende', z.mehr)] : null),
        z.geschuetzt ? el('span', { klasse: 'schild passwortschild' }, symbol('schloss', 16), T('mit-passwort-gross')) : null))),
      unlesbar.length ? el('div', { klasse: 'klein' }, el('b', {}, T('nicht-lesbar-daran-wird')), el('ul', { klasse: 'schmalliste' }, unlesbar.map((x) => el('li', {}, T('zeichen-3', x.stelle, x.text))))) : null,
      el('div', { klasse: 'reihe' }, los, knopf(T('abbrechen'), () => d.close()))));
    d.addEventListener('close', () => { d.remove(); gut(wert); });
    zaehle();
    document.body.append(d);
    d.showModal();
    haken[0].focus();
  });
}
