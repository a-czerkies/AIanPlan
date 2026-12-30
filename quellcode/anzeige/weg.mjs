// Der Weg unter den Reitern und der Kasten „Als Nächstes“.
import { T, jeSprache, W } from '../logik/sprache.mjs';
import { el, knopf, symbol } from './bau.mjs';
import { ENTWUERFE, PRUEFEN, frischFreigegeben, naechsterSchritt, wegVon } from '../logik/weg.mjs';
import { eintraegeVon, zusatzMit } from '../logik/eintraege.mjs';
import { schleifenort, schleifenstand, zeigtAuswahl } from '../logik/schleife.mjs';
import { GANZES, durchgangsliste, naechsterOffener } from '../logik/durchgang.mjs';
import { ohneEigenenPrompt } from '../logik/mitgabe.mjs';
import { wartendePm } from '../logik/pmweg.mjs';
import { istPm } from '../logik/projekt.mjs';
import { deutePlan, etappenVon } from '../logik/plan.mjs';

const WORT = jeSprache(() => ({ fertig: T('erledigt-klein'), jetzt: T('jetzt-dran'), offen: T('kommt-noch') }));

// Auf den Seiten „Deine Vorgaben sind fertig“ und „Der Plan steht fest“ ist der alte Schritt noch gelb. Erst „Weiter“ macht den nächsten daraus.
function haltVon(daten, { reiter, teil, stufe, ablage } = {}) {
  if (ablage) return '';
  const { name } = wegVon(daten);
  if (reiter === 'Vorgaben' && teil === 'fertig' && [ENTWUERFE, 'Planen'].includes(name)) return PRUEFEN;
  return reiter === 'Plan' && stufe.Plan === 'steht' && frischFreigegeben(daten) && name === 'Bauen' ? 'Planen' : '';
}
// Die zuletzt abgenommene Etappe, solange der Nutzer noch über seine gesammelten Wünsche entscheidet
function geradeFertig(daten, zustand) {
  const s = schleifenstand(daten);
  if (!s || !(['sammeln', 'sammelantwort'].includes(s.schritt) || (s.schritt === 'prompt' && zeigtAuswahl(s.wahl, zustand.auswahl)))) return null;
  const am = (e) => zusatzMit(daten, e.eintrag_id).abgenommen_am || '';
  return etappenVon(daten).filter(am).sort((a, b) => (am(a) < am(b) ? 1 : -1))[0] || null;
}
export function wegleiste(daten, tun, zustand) {
  const wort = (name) => (istPm(daten) && name === 'Umsetzen' ? T('schritt-umsetzen') : W(name));
  const w = wegVon(daten, haltVon(daten, zustand), geradeFertig(daten, zustand));
  return el('nav', { klasse: 'weg', id: 'projektstand', 'aria-label': T('weg-des-projekts') },
    el('ol', {}, w.schritte.map((s, i) => el('li', {}, el('button', { type: 'button', id: 'weg-' + i, klasse: 'wegschritt w-' + s.stand + (s.uebersprungen ? (istPm(daten) ? ' w-grau' : ' w-lila') : s.leer ? ' w-luecke' : ''), 'aria-current': s.stand === 'jetzt' ? 'step' : null, 'aria-label': i + 1 + '. ' + wort(s.name) + ', ' + (s.uebersprungen ? T('uebersprungen-2') : s.leer ? (s.leer === 1 ? T('punkte-leer-1') : T('punkte-leer-n', s.leer)) : WORT[s.stand]), beiClick: () => tun.geheZuSchritt(s.name) },
      el('span', { klasse: 'wegbalken' }), el('span', { klasse: 'wegname' }, s.stand === 'fertig' && !s.uebersprungen && !s.leer ? [symbol('haken', 14), wort(s.name)] : i + 1 + '. ' + wort(s.name)), s.uebersprungen ? el('span', { klasse: 'klein' }, T('uebersprungen-2')) : null)))),
    // Sichtbar ist rechts nur „Etappe 1 von 3“. Alles andere steht darunter auf der Seite.
    el('div', { klasse: 'wegrest' + (['Bauen', 'Umsetzen'].includes(w.name) && !istPm(daten) ? '' : ' nurfuervorlesen'), title: w.rest || null }, el('b', {}, w.teil), w.rest ? el('span', { klasse: 'nurfuervorlesen' }, w.rest) : null));
}

// Der Name des Schritts, der im Streifen gelb ist, für das Schild der Führung
export function wegschild(daten, zustand) {
  const s = wegVon(daten, haltVon(daten, zustand), geradeFertig(daten, zustand)).schritte.find((x) => x.stand === 'jetzt');
  return !s ? '' : istPm(daten) && s.name === 'Umsetzen' ? T('schritt-umsetzen') : W(s.name);
}

// Auf welche Antwort gewartet wird. Es zählt, was zuletzt geholt wurde.
// Mit daten: Ist der Plan schon eingefügt, wartet er auf den Nutzer („planda“). Ist er nach dem Neuladen weg, die Antworten auf seine Fragen aber da, heißt es „plannochmal“.
export function wartendeAntwort(zustand, daten = null) {
  if (daten && istPm(daten)) return wartendePm(daten);
  const w = zuletztGeholte(zustand);
  if (w !== 'plan' || !daten) return w;
  const { eigener, text } = ohneEigenenPrompt((zustand.roh2 || {}).plan || '');
  if (!eigener && text.trim()) return deutePlan(daten, text).zahl ? 'planda' : w;
  const { wann = '' } = zustand.uebergabe.arten.plan;
  return !text.trim() && daten.RUECKFRAGE.some((f) => f.herkunft === 'plan' && f.erledigt_am && f.erledigt_am >= wann) ? 'plannochmal' : w;
}
const zuletztGeholte = (zustand) => (Object.entries((zustand.uebergabe || {}).arten || {}).filter(([k, x]) => x.nr > 1 && ['pruefung', 'entwurf', 'plan'].includes(k)).sort(([, a], [, b]) => ((a.wann || '') < (b.wann || '') ? 1 : -1))[0] || [''])[0];

// Beim Durchgehen der Vorschläge steht oben nur, worum es geht. Entschieden wird darunter, weiter führt „Weiter“ beim Text.
export const wartetAmPunkt = (zustand, n) => zustand.reiter === 'Vorgaben' && !zustand.ablage && zustand.teil === 'punkt' && n.ziel === 'durchgang';
function naechsterEintrag(daten, punkt) {
  const alle = durchgangsliste(daten).filter((x) => x.stand === 'offen');
  const x = alle.find((y) => y.orte.includes(punkt)) || alle.find((y) => y.orte.includes(naechsterOffener(daten, punkt)));
  return T(x && x.art === 'vorschlag' ? 'weiter-naechster-vorschlag' : 'weiter-naechste-frage');
}
// Ist „Weiter“ beim Text der nächste Handgriff? Nur dann ist er orange.
export const weiterIstDran = (daten, zustand) => istAmZiel(daten, zustand) || wartetAmPunkt(zustand, naechsterSchritt(daten, wartendeAntwort(zustand, daten)));

// In der Farbe des Reiters. Nach der Abnahme pulsiert er dreimal, dann steht er still. Beim Neuzeichnen läuft es dort weiter, wo es war.
const PULS = 1200;
function abschlussknopf(zustand, tu) {
  const seit = Date.now() - (zustand.abschlussSeit || 0);
  const k = knopf(T('zu-den-aenderungen') + ' →', tu, 'inreiterfarbe hoch gross abschlussknopf' + (seit < 3 * PULS ? ' pulsiert' : ''), { id: 'neuesaendern', 'data-reiter': 'Änderungen' });
  if (seit < 3 * PULS) k.style.animationDelay = -seit + 'ms';
  return k;
}

// Das Projekt ist abgenommen und nichts ist offen: Es gibt nichts zu tun. Im Reiter „Änderungen“ steht, wie etwas Neues hineinkommt.
function abschlusskasten(daten, zustand, n, tun) {
  const ki = daten.PROJEKT[0].mit_ki !== false;
  const hier = zustand.reiter === 'Änderungen' && !zustand.ablage;
  const hinweise = n.hinweise.map((h) => el('p', { klasse: 'klein naechsterhinweis' }, h.text + ' ', knopf(h.knopf, () => tun.geheZiel(h.ziel, h.id), 'verweis')));
  const haken = el('span', { klasse: 'geholthaken' }, symbol('haken', 20));
  const titel = el('b', { klasse: 'abschlusstitel' }, n.titel);
  const kasten = (...x) => el('section', { klasse: 'abschlusskasten' + (hier ? '' : ' flach'), id: 'naechstes', 'aria-label': n.titel }, ...x.flat());
  const satz = el('p', { id: 'abschlusssatz' }, el('b', {}, T('faellt-dir-noch-etwas-ein')), ' ', T(ki ? 'jederzeit-eintragen' : 'jederzeit-eintragen-selbst'));
  if (!hier) return kasten(haken, el('div', { klasse: 'luecke' }, titel, satz, hinweise), abschlussknopf(zustand, () => tun.geheZiel(n.ziel, n.id)));
  const auf = !!zustand.abschlussInfo;
  const schritte = ki ? [['aendern', 'fs-eintragen', 'fs-eintragen-klein'], ['ki', 'fs-ki', 'fs-ki-klein'], ['ki', 'fs-antwort', 'fs-antwort-klein'], ['testen', 'fs-testen', 'fs-testen-klein']] : [['aendern', 'fs-eintragen', 'fs-eintragen-klein'], ['selbst', 'fs-selbst', 'fs-selbst-klein'], ['testen', 'fs-testen', 'fs-testen-klein']];
  return kasten(el('div', { klasse: 'reihe eng' }, haken, el('div', { klasse: 'luecke' }, titel), el('button', { type: 'button', klasse: 'infozeichen', id: 'abschlussinfo', 'aria-expanded': String(auf), 'aria-controls': 'abschlusserklaert', 'aria-label': T('fehler-und-wunsch-erklaert'), title: T('fehler-und-wunsch-erklaert'), beiClick: () => tun.abschlussInfoUm() }, symbol('info', 22))),
    satz,
    el('ol', { klasse: 'fsbild' }, schritte.map(([art, wort, klein], i) => el('li', { klasse: 'fs-' + art }, el('span', { klasse: 'fsnummer', 'aria-hidden': 'true' }, String(i + 1)), el('span', {}, el('b', {}, T(wort)), el('span', { klasse: 'klein' }, T(klein)))))),
    el('div', { klasse: 'fsinfo', id: 'abschlusserklaert', hidden: !auf }, [['fs-fehler', ki ? 'fs-fehler-ki' : 'fs-fehler-selbst'], ['fs-wunsch', ki ? 'fs-wunsch-ki' : 'fs-wunsch-selbst']].map(([a, b]) => el('p', {}, el('b', {}, T(a)), ' ', T(b)))), hinweise);
}

export function naechsterKasten(daten, zustand, tun) {
  const n = naechsterSchritt(daten, wartendeAntwort(zustand, daten));
  if (n.ruhig) return null;
  if (n.fertig) return abschlusskasten(daten, zustand, n, tun);
  const amPunkt = wartetAmPunkt(zustand, n);
  return el('section', { klasse: 'naechstes', id: 'naechstes', 'aria-label': T('als-naechstes') },
    amPunkt ? null : knopf(n.knopf + ' →', () => tun.geheZiel(n.ziel, n.id), 'weiter', { id: 'naechsterknopf', 'aria-describedby': 'naechstestext' }),
    el('div', { klasse: 'naechstestext', id: 'naechstestext' }, el('b', {}, amPunkt ? naechsterEintrag(daten, zustand.punkt) : T('als-naechstes-2') + n.titel), el('span', { klasse: 'klein' }, n.satz),
      n.ueberspringen ? el('span', { klasse: 'klein' }, knopf(T('diesen-schritt-ueberspringen'), () => tun.ueberspringe(n.ueberspringen), 'verweis', { id: 'schrittweg' })) : null,
      n.hinweise.map((h) => el('span', { klasse: 'klein naechsterhinweis' }, h.text + ' ', knopf(h.knopf, () => tun.geheZiel(h.ziel, h.id), 'verweis')))));
}

// Auf der Seite, um die es gerade geht, steht der nächste Handgriff schon selbst.
export function istAmZiel(daten, zustand) {
  if (zustand.ablage) return false;
  const { ziel, id } = naechsterSchritt(daten, wartendeAntwort(zustand, daten));
  const { reiter, teil } = zustand;
  if (istPm(daten)) return ziel === 'punkt' && reiter === 'Vorgaben' && teil === 'punkt';
  // Im Kreislauf steht der nächste Handgriff auf der Seite selbst. Wer gerade eine Änderung einträgt, macht erst das fertig.
  if (reiter === 'Änderungen' && zustand.formular) return true;
  if (ziel === 'schleife') { const ort = schleifenort(schleifenstand(daten), zustand.auswahl); return reiter === ort && ['schleife', 'sammel'].includes(zustand.stufe[reiter]); }
  if (zustand.stufe[reiter] === 'schleife' || zustand.stufe[reiter] === 'sammel') return true;
  // „Der Plan steht fest“ führt selbst weiter.
  if (reiter === 'Plan' && zustand.stufe.Plan === 'steht' && frischFreigegeben(daten)) return true;
  if (reiter === 'Vorgaben' && ziel === 'durchgang') return teil === GANZES;
  if (ziel === 'antwort') return id === 'pruefung' ? reiter === 'Vorgaben' && teil === 'pruefung' : reiter === { entwurf: 'Entwürfe', plan: 'Plan' }[id] && (!!zustand.stufe[reiter] || (id === 'entwurf' && !eintraegeVon(daten, 'ansicht').length));
  if (reiter === 'Vorgaben') return ziel === teil;
  return { entwuerfe: reiter === 'Entwürfe', plan: reiter === 'Plan', etappe: reiter === 'Plan' && zustand.wahl.Plan === id, tests: reiter === 'Tests' && zustand.wahl.Tests === id, aenderungen: reiter === 'Änderungen', beheben: reiter === 'Änderungen' }[ziel] || false;
}
