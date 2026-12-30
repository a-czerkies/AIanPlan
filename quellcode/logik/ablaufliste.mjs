// Der Ablauf des offenen Projekts als kurze Liste für den Rand: wer was tut, was erledigt ist und wo der Nutzer gerade ist. Reine Logik.
// Wo man ist, bestimmt allein der nächste Schritt aus weg.mjs. So passt beides immer zusammen.
import { T } from './sprache.mjs';
import { eintragMit, eintraegeVon, zusatzMit } from './eintraege.mjs';
import { entwurfslage, etappenVon, etappenWort, istFrei, naechsteEtappe, rundenVon, schnellEtappen, schnellgruppe } from './plan.mjs';
import { gesammelte } from './rueckgabe.mjs';
import { nurNochAenderungen } from './schleife.mjs';
import { artVon } from './team.mjs';
import { offeneVorschlaege, wartendePm } from './pmweg.mjs';
import { istPm } from './projekt.mjs';
import { ENTWUERFE, PRUEFEN, istUebersprungen, naechsterSchritt, offenePunkte } from './weg.mjs';

// Zu welchem Schritt der Liste der nächste Schritt gehört
function randstelleVon(daten, n) {
  const z = n.id && eintragMit(daten, n.id) ? zusatzMit(daten, n.id) : {};
  const ki = daten.PROJEKT[0].mit_ki !== false;
  if (n.fertig) return 'fertig';
  if (n.ziel === 'schleife') {
    if (n.schritt === 'antwort') return n.nachgebessert ? 'nachbessern' : 'bauen';
    return { ausgabe: 'ausgabe', prompt: 'bauen', sammelantwort: 'wuensche', sammeln: 'wuensche', meldungen: 'bericht', testen: 'testen', rueckgabe: 'zurueck', abnehmen: 'abnehmen' }[n.schritt];
  }
  if (n.ziel === 'antwort') return { pruefung: 'pruefen', entwurf: 'zeichnen', plan: 'planen' }[n.id];
  if (n.ziel === 'entwuerfe') return ki && entwurfslage(daten).mit.length ? 'bestaetigen' : 'zeichnen';
  if (n.ziel === 'plan') return etappenVon(daten).length && !n.fragen ? 'freigeben' : 'planen';
  if (n.ziel === 'etappe') return z.gebaut_am ? 'abnehmen' : 'bauen';
  return { punkt: 'beschreiben', pruefung: 'pruefen', durchgang: 'durchgehen', ausgabe: 'ausgabe', gebaut: 'bauen', etappegebaut: 'bauen', beheben: 'zurueck', tests: 'testen', abnehmen: 'ganz' }[n.ziel] || 'wuensche';
}

// Welche Etappe die Schritte in der Mitte nennen
function randetappe(daten) {
  if (schnellgruppe(daten).length > 1 || schnellEtappen(daten).length > 1) return T('rand-alle-etappen');
  const e = naechsteEtappe(daten);
  return e ? etappenWort(daten, e) : T('rand-etappe');
}

function randschritteVon(daten, hier) {
  const ki = daten.PROJEKT[0].mit_ki !== false;
  const haupt = artVon(daten) === 'haupt';
  const teil = artVon(daten) === 'teil';
  const ohnePlan = !etappenVon(daten).length && istUebersprungen(daten, 'Planen');
  const e = randetappe(daten);
  const wuensche = hier === 'wuensche' || gesammelte(daten).length > 0;
  const mitte = ohnePlan ? [ki ? ['bauen', 'ki', T('rand-anwendung-bauen')] : ['bauen', 'du', T('rand-selbst-umsetzen')]]
    : ki ? [['bauen', 'ki', T('rand-bauen', e)], ['bericht', 'du', T('abl-bericht-durchgehen')], ['testen', 'du', T('abl-selbst-testen')], ['zurueck', 'app', T('abl-alles-zurueckgeben'), T('rand-nur-wenn')], ['nachbessern', 'ki', T('abl-nachbessern'), T('rand-dann-testen')], ['abnehmen', 'du', T('rand-abnehmen', e)]]
      : [['bauen', 'du', T('rand-umsetzen', e)], ['testen', 'du', T('abl-selbst-testen')], ['zurueck', 'du', T('rand-fehler-beheben'), T('rand-nur-wenn')], ['abnehmen', 'du', T('rand-abnehmen', e)]];
  return [['beschreiben', 'du', haupt ? T('abl-vorgaben-abstimmen') : T('rand-vorgaben-beschreiben')],
    ...(ki ? [['pruefen', 'ki', T('abl-vorgaben-pruefen')], ['durchgehen', 'du', T('rand-vorschlaege-durchgehen')], ['zeichnen', 'ki', T('rand-entwuerfe-zeichnen')], ['bestaetigen', 'du', T('abl-entwuerfe-bestaetigen')], ['planen', 'ki', T('rand-plan-vorschlagen')]] : [/* Wer die KI ausschaltet, hat ihre letzten Vorschläge vielleicht noch vor sich. */ ...(hier === 'durchgehen' ? [['durchgehen', 'du', T('rand-vorschlaege-durchgehen')]] : []), ['zeichnen', 'du', T('abl-entwuerfe-machen')], ['planen', 'du', T('abl-etappen-festlegen')]]),
    ohnePlan ? null : ['freigeben', 'du', T('abl-plan-freigeben')], ki ? ['ausgabe', 'app', T('abl-gesamtausgabe-holen')] : null, ...mitte,
    wuensche ? ['wuensche', 'du', T('rand-wuensche-durchgehen')] : null,
    haupt ? ['teile', 'du', T('rand-teile-bauen'), T('rand-teile-bauen-satz')] : null, haupt ? ['zusammen', 'du', T('abl-zusammenfuehren'), T('abl-ein-teil-nach-dem-anderen')] : null,
    ['ganz', 'du', T('abl-projekt-abnehmen')], teil ? ['weiter', 'du', T('abl-teil-weitergeben'), T('rand-teil-weiter-satz')] : null].filter(Boolean);
}

// „Projektmanagement“: Erst die Schritte bis zum Plan, danach das, was sich bis zum Abschluss wiederholt.
function pmRand(daten, n) {
  const ki = daten.PROJEKT[0].mit_ki !== false;
  const hier = n.ziel === 'gefunden' ? (offeneVorschlaege(daten, 'stand').length ? 'gefunden' : 'abgleich') : n.ziel === 'pmetappe' ? (n.zuende ? 'etappezu' : 'umsetzen')
    : { punkt: 'beschreiben', standholen: 'stand', pmplan: wartendePm(daten) ? 'planda' : 'plan', plan: 'plan', ergebnisse: 'ergebnisse', abgleich: 'abgleich', abschluss: 'abschluss' }[n.ziel] || 'umsetzen';
  const immer = { umsetzen: '', ergebnisse: T('abl-pm-nach-jedem-termin'), abgleich: T('abl-pm-mit-neuen-mails'), bericht: T('rand-pm-bericht-satz'), etappezu: T('rand-pm-etappezu-satz') };
  const alle = [['beschreiben', 'du', T('rand-vorgaben-beschreiben')], ...(ki ? [['stand', 'ki', T('abl-pm-unterlagen-lesen')], ['gefunden', 'du', T('gefundenes-durchgehen')], ['plan', 'ki', T('rand-plan-vorschlagen')], ['planda', 'du', T('rand-pm-plan-ansehen')]] : [['plan', 'du', T('abl-etappen-festlegen')]]),
    ['umsetzen', 'du', T('rand-pm-umsetzen')], ['ergebnisse', 'du', T('ergebnisse-festhalten')], ...(ki ? [['abgleich', 'ki', T('neues-abgleichen')], ['bericht', 'ki', T('abl-bericht-schreiben')]] : []), ['etappezu', 'du', T('etappe-abschliessen')], ['abschluss', 'du', T('projekt-abschliessen')]];
  const platz = alle.findIndex(([id]) => id === hier);
  // Nie getan: ohne Unterlagen angefangen oder den Plan selbst gemacht
  const fehlt = { beschreiben: offenePunkte(daten).length > 0, stand: !daten.ABGLEICH.some((a) => a.art === 'stand' && a.eingelesen_am) };
  fehlt.gefunden = fehlt.stand;
  if (ki) { fehlt.plan = !daten.RUNDE.some((r) => r.art === 'plan' && r.ausgegeben_am); fehlt.planda = fehlt.plan; }
  const nochmal = (id) => id in immer && hier !== 'abschluss';
  return { fertig: false, hier, schritte: alle.map(([id, wer, titel], i) => {
    const stand = i === platz ? 'jetzt' : i > platz || nochmal(id) ? 'offen' : id === 'bericht' ? (daten.BERICHT.length ? 'fertig' : 'weg') : !fehlt[id] ? 'fertig' : id === 'beschreiben' ? 'offen' : 'weg';
    return { id, wer, titel, stand, satz: stand === 'jetzt' ? (n.titel === titel ? T('rand-hier-weiter') : n.titel) : stand === 'offen' ? immer[id] || '' : '' };
  }) };
}

// Was am Rand steht: { wer: du, ki oder app, titel, satz, stand: fertig, weg, jetzt oder offen }. worauf: wie bei naechsterSchritt
export function ablaufliste(daten, worauf = '') {
  const n = naechsterSchritt(daten, worauf);
  if (istPm(daten)) return pmRand(daten, n);
  const hier = randstelleVon(daten, n);
  const ki = daten.PROJEKT[0].mit_ki !== false;
  if (hier === 'fertig') return { fertig: true, hier, schritte: [{ id: 'fertig', wer: 'du', titel: n.titel, satz: '', stand: 'jetzt' },
    ...(ki ? [['du', T('abl-aenderung-eintragen')], ['app', T('rand-der-ki-geben')], ['ki', T('rand-aenderung-einbauen')], ['du', T('abl-antwort-einfuegen')], ['du', T('abl-selbst-testen')], ['du', T('rand-verbesserungen-abnehmen')]]
      : [['du', T('abl-aenderung-eintragen')], ['du', T('rand-selbst-aendern')], ['du', T('abl-selbst-testen')]]).map(([wer, titel], i) => ({ id: 'weiter-' + i, wer, titel, satz: '', stand: 'offen' }))] };
  // Am fertigen Projekt geht es nur noch um eine Änderung. Dann ist es der kurze Weg, ohne „Projekt abnehmen“ am Ende.
  const schluss = nurNochAenderungen(daten);
  const stelle = schluss ? (ki ? { wuensche: 'geben', bauen: n.schritt === 'antwort' ? 'einbauen' : 'geben', bericht: 'einfuegen', testen: 'testen', zurueck: 'geben', nachbessern: 'einbauen', abnehmen: 'annehmen' } : { wuensche: 'aendern', bauen: 'aendern', testen: 'testen', zurueck: 'aendern', abnehmen: 'annehmen' })[hier] : null;
  if (stelle) {
    const kurz = [['eintragen', 'du', T('abl-aenderung-eintragen')], ...(ki ? [['geben', 'app', T('rand-der-ki-geben')], ['einbauen', 'ki', T('rand-aenderung-einbauen')], ['einfuegen', 'du', T('abl-antwort-einfuegen')]] : [['aendern', 'du', T('rand-selbst-aendern')]]), ['testen', 'du', T('abl-selbst-testen')], ...(ki || naechsteEtappe(daten) ? [['annehmen', 'du', T('rand-verbesserungen-abnehmen')]] : [])];
    const da = kurz.findIndex(([id]) => id === stelle);
    return { fertig: false, hier, kurz: true, schritte: kurz.map(([id, wer, titel], i) => ({ id, wer, titel, stand: i < da ? 'fertig' : i === da ? 'jetzt' : 'offen', satz: i !== da ? '' : n.titel === titel ? T('rand-hier-weiter') : n.titel })) };
  }
  const alle = randschritteVon(daten, hier);
  const platz = alle.findIndex(([id]) => id === hier);
  const geprueft = daten.PRUEFUNG.some((x) => x.eingespielt_am) || daten.RUECKFRAGE.length > 0;
  const mitBildern = eintraegeVon(daten, 'ansicht').length > 0;
  const nachgebessert = etappenVon(daten).some((e) => rundenVon(daten, e.eintrag_id).length > 1);
  // Vorbei, aber nie getan: übersprungen oder nicht nötig gewesen
  const fehlt = { beschreiben: offenePunkte(daten).length > 0, pruefen: !geprueft, durchgehen: !geprueft, zeichnen: !mitBildern, bestaetigen: !mitBildern, planen: !etappenVon(daten).length, freigeben: !istFrei(daten), zurueck: !nachgebessert, nachbessern: !nachgebessert };
  const wort = { pruefen: PRUEFEN, zeichnen: ENTWUERFE, planen: 'Planen' };
  const nieVorbei = ['teile', 'zusammen'];
  return { fertig: false, hier, schritte: alle.map(([id, wer, titel, satz = ''], i) => {
    const stand = i === platz ? 'jetzt' : i > platz || nieVorbei.includes(id) ? (id === 'ganz' && schluss ? 'fertig' : 'offen') : !fehlt[id] ? 'fertig' : id === 'beschreiben' ? 'offen' : 'weg';
    return { id, wer, titel, stand, satz: stand === 'jetzt' ? (n.titel === titel ? T('rand-hier-weiter') : n.titel) : stand === 'weg' ? (wort[id] && istUebersprungen(daten, wort[id]) ? T('rand-uebersprungen') : '') : stand === 'fertig' ? '' : satz };
  }) };
}
