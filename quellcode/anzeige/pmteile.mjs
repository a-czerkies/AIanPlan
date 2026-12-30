// Gemeinsame Teile der Seiten bei „Projektmanagement“.
import { N, T } from '../logik/sprache.mjs';
import { el, gelbhinweis, knopf } from './bau.mjs';
import { fuehrtZu } from './ziel.mjs';
import { hinweiseZu } from '../logik/unpassend.mjs';
import { eintragMit, zusatzMit } from '../logik/eintraege.mjs';
import { etappenName, etappenVon, etappenWort } from '../logik/plan.mjs';
import { personenListe } from '../logik/personen.mjs';
import { mitTagworten, termineZu, terminName } from '../logik/termine.mjs';
import { standUebernommen } from '../logik/pmweg.mjs';

// „Neues abgleichen“ steht neben „Frage an die KI“, kräftig dunkelblau. Ohne KI gibt es ihn nicht.
export const abgleichknopf = (d, tun) => (d.PROJEKT[0].mit_ki === false ? null : el('div', { klasse: 'abgleichpaar' }, knopf(T('neues-abgleichen'), () => tun.zumAbgleich(), 'kidunkel gross', { ...fuehrtZu('abgleich'), id: 'neuesabgleichen' }), el('span', { klasse: 'neben' }, T('neue-mails-satz'))));
export const standknopf = (d, tun) => (d.PROJEKT[0].mit_ki === false || standUebernommen(d) ? null : knopf(T('stand-von-der-ki-holen'), () => tun.zumStand(), 'kidunkel', { ...fuehrtZu('standholen'), id: 'standholen' }));

export function auswahlfeld(id, werte, jetzt, tu, mehr = {}) {
  const f = el('select', { id, beiChange: () => tu(f.value), ...mehr }, werte.map(([wert, text]) => el('option', { value: wert }, text)));
  f.value = werte.some(([w]) => w === (jetzt || '')) ? jetzt || '' : '';
  return f;
}
export const mitName = (name, feld) => el('label', { klasse: 'feld' }, el('b', {}, name), feld);
export const etappenwerte = (d, ohne = T('keine-etappe')) => [['', ohne], ...etappenVon(d).map((e) => [e.eintrag_id, etappenName(d, e)])];
export const personenwerte = (d) => personenListe(d).map((p) => [p.person_id, p.bin_ich ? T('name-ich', p.name) : p.name]);
export const etappeKurz = (d, id) => { const e = eintragMit(d, id); return e && e.ablage === 'aktiv' ? etappenWort(d, e) : ''; };

// Eine Zeile mit Titel, Angaben darunter und Knöpfen rechts
export const pmzeile = (e, angaben, rechts, tun, { blatt = null, gesucht = false, darunter = null } = {}) => {
  const zeile = el('div', { klasse: 'eintragszeile pmzeile klickbar' + (gesucht ? ' gesucht' : ''), id: 'karte-' + e.eintrag_id }, blatt, el('div', { klasse: 'luecke' }, el('b', { 'data-name-von': e.eintrag_id }, N(e)), angaben ? el('div', { klasse: 'klein' }, angaben) : null, darunter), rechts);
  zeile.addEventListener('click', (x) => { if (x.target.closest('button, a, input, select') || !getSelection().isCollapsed) return; tun.waehleEintrag(e.eintrag_id); });
  return zeile;
};

// An einem Eintrag: aus welchen Terminen er stammt
export function terminblock(d, e, tun) {
  const termine = termineZu(d, e.eintrag_id);
  return el('div', { klasse: 'stapel eng terminblock', role: 'group', 'aria-label': T('termine-wort') },
    termine.map((t) => el('div', { klasse: 'reihe eng' }, el('span', { klasse: 'schild' }, T('termin-doppelpunkt', terminName(d, t))), knopf(T('ansehen'), () => tun.zeigeEintrag(t.eintrag_id), '', { 'aria-label': T('zu', N(t)) }), knopf(T('verknuepfung-loesen'), () => tun.terminLoesen(t.eintrag_id, e.eintrag_id), '', { 'aria-label': T('verknuepfung-loesen') + ': ' + N(t) }))),
    el('div', {}, knopf(T('plus-termin'), () => tun.terminDazu(e.eintrag_id), '', { id: 'termindazu' })));
}
export const etappenfeld = (d, id, tun) => mitName(T('etappe-wort'), auswahlfeld('etappenwahl', etappenwerte(d), zusatzMit(d, id).etappe_id, (w) => tun.setzePmEtappe(id, w || null)));

// „Wer?“: oben du, dann die anderen, „Noch niemand“ und zuletzt eine neue Person mit ihrem Namensfeld.
export const wermitlauter = (werte) => [...werte, ['', T('noch-niemand-wort')], ['neu', T('plus-neue-person')]];
export function werfeldNeu(id, werte, jetzt = '', frage = T('wer')) {
  const name = el('input', { type: 'text', id: id + '-name', 'data-halb': '1', hidden: true, maxlength: 300, autocomplete: 'off', placeholder: T('vor-und-nachname'), 'aria-label': T('vor-und-nachname') });
  const wahl = auswahlfeld(id, wermitlauter(werte), jetzt, (w) => { name.hidden = w !== 'neu'; if (w === 'neu' && document.activeElement === wahl) name.focus(); }, { 'data-halb': '1', 'aria-label': frage });
  return { feld: el('span', { klasse: 'werpaar' }, wahl, name),
    hole: () => (wahl.value === 'neu' ? { neu: name.value.trim() } : wahl.value.startsWith('teil:') ? { teil: wahl.value } : wahl.value ? { id: wahl.value } : null),
    fehltName: () => { if (wahl.value !== 'neu' || name.value.trim()) return false; name.focus(); return true; } };
}
// Nach dem Hinzufügen ist das Formular wieder leer.
export function leereFelder(formular) { for (const f of formular.querySelectorAll('[data-halb]')) { f.value = ''; if (f.tagName === 'SELECT') f.dispatchEvent(new Event('change')); } }
const HINWEISWORT = { ausserhalb: () => T('ausserhalb-der-etappe'), gleichzeitig: () => T('gleiche-zeit') };
export const hinweisschilder = (d, e) => hinweiseZu(d, e).map((h) => el('span', { klasse: 'schild gelbschild' }, HINWEISWORT[h.art]()));
export const gelbeHinweise = (liste) => liste.map((h) => gelbhinweis(h.satz));
