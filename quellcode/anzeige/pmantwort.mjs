// Bausteine für jedes Hin und Zurück bei „Projektmanagement“: Schrittkopf, Datenschutz, Knöpfe zum Holen und das Feld für die Antwort.
import { T } from '../logik/sprache.mjs';
import { el, kiHinweis, knopf } from './bau.mjs';
import { fuehrtZu } from './ziel.mjs';
import { blocksatz, keinKnopf, kiZeichen } from './uebergabe.mjs';

export const pmSchrittkopf = (nr, id, titel, agent = false) => el('div', { klasse: 'schrittkopf' }, el('span', { klasse: 'schrittzahl', 'aria-hidden': 'true' }, String(nr)), el('h2', { id, tabindex: '-1' }, titel), kiZeichen(agent));
export const datenschutzsatz = () => el('p', { klasse: 'achtungstext' }, el('b', {}, T('vor-der-weitergabe-an-eine')), ' ', T('namen-anderer-leute'));
// Ist der Text sehr lang, nehmen ihn manche Chats nicht als Text. Dann steht die Datei vorn.
export function holeknoepfe(hole, lang) {
  const text = knopf(T('prompt-kopieren'), () => hole('text'), lang ? 'rahmen hoch' : 'weiter hoch gross', { id: 'holen' });
  const datei = knopf(T('als-datei-holen'), () => hole('datei'), lang ? 'weiter hoch gross' : 'rahmen hoch', { id: 'holen-datei' });
  return [lang ? el('p', { klasse: 'neben', id: 'langerprompt' }, T('langer-prompt')) : null, el('div', { klasse: 'reihe' }, lang ? [datei, text] : [text, datei])];
}

// Was an der Antwort nicht stimmt und was jetzt zu tun ist
const FEHLERSATZ = { leer: () => [T('noch-keine-antwort'), T('kopiere-block-zuerst')], eigen: () => [T('das-ist-dein-prompt'), T('dein-prompt-satz')], plan: () => [T('das-ist-ein-plan'), T('das-ist-ein-plan-satz')], keinplan: () => [T('das-ist-kein-plan'), T('das-ist-kein-plan-satz')], unbekannt: () => [T('nichts-erkannt'), T('nichts-erkannt-satz')], nichts: () => [T('ki-fand-nichts'), T('ki-fand-nichts-satz')], fremd: () => [T('gehoert-nicht-hierher'), T('gehoert-nicht-satz')], schon: () => [T('schon-uebernommen'), T('schon-uebernommen-satz')], offen: () => [T('antwort-bricht-ab'), T('antwort-bricht-ab-satz')],
  // Nur bei der Suche nach Unterlagen
  fundliste: () => [T('das-ist-eine-fundliste'), T('das-ist-eine-fundliste-satz')], schonstand: () => [T('das-ist-schon-der-stand'), T('das-ist-schon-der-stand-satz')], keinefunde: () => [T('nichts-erkannt'), T('keine-fundliste-satz')], suchnummer: () => [T('suchnummer-passt-nicht'), T('suchnummer-passt-nicht-satz')] };
function fehlerkarte(zustand, tun) {
  const f = zustand.pmfehler;
  if (!f || !FEHLERSATZ[f]) return null;
  const [titel, satz] = FEHLERSATZ[f]();
  return el('div', { klasse: 'karte gelbkarte stapel eng tunrand', role: 'alert', id: 'pmfehler' }, el('h2', {}, titel), el('p', {}, satz), f === 'offen' ? el('div', { klasse: 'kisatz' }, el('p', {}, T('schreib-der-ki'), ' ', T('zeichen', T('bitte-fortsetzen'))), knopf(T('satz-kopieren'), () => tun.kopiere(T('bitte-fortsetzen')), 'rahmen', { id: 'weitersatz' })) : null,
    f === 'offen' ? el('div', {}, knopf(T('trotzdem-weiter'), () => tun.pmEinlesen(true), '', { id: 'trotzdemweiter' })) : f === 'suchnummer' ? el('div', {}, knopf(T('trotzdem-nehmen'), () => tun.pmEinlesen(true), '', { id: 'trotzdemweiter' })) : f === 'schon' ? el('div', {}, knopf(T('zu-den-funden'), () => tun.zumGefundenen(), '', { ...fuehrtZu('gefunden'), id: 'zudenfunden' })) : null);
}

// ohneUnterlagen: Der Nutzer hängt selbst nichts an. alsDatei: der Weg, wenn der Chat den Text nicht nimmt.
export function pmAntwortfeld(zustand, tun, art, { ohneUnterlagen = art === 'plan', alsDatei = () => tun.holePmPrompt(art, 'datei') } = {}) {
  const feld = el('textarea', { id: 'pmantwort', rows: '4', placeholder: T('hier-hineinklicken'), 'aria-label': T('danach-chat'), 'aria-describedby': 'pmvonselbst', autocomplete: 'off', beiInput: (e) => { tun.setzePmAntwort(feld.value); if (/^insertFrom(Paste|Drop)/.test(e.inputType || '')) setTimeout(() => { if (feld.isConnected) tun.pmEinlesen(); }, 0); } });
  feld.value = zustand.roh2.pm || '';
  feld.addEventListener('drop', (e) => { const [f] = e.dataTransfer.files; if (f) { e.preventDefault(); tun.pmAntwortdatei(f); } });
  const auf = zustand.nichtsDa === 'pm';
  return [el('p', {}, T('kopiere-eingerahmten'), ohneUnterlagen ? null : ' ' + T('unterlagen-nicht-einfuegen')), keinKnopf(zustand, 'pm', tun), kiHinweis(true), fehlerkarte(zustand, tun), feld, el('p', { klasse: 'neben', id: 'pmvonselbst' }, T('danach-von-selbst')),
    el('div', { klasse: 'reihe eng' }, knopf(T('einfuegen-und-weiter'), () => tun.pmAusZwischenablage(), 'blau hoch', { id: 'pmeinfuegen' }), knopf(T('datei-auswaehlen'), () => tun.pmAntwortdatei(), 'rahmen hoch', { id: 'antwortdatei' }), knopf(T('es-kam-nichts'), () => tun.nichtsDaUm('pm'), 'rahmen hoch', { id: 'nichtsda', 'aria-expanded': String(auf) })),
    auf ? el('div', { klasse: 'hellfeld stapel eng', id: 'nichtsdahilfe' }, blocksatz(zustand, 'pm', tun, 'blocknochmal'), ohneUnterlagen ? null : el('p', {}, T('chat-nimmt-unterlagen-nicht')), el('p', {}, T('chat-nimmt-text-nicht'), ' ', knopf(T('als-datei-holen'), alsDatei, 'verweis', { id: 'dochdatei' }))) : null];
}
