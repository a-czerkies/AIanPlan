// „Vorgaben prüfen lassen“: ausgeben, Antwort einfügen, Vorschlag je Abschnitt. Und die blauen KI-Felder.
import { N, T, W, dateiname } from '../logik/sprache.mjs';
import { el, kiHinweis, knopf, mehrzahl, symbol } from './bau.mjs';
import { alteAntwortKarte, antwortkasten, eigenerPrompt, erkannteZahlen, feldLeer, fremdhinweis, fuerKi, kiTor, passtNicht, uebergabe, uebergabestand } from './uebergabe.mjs';
import { hatInhalt, istPm, textVon, vorgabenListe } from '../logik/projekt.mjs';
import { alteAntwortrunde, anhangsplan, deuteAntwort, kiOffen, nummerText, ohneKiAntwort, ohneWarnung } from '../logik/pruefung.mjs';
import { ohneEigenenPrompt } from '../logik/mitgabe.mjs';
import { FRAGEN_JE_REITER } from '../logik/vorlagen.mjs';
import { PM_FRAGEN } from '../logik/vorlagen_pm.mjs';
import { teamfragen } from '../logik/team.mjs';

export const kiSchild = () => el('span', { klasse: 'kischild' }, T('ki-kurz'));

export function aktivieren(daten, feld, tun, wort = T('aktivieren'), schloss = true) {
  if (daten.PROJEKT[0].mit_ki !== false) return null;
  return el('label', { klasse: 'haken' }, schloss ? symbol('schloss', 20) : null, el('input', { type: 'checkbox', id: 'ki-' + feld, checked: kiOffen(daten, feld), beiChange: (e) => tun.kiFeld(feld, e.target.checked) }), wort);
}

// Bei „Ohne KI“ grau, mit Schloss und dem Häkchen „aktivieren“
export function kiKasten(daten, feld, titel, tun, ...kinder) {
  return el('section', { klasse: 'kikasten' + (kiOffen(daten, feld) ? '' : ' zu'), 'aria-label': titel },
    el('div', { klasse: 'reihe' }, kiSchild(), el('h2', {}, titel), el('div', { klasse: 'luecke' }), aktivieren(daten, feld, tun)), ...kinder);
}

export function fragenKnopf(daten, offen, tun) {
  if (daten.PROJEKT[0].mit_ki === false) return null;
  return el('button', { type: 'button', id: 'fragenknopf', klasse: 'knopf ki', 'aria-expanded': String(offen), beiClick: tun.fragenUm }, T('frage-an-die-ki'));
}

export function fragenListe(daten, reiter, tun) {
  if (daten.PROJEKT[0].mit_ki === false) return null;
  const frei = kiOffen(daten, 'fragen');
  return el('section', { klasse: 'kikasten fragen' + (frei ? '' : ' zu'), 'aria-label': T('fragen-an-die-ki') }, aktivieren(daten, 'fragen', tun), frei ? fremdhinweis(tun) : null,
    el('p', {}, T('schick-die-frage-in-einen')), istPm(daten) && reiter === 'Entwürfe' ? el('p', {}, T('haeng-entwurf-an')) : null, kiHinweis(),
    (istPm(daten) ? PM_FRAGEN[reiter] || PM_FRAGEN.Allgemein : [...teamfragen(daten, reiter), ...FRAGEN_JE_REITER[reiter]]).map((f) => el('div', { klasse: 'fragenzeile' }, el('span', {}, f), knopf(T('kopieren'), () => tun.kopiere(f + '\n\n' + T('schutzsatz-frage')), 'ki', { sperre: !frei && { grund: T('sperr-ohne-ki'), ausweg: [T('aktivieren'), () => tun.kiFeld('fragen', true)] }, 'aria-label': T('kopieren-2', f) }))));
}

export const PRUEFTITEL = () => T('vorgaben-von-einer-ki');
export const altePruefantwort = (nummer, zustand, tun, waehle) => { const s = uebergabestand(zustand, 'pruefung'); return alteAntwortKarte({ schluessel: 'pruefung', woher: T('runde-n', nummer), datei: fuerKi(zustand, 'pruefung', () => dateiname('ANTWORT.md')), wo: s.ordner ? s.ordner + (s.unter ? '/' + s.unter : '') : '', start: 'A_Auftrag.md', waehle }, zustand, tun); };
const NEUER_VERSUCH = () => T('gib-antwort-noch-einmal');

// Das Feld für die Antwort. Nach dem Einfügen steht gleich da, was erkannt wurde. Der Knopf liest das Feld immer selbst noch einmal.
export function antwortschritt(p, zustand, tun) {
  const d = p.daten;
  const fehlt = uebergabestand(zustand, 'pruefung').nachfordern ? ohneKiAntwort(d) : [];
  const offen = vorgabenListe(d).filter((x) => fehlt.includes(x.eintrag)).map((x) => ({ nummer: x.vorgabe.nummer, titel: x.eintrag.titel }));
  const ergebnis = el('div', { klasse: 'stapel', id: 'deutung' });
  const feld = el('textarea', { klasse: 'antwortfeld', id: 'antwortfeld', 'aria-label': T('antwort-der-ki'), placeholder: T('hier-hineinklicken'), beiInput: () => { lies(); deute(); } });
  feld.value = zustand.roh;
  const lies = () => { if (zustand.roh !== feld.value) Object.assign(zustand, { roh: feld.value, zuordnung: {} }); };
  const los = knopf(T('einfuegen-und-weiter'), () => {
    lies();
    const a = deute(true);
    if (!a) { if (!zustand.roh.trim()) feld.focus(); return; }
    zustand.roh = ohneEigenenPrompt(zustand.roh).text;
    if (a.frei.length) { tun.ordneZu(true); return; }
    tun.verteile(a);
  }, 'blau hoch', { id: 'verteilen' });
  const zeige = (erkannt, ...x) => ergebnis.replaceChildren(...x);
  // Von selbst weiter geht es nur, wenn nichts fehlt und nichts zu warnen ist.
  const weiter = () => { const a = deute(); if (a && ohneWarnung(a)) los.click(); };

  // Die KI hat zu einem Punkt etwas geschrieben, ein neuer Text ist aber nicht zu finden. Der Punkt bleibt, wie er ist, und das steht da.
  const ohneText = (a) => a.punkte.filter((w) => w.ohneText);
  // Punkte ohne Antwort, mit dem Satz, der sie bei der KI nachfordert
  function fehlendePunkte(liste, titel = null) {
    const satz = fuerKi(zustand, 'pruefung', () => T('punkte-nachfordern', liste.map((x) => nummerText(x.nummer) + ' ' + W(x.titel)).join(', ')));
    const namen = liste.map((x) => W(x.titel)).join(', ');
    return el('div', { klasse: 'karte offenkarte', id: titel ? 'textefehlen' : 'punktefehlen', tabindex: '-1' }, el('b', {}, titel ? titel(namen) : liste.length === 1 ? T('punkte-fehlen-1', namen) : T('punkte-fehlen-n', liste.length, namen)), el('p', {}, T('punkte-fehlen-satz')), el('div', { klasse: 'kisatz' }, el('p', {}, satz), knopf(T('satz-kopieren'), () => tun.kopiere(satz), 'rahmen', { 'aria-label': T('satz-fuer-die-ki-kopieren') })));
  }

  // Liefert, was erkannt wurde, sonst null.
  function deute(gedrueckt = false) {
    if (!zustand.roh.trim()) { zeige(false, ...(gedrueckt ? [feldLeer()] : []), ...(offen.length ? [fehlendePunkte(offen)] : [])); return null; }
    const { eigener, text } = ohneEigenenPrompt(zustand.roh);
    if (eigener) { zeige(false, eigenerPrompt()); return null; }
    const a = deuteAntwort(d, text, zustand.zuordnung);
    const alt = alteAntwortrunde(d, a, text);
    if (alt) { zeige(false, altePruefantwort(alt, zustand, tun, () => tun.antwortdatei())); return null; }
    const fragen = a.punkte.reduce((n, w) => n + w.fragen.length, 0) + a.allgemein.length + a.widersprueche.length;
    if (!a.erkannt) { zeige(false, passtNicht(T('keine-antwort-im-format'), fuerKi(zustand, 'pruefung', NEUER_VERSUCH), tun)); return null; }
    zeige(!a.frei.length,
      el('p', { role: 'status' }, el('b', {}, T('antwort-erkannt')), erkannteZahlen([a.neu, mehrzahl(a.neu, T('vorschlag'), T('vorschlaege'))], [fragen, mehrzahl(fragen, T('frage'), T('fragen'))]), ' ', T('noch-ist-nichts-uebernommen')),
      ...(a.pruefung ? [] : [el('p', { klasse: 'achtungzeile' + (a.nummer ? ' tunrand' : '') }, symbol('warnung', 22), a.nummer ? T('diese-antwort-gehoert-zu-2', a.nummer) : T('in-der-antwort-steht-nicht'))]),
      ...(a.ende ? [] : [el('p', { klasse: 'achtungzeile tunrand' }, symbol('warnung', 22), T('was-da-ist-kannst-du', a.weiter ? T('die-ki-kuendigt-eine') : T('die-schlusszeile-fehlt')))]),
      ...(a.fehlend.length ? [fehlendePunkte(a.fehlend)] : []),
      ...(ohneText(a).length ? [fehlendePunkte(ohneText(a), (namen) => T('geaendert-ohne-text', namen))] : []),
      ...(a.bericht ? [el('details', {}, el('summary', {}, T('was-die-ki-zu-den')), el('p', { klasse: 'fliess' }, a.bericht))] : []),
      ...(a.frei.length ? [el('p', { klasse: 'neben' }, a.frei.length === 1 ? T('ordne-zuerst-die-unklare') : T('ordne-zuerst-die-unklaren', a.frei.length))] : []));
    return a;
  }
  deute();
  return antwortkasten({ schluessel: 'pruefung', feld, ergebnis, los, waehle: tun.antwortdatei, weiter }, zustand, tun);
}

function auswahlzeile(p, zustand, tun) {
  const d = p.daten;
  const ab = zustand.abgewaehlt;
  const punkte = vorgabenListe(d);
  const dabei = punkte.filter((x) => !ab.has(x.eintrag.eintrag_id)).length;
  const plan = anhangsplan(d, ab);
  const info = ({ eintrag, vorgabe }) => {
    const id = eintrag.eintrag_id;
    if (ab.has(id)) return T('abgewaehlt-bleibt-hier');
    const namen = plan.filter((x) => x.id === id).map((x) => x.name);
    const beispiel = d.BAUSTEIN.some((b) => b.eintrag_id === id && b.typ === 'skizze' && b.ist_beispiel);
    if (!hatInhalt(d, id)) return vorgabe.uebersprungen_am ? T('uebersprungen-die-ki') : T('leer-wird-als-luecke');
    return [textVon(d, id) ? 'Text' : '', ...namen].filter(Boolean).join(T('und-3')) + (beispiel ? T('die-beispielskizze-bleibt') : '') || T('nur-links');
  };
  return el('section', { klasse: 'karte auswahlkarte', 'aria-label': T('was-mitgeht') }, el('div', { klasse: 'reihe' }, el('span', { klasse: 'luecke', id: 'gehtmit' }, dabei === punkte.length ? T('alle-punkte-gehen-mit', punkte.length) : T('von-punkten-gehen-mit', dabei, punkte.length)), knopf(zustand.auswahlOffen ? T('auswahl-schliessen') : T('auswahl-aendern'), tun.auswahlUm, '', { id: 'auswahlum', 'aria-expanded': String(!!zustand.auswahlOffen) })),
    zustand.auswahlOffen ? el('div', { klasse: 'pruefliste' }, punkte.map((x) => {
      const id = x.eintrag.eintrag_id;
      return el('label', {}, el('input', { type: 'checkbox', id: 'dabei-' + id, checked: !ab.has(id), beiChange: () => tun.waehleAb(id) }), el('span', { klasse: 'nr' }, nummerText(x.vorgabe.nummer)), el('b', {}, N(x.eintrag)), el('span', { klasse: 'neben' }, info(x)));
    })) : null);
}

// Eine Stelle nach der anderen. Danach wird die Antwort von selbst eingelesen.
function ansichtZuordnen(d, a, zustand, tun) {
  const f = a.frei[0];
  const setze = (wert) => {
    const zuordnung = { ...zustand.zuordnung, [f.n]: wert };
    const neu = deuteAntwort(d, zustand.roh, zuordnung);
    if (neu.frei.length) return tun.ordneZu(true, zuordnung);
    zustand.zuordnung = zuordnung;
    return tun.verteile(neu);
  };
  const vorn = f.hinter ?? (f.ziele[0] || a.punkte[0]).k;
  const wahl = el('select', { id: 'zupunkt' }, a.punkte.map((p) => el('option', { value: p.k, selected: p.k === vorn }, W(p.titel))));
  return [el('div', { klasse: 'seitenkopf' }, el('h1', { id: 'punkttitel', tabindex: '-1' }, a.frei.length === 1 ? T('eine-stelle-nicht-klar') : T('n-stellen-nicht-klar', a.frei.length)), el('p', { klasse: 'neben' }, T('alles-andere-ist-schon'))), kiHinweis(),
    el('section', { klasse: 'karte offenstelle', id: 'zuordnen', 'aria-label': T('nicht-sicher-zuzuordnen') }, el('b', { klasse: 'stellenart' }, T('nicht-sicher-zuzuordnen')),
      el('h2', {}, f.doppelt ? T('kommt-zweimal-vor', f.kopf) : f.fortsetzung ? T('fortsetzung-ohne') : f.kopf || T('ohne-titel')),
      el('div', { klasse: 'hellfeld fliess' }, [f.text, ...f.fragen, f.grund].filter(Boolean).join('\n') || T('ohne-text')),
      el('label', { klasse: 'feld' }, el('b', {}, T('zu-welchem-punkt')), wahl),
      el('div', { klasse: 'reihe eng' }, knopf(T('an-diesen-punkt'), () => { const k = Number(wahl.value); setze(f.ziele.some((z) => z.k === k) ? k : { an: k }); }, 'blau hoch', { id: 'anhaengen' }),
        f.doppelt ? knopf(T('ersetzt', W(a.titel[f.hinter])), () => setze({ statt: f.hinter }), 'hoch', { id: 'ersetzen' }) : null, knopf(T('zu-keinem-weglassen'), () => setze('weg'), 'hoch', { id: 'weglassen' }))),
    el('div', {}, knopf('← ' + T('zurueck'), () => tun.ordneZu(false, {}), 'hoch', { id: 'zuordnenzurueck' }))];
}

export function ansichtPruefung(p, zustand, tun) {
  const d = p.daten;
  if (zustand.zuordnen && zustand.roh.trim()) { const a = deuteAntwort(d, ohneEigenenPrompt(zustand.roh).text, zustand.zuordnung); if (a.erkannt && a.frei.length) return ansichtZuordnen(d, a, zustand, tun); }
  const dabei = vorgabenListe(d).filter((x) => !zustand.abgewaehlt.has(x.eintrag.eintrag_id)).length;
  const letzter = vorgabenListe(d).at(-1);
  return [el('h1', { id: 'punkttitel', tabindex: '-1' }, PRUEFTITEL()),
    kiTor(d, 'pruefung', PRUEFTITEL(), tun, uebergabe({ schluessel: 'pruefung', was: T('darin-stehen-dein-auftrag'), start: 'A_Auftrag.md', gib: tun.gibAus, zu: !dabei && { grund: T('kein-punkt-gewaehlt'), ausweg: [T('jetzt-auswaehlen'), () => { zustand.mehrHolen = true; zustand.auswahlOffen = false; tun.auswahlUm(); zumKasten('.auswahlkarte input'); }] }, bekommst: T('zurueck-pruefung'),
      einstellen: auswahlzeile(p, zustand, tun), zurueck: letzter ? () => tun.zuOrt(letzter.eintrag.eintrag_id) : null, danach: { inhalt: antwortschritt(p, zustand, tun) } }, zustand, tun))].flat(3).filter(Boolean);
}
