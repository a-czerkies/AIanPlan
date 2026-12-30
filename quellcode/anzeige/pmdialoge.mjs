// Fenster bei „Projektmanagement“ und für selbst eingetragene Entscheidungen.
import { N, T } from '../logik/sprache.mjs';
import { el, frage, knopf } from './bau.mjs';
import { ERGEBNISWORTE } from './termine.mjs';
import { ERGEBNISARTEN, terminName } from '../logik/termine.mjs';
import { mitName } from './pmteile.mjs';
import { eintraegeVon } from '../logik/eintraege.mjs';
import { heuteTag } from '../logik/heute.mjs';

// Was wurde entschieden, von wem, wann und warum. Liefert die vier Angaben oder null.
export function entscheidungsdialog({ titel = '', wer = '', am = heuteTag(), grund = '' } = {}, neu = true) {
  return new Promise((gut) => {
    let wert = null;
    const fehler = el('p', { klasse: 'fehlertext', role: 'alert', id: 'entscheidungsfehler' });
    const was = el('textarea', { id: 'entscheidung-was', rows: 2, maxlength: 1000, value: titel, beiInput: () => { fehler.textContent = ''; } });
    const von = el('input', { type: 'text', id: 'entscheidung-wer', maxlength: 200, autocomplete: 'off', value: wer || '', placeholder: T('freiwillig-klein') });
    const tag = el('input', { type: 'date', id: 'entscheidung-am', value: am || '', min: '1990-01-01', max: '2999-12-31' });
    const warum = el('textarea', { id: 'entscheidung-grund', rows: 2, maxlength: 4000, value: grund || '', placeholder: T('freiwillig-klein') });
    const d = el('dialog', { id: 'entscheidungsdialog', 'aria-labelledby': 'entscheidungstitel' }, el('h2', { id: 'entscheidungstitel' }, neu ? T('entscheidung-festhalten') : T('entscheidung-aendern-titel')),
      el('form', { klasse: 'stapel', novalidate: true, beiSubmit: (e) => { e.preventDefault(); if (!was.value.trim()) { fehler.textContent = T('schreib-was-entschieden'); was.focus(); return; } wert = { titel: was.value, wer: von.value, am: tag.value || heuteTag(), grund: warum.value }; d.close(); } },
        mitName(T('was-wurde-entschieden'), was), fehler, el('div', { klasse: 'zweispaltig' }, mitName(T('von-wem'), von), mitName(T('wann-wort'), tag)), mitName(T('grund-wort'), warum),
        el('div', { klasse: 'reihe' }, el('button', { type: 'submit', klasse: 'knopf blau', id: 'entscheidunglos' }, neu ? T('festhalten') : T('speichern')), knopf(T('abbrechen'), () => d.close()))));
    d.addEventListener('close', () => { d.remove(); gut(wert); });
    document.body.append(d);
    d.showModal();
    was.focus();
  });
}

// Fenster mit Suche über mehrere Arten. zeilen: [{ id, art, name, dazu }]. Liefert die Kennung oder null.
export function suchwahl({ titel, zeilen, arten = [], leer }) {
  return new Promise((gut) => {
    let [wert, art] = [null, 'alle'];
    const liste = el('div', { klasse: 'stapel verknuepfliste', id: 'suchwahlliste' });
    const suche = el('input', { type: 'search', id: 'suchwahlfeld', placeholder: T('suchen-kurz'), autocomplete: 'off', beiInput: () => male() });
    const wahl = arten.length < 2 ? null : el('div', { klasse: 'umschalter', role: 'group', 'aria-label': T('was-ist-es-2') }, [['alle', T('alle')], ...arten].map(([a, name]) => el('button', { type: 'button', 'data-art': a, beiClick: () => { art = a; male(); } }, name)));
    function male() {
      const w = suche.value.trim().toLocaleLowerCase();
      if (wahl) for (const k of wahl.children) k.setAttribute('aria-pressed', String(k.dataset.art === art));
      const da = zeilen.filter((x) => (art === 'alle' || x.art === art) && (!w || (x.name + ' ' + (x.dazu || '')).toLocaleLowerCase().includes(w)));
      liste.replaceChildren(...da.slice(0, 200).map((x) => el('div', { klasse: 'eintragszeile' }, x.schild ? el('span', { klasse: 'schild' }, x.schild) : null, el('div', { klasse: 'luecke' }, el('b', {}, x.name), x.dazu ? el('div', { klasse: 'klein' }, x.dazu) : null), knopf(T('auswaehlen'), () => { wert = x.id; d.close(); }, '', { 'aria-label': T('auswaehlen') + ': ' + x.name }))), ...(da.length ? [] : [el('p', { klasse: 'neben' }, zeilen.length ? T('nichts-gefunden') : leer)]));
    }
    const d = el('dialog', { id: 'suchwahl', 'aria-labelledby': 'suchwahltitel' }, el('h2', { id: 'suchwahltitel' }, titel), wahl, mitName(T('suchen'), suche), liste, el('div', { klasse: 'reihe' }, knopf(T('schliessen'), () => d.close())));
    male();
    d.addEventListener('close', () => { d.remove(); gut(wert); });
    document.body.append(d);
    d.showModal();
    suche.focus();
  });
}
export const waehleVorhandenes = (d, schon) => suchwahl({ titel: T('vorhandenes-verknuepfen'), leer: T('noch-nichts-zum-verknuepfen'), arten: ERGEBNISARTEN.map((a) => [a, ERGEBNISWORTE[a]]),
  zeilen: [...ERGEBNISARTEN.filter((a) => a !== 'entscheidung').flatMap((a) => eintraegeVon(d, a)).filter((e) => !schon.has(e.eintrag_id)).map((e) => ({ id: e.eintrag_id, art: e.art, name: N(e), schild: ERGEBNISWORTE[e.art] })), ...d.VERLAUF.filter((v) => v.selbst && !v.termin_id).map((v) => ({ id: v.verlauf_id, art: 'entscheidung', name: v.titel, schild: ERGEBNISWORTE.entscheidung }))] });
export const waehleTermin = (d, schon) => suchwahl({ titel: T('welcher-termin'), leer: T('noch-keine-termine'), zeilen: eintraegeVon(d, 'termin').filter((e) => !schon.has(e.eintrag_id)).map((e) => ({ id: e.eintrag_id, art: 'termin', name: terminName(d, e) })) });

// Ist der eingetragene Name jemand, den es schon gibt? Liefert die Person, „neu“ oder null für Abbrechen.
export const istDasPerson = async (name, vielleicht) => frage({ titel: vielleicht.length === 1 ? T('ist-das-person', vielleicht[0].name) : T('wer-ist-gemeint', name), text: T('name-ist-bekannt', name),
  knoepfe: [...vielleicht.map((p) => ({ text: vielleicht.length === 1 ? T('ja-das-ist', p.name) : p.name, wert: p })), { text: T('nein-jemand-anders'), wert: 'neu' }, { text: T('abbrechen'), wert: null }] });
