// Laufende Sicherung im Browser (IndexedDB). Jeder Schreibvorgang gelingt ganz oder gar nicht.
import { T } from '../logik/sprache.mjs';
import { neueKennung } from '../logik/projekt.mjs';

export class FremderStand extends Error {
  constructor() {
    super(T('das-projekt-wurde-in-einem'));
    this.name = 'FremderStand';
  }
}

// Fassung 2 kennt verschlüsselte Projekte. Der Aufbau ist derselbe, vorhandene Projekte bleiben, wie sie sind.
// Fassung 3 kennt Projekte im Dateiformat 3, Fassung 4 im Dateiformat 4 und so weiter.
// Eine ältere App könnte damit nicht umgehen. So bekommt sie vom Browser eine klare Absage, statt die Daten zu beschädigen.
// Wer das Dateiformat ändert, erhöht auch diese Zahl. Ein Test prüft, dass beide gleich sind.
export const SPEICHERFASSUNG = 14;

export class BrowserSicherung {
  constructor(name = 'projekt-cockpit') {
    this.name = name;
    this.db = null;
  }

  async verbinde() {
    if (this.db) return this.db;
    if (typeof indexedDB === 'undefined') throw new Error(T('dieser-browser-bietet'));
    this.db = await new Promise((gut, schlecht) => {
      const a = indexedDB.open(this.name, SPEICHERFASSUNG);
      a.onupgradeneeded = (e) => {
        if (e.oldVersion > 0) return;
        a.result.createObjectStore('projekte', { keyPath: 'id' });
        a.result.createObjectStore('anhaenge');
      };
      a.onsuccess = () => gut(a.result);
      a.onerror = () => schlecht(a.error || new Error(T('der-browserspeicher-laesst')));
      a.onblocked = () => schlecht(new Error(T('der-browserspeicher-ist-2')));
    });
    this.db.onclose = () => { this.db = null; };
    this.db.onversionchange = () => { this.db.close(); this.db = null; };
    return this.db;
  }

  // tu(projekte, anhaenge, setze) stellt die Anfragen, setze(x) legt das Ergebnis fest.
  async vorgang(art, tu) {
    let db = await this.verbinde();
    let tx;
    const neu = () => db.transaction(['projekte', 'anhaenge'], art, art === 'readwrite' ? { durability: 'strict' } : undefined);
    try { tx = neu(); } catch {
      // Die Verbindung wurde vom Browser geschlossen, zum Beispiel nach dem Löschen der Browserdaten.
      this.db = null;
      db = await this.verbinde();
      tx = neu();
    }
    return new Promise((gut, schlecht) => {
      let ergebnis;
      let grund = null;
      tx.oncomplete = () => gut(ergebnis);
      tx.onabort = () => schlecht(grund || tx.error || new Error(T('der-browser-hat-das')));
      const sicher = (f) => (...x) => {
        try { return f(...x); } catch (e) { grund = e; tx.abort(); return undefined; }
      };
      sicher(tu)(tx.objectStore('projekte'), tx.objectStore('anhaenge'), (x) => { ergebnis = x; }, sicher);
    });
  }

  liste() {
    return this.vorgang('readonly', (projekte, anhaenge, setze) => {
      const a = projekte.getAll();
      a.onsuccess = () => setze(a.result);
    });
  }

  revision(id) {
    return this.vorgang('readonly', (projekte, anhaenge, setze) => {
      const a = projekte.get(id);
      a.onsuccess = () => setze(a.result ? a.result.revision : null);
    });
  }

  lies(id) {
    return this.vorgang('readonly', (projekte, anhaenge, setze) => {
      const a = projekte.get(id);
      const inhalte = new Map();
      a.onsuccess = () => setze(a.result ? { satz: a.result, anhaenge: inhalte } : null);
      const z = anhaenge.openCursor(IDBKeyRange.bound([id], [id, []]));
      z.onsuccess = () => {
        if (!z.result) return;
        inhalte.set(z.result.key[1], z.result.value);
        z.result.continue();
      };
    });
  }

  // Schreibt nur, wenn seit dem Lesen niemand anderes geschrieben hat.
  schreibe(id, revision, baue) {
    const neueRevision = neueKennung();
    return this.vorgang('readwrite', (projekte, anhaenge, setze, sicher) => {
      const a = projekte.get(id);
      a.onsuccess = sicher(() => {
        if (a.result && a.result.revision !== revision) throw new FremderStand();
        const { satz, neu, weg } = baue(!a.result);
        projekte.put({ ...satz, revision: neueRevision });
        for (const [k, inhalt] of neu) anhaenge.put(inhalt, [id, k]);
        for (const k of weg) anhaenge.delete([id, k]);
        setze(neueRevision);
      });
    });
  }

  loesche(id) {
    return this.vorgang('readwrite', (projekte, anhaenge) => {
      anhaenge.delete(IDBKeyRange.bound([id], [id, []]));
      projekte.delete(id);
    });
  }

  // erwartet: Ist etwas anderes gesichert als diese Fassung, wird nichts ersetzt.
  ersetze(satz, inhalte, erwartet) {
    const revision = neueKennung();
    return this.vorgang('readwrite', (projekte, anhaenge, setze, sicher) => {
      const a = projekte.get(satz.id);
      a.onsuccess = sicher(() => {
        if (erwartet && a.result && a.result.revision !== erwartet) throw new FremderStand();
        anhaenge.delete(IDBKeyRange.bound([satz.id], [satz.id, []]));
        projekte.put({ ...satz, revision });
        for (const [k, inhalt] of inhalte) anhaenge.put(inhalt, [satz.id, k]);
        setze({ ...satz, revision });
      });
    });
  }
}

// Ersatz, wenn der Browser keinen Speicher anbietet. Hält nur, solange das Fenster offen ist.
export class RamSicherung {
  constructor() {
    this.projekte = new Map();
  }

  async liste() {
    return [...this.projekte.values()].map((x) => structuredClone(x.satz));
  }

  async revision(id) {
    return this.projekte.has(id) ? this.projekte.get(id).satz.revision : null;
  }

  async lies(id) {
    const x = this.projekte.get(id);
    return x ? { satz: structuredClone(x.satz), anhaenge: new Map(x.anhaenge) } : null;
  }

  async schreibe(id, revision, baue) {
    const da = this.projekte.get(id);
    if (da && da.satz.revision !== revision) throw new FremderStand();
    const { satz, neu, weg } = baue(!da);
    const x = { satz: structuredClone({ ...satz, revision: neueKennung() }), anhaenge: new Map(da ? da.anhaenge : []) };
    for (const [k, inhalt] of neu) x.anhaenge.set(k, inhalt);
    for (const k of weg) x.anhaenge.delete(k);
    this.projekte.set(id, x);
    return x.satz.revision;
  }

  async loesche(id) {
    this.projekte.delete(id);
  }

  async ersetze(satz, inhalte, erwartet) {
    const da = this.projekte.get(satz.id);
    if (erwartet && da && da.satz.revision !== erwartet) throw new FremderStand();
    const neu = { ...satz, revision: neueKennung() };
    this.projekte.set(satz.id, { satz: structuredClone(neu), anhaenge: new Map(inhalte) });
    return neu;
  }
}
