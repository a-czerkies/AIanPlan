// Priorität, Sortieren und Filtern für „Aufgaben“ und „Änderungen“. Reine Logik, beide Reiter benutzen dasselbe.
import { T, jeSprache } from './sprache.mjs';
import { eintraegeVon, istAbgeschlossen, istVerworfen, zusatzMit } from './eintraege.mjs';
import { heuteTag } from './heute.mjs';

export const PRIORITAETEN = jeSprache(() => ({
  blocker: { name: T('blocker'), text: T('es-geht-nicht-weiter-bis') },
  kritisch: { name: T('kritisch'), text: T('es-droht-schaden-zum') },
  hoch: { name: T('hoch'), text: T('wichtig-kommt-als') },
  mittel: { name: T('mittel'), text: T('der-normale-fall') },
  niedrig: { name: T('niedrig'), text: T('kann-warten') },
}));
export const prioritaetName = (wert) => (Object.hasOwn(PRIORITAETEN, wert || '') ? PRIORITAETEN[wert].name : '');

const TAGMUSTER = /^\d{4}-\d\d-\d\d$/;
// Der Tag, an dem ein Eintrag angelegt wurde, nach der Uhr dieses Rechners
const angelegtTag = (e) => { const t = new Date(e.angelegt_am || NaN); return Number.isNaN(t.getTime()) ? '' : heuteTag(t); };
const faelligTag = (daten, e) => { const t = zusatzMit(daten, e.eintrag_id).faellig_am; return TAGMUSTER.test(t || '') ? t : ''; };

// ---------- Sortieren ----------

export const SORTIERUNGEN = jeSprache(() => ({
  angelegt: { name: T('angelegt'), worte: [T('aelteste-zuerst'), T('neueste-zuerst')] },
  faellig: { name: T('faellig'), worte: [T('frueheste-zuerst'), T('spaeteste-zuerst')] },
  prioritaet: { name: T('prioritaet'), worte: [T('wichtigste-zuerst'), T('unwichtigste-zuerst')] },
}));
export const OHNE_SORTIERUNG = { nach: '', um: false };

// Was im Browser gemerkt war, kann beschädigt sein.
export const pruefeSortierung = (x) => (x && Object.hasOwn(SORTIERUNGEN, x.nach) ? { nach: x.nach, um: x.um === true } : { ...OHNE_SORTIERUNG });
export const naechsteSortierung = (jetzt, nach) => ({ nach, um: jetzt.nach === nach && !jetzt.um });

export function sortierText({ nach, um }) {
  if (!SORTIERUNGEN[nach]) return T('in-der-reihenfolge-der');
  const { name, worte } = SORTIERUNGEN[nach];
  return T('noch-ein-klick-auf-dreht', worte[um ? 1 : 0], name, worte[um ? 0 : 1]);
}

const sortierwert = {
  angelegt: (daten, e) => { const t = Date.parse(e.angelegt_am || ''); return Number.isNaN(t) ? null : t; },
  faellig: (daten, e) => { const t = faelligTag(daten, e); return t ? Date.parse(t) : null; },
  prioritaet: (daten, e) => { const i = Object.keys(PRIORITAETEN).indexOf(zusatzMit(daten, e.eintrag_id).prioritaet); return i < 0 ? null : i; },
};

// Ohne Datum oder Priorität steht ein Eintrag immer am Ende. Bei Gleichstand gilt die Reihenfolge der Liste.
export function sortiere(daten, liste, { nach, um }) {
  if (!sortierwert[nach]) return liste;
  return liste.map((e, i) => ({ e, i, w: sortierwert[nach](daten, e) })).sort((a, b) => (a.w === null) - (b.w === null) || (a.w === null ? 0 : (a.w - b.w) * (um ? -1 : 1)) || a.i - b.i).map((x) => x.e);
}

// ---------- Filtern ----------

// Bei „Änderungen“ gibt es drei Abschnitte statt der einzelnen Status. „Offen“ heißt: noch nicht fertig, auch wenn sie in Arbeit ist.
// Erledigtes liegt meist schon im Archiv und zählt hier trotzdem mit. Bei den anderen Reitern ist der Abschnitt der Status.
export const AENDERUNGSFILTER = ['offen', 'erledigt', 'verworfen'];
export const abschnittVon = (daten, e) => (e.art !== 'aenderung' ? e.status_id : istVerworfen(daten, e) ? 'verworfen' : istAbgeschlossen(daten, e) ? 'erledigt' : 'offen');
export const alleAenderungen = (daten) => [...eintraegeVon(daten, 'aenderung'), ...eintraegeVon(daten, 'aenderung', 'archiv').filter((e) => istAbgeschlossen(daten, e))];

export const SCHNELLWAHL = jeSprache(() => ({ ueberfaellig: T('ueberfaellig'), woche: T('diese-woche'), monat: T('dieser-monat'), ohne: T('ohne-datum') }));
export const leererFilter = () => ({ arten: [], prioritaeten: [], feld: 'faellig', von: '', bis: '', schnell: '' });

const plusTage = (tag, n) => { const [j, m, t] = tag.split('-').map(Number); return heuteTag(new Date(j, m - 1, t + n, 12)); };

// Der gewählte Zeitraum in Tagen. Schnellknöpfe rechnen immer vom heutigen Tag aus.
export function zeitraumVon(f, heute = heuteTag()) {
  if (f.schnell === 'ueberfaellig') return { von: '', bis: plusTage(heute, -1) };
  if (f.schnell === 'woche') {
    const [j, m, t] = heute.split('-').map(Number);
    const montag = plusTage(heute, -((new Date(j, m - 1, t, 12).getDay() + 6) % 7));
    return { von: montag, bis: plusTage(montag, 6) };
  }
  if (f.schnell === 'monat') { const [j, m] = heute.split('-').map(Number); return { von: heute.slice(0, 8) + '01', bis: heuteTag(new Date(j, m, 0, 12)) }; }
  return f.schnell ? { von: '', bis: '' } : { von: f.von, bis: f.bis };
}

export const filterFehler = (f) => (!f.schnell && f.von && f.bis && f.von > f.bis ? T('von-liegt-nach-bis-der') : '');
const hatZeitraum = (f) => !!(f.schnell || ((f.von || f.bis) && !filterFehler(f)));
export const filterZahl = (f) => ((f.arten || []).length ? 1 : 0) + (f.prioritaeten.length ? 1 : 0) + (hatZeitraum(f) ? 1 : 0);

// Nur bei Änderungen. Mehrere Arten gelten als „oder“.
export const FILTERARTEN = jeSprache(() => ({ fehler: T('fehler'), umbau: T('umbau'), wunsch: T('wunsch'), ohne: T('ohne-art') }));
export const mitArt = (f, wert) => ({ ...f, arten: Object.keys(FILTERARTEN).filter((x) => (f.arten || []).includes(x) !== (x === wert)) });
export const mitPrioritaet = (f, wert) => ({ ...f, prioritaeten: [...Object.keys(PRIORITAETEN), 'keine'].filter((x) => f.prioritaeten.includes(x) !== (x === wert)) });
// „Überfällig“ und „Ohne Datum“ gibt es nur bei „Fällig“, denn angelegt ist jeder Eintrag an einem Tag.
export const mitSchnellwahl = (f, wert) => ({ ...f, von: '', bis: '', schnell: f.schnell === wert ? '' : wert, feld: wert === 'ueberfaellig' || wert === 'ohne' ? 'faellig' : f.feld });
export const mitZeitfeld = (f, feld) => ({ ...f, feld, schnell: feld === 'angelegt' && (f.schnell === 'ueberfaellig' || f.schnell === 'ohne') ? '' : f.schnell });
export const mitTag = (f, seite, tag, heute = heuteTag()) => ({ ...f, ...zeitraumVon(f, heute), schnell: '', [seite]: tag });

export function passtZumFilter(daten, e, f, heute = heuteTag()) {
  if ((f.arten || []).length && e.art === 'aenderung' && !f.arten.includes(zusatzMit(daten, e.eintrag_id).klasse || 'ohne')) return false;
  if (f.prioritaeten.length && !f.prioritaeten.includes(zusatzMit(daten, e.eintrag_id).prioritaet || 'keine')) return false;
  if (!hatZeitraum(f)) return true;
  const tag = f.feld === 'angelegt' ? angelegtTag(e) : faelligTag(daten, e);
  if (f.schnell === 'ohne') return !tag;
  // Was erledigt ist, ist nicht mehr überfällig.
  if (f.schnell === 'ueberfaellig' && istAbgeschlossen(daten, e)) return false;
  const { von, bis } = zeitraumVon(f, heute);
  return !!tag && (!von || tag >= von) && (!bis || tag <= bis);
}

// Was von den Einträgen eines Status zu sehen ist. immer: Kennung eines gerade angelegten Eintrags, der nie verschwinden darf.
// Liefert { liste, alle, trotzdem }. trotzdem ist der Eintrag, der nur deshalb noch dasteht.
export function gezeigtVon(daten, eintraege, filter, sortierung, immer = null, heute = heuteTag()) {
  const passend = eintraege.filter((e) => passtZumFilter(daten, e, filter, heute));
  const trotzdem = eintraege.find((e) => e.eintrag_id === immer && !passend.includes(e)) || null;
  return { liste: sortiere(daten, eintraege.filter((e) => passend.includes(e) || e === trotzdem), sortierung), alle: eintraege.length, trotzdem };
}
