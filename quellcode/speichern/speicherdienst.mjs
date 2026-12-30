// Ablauf beim Speichern: laufend in die Sicherung im Browser, spätestens fünf Minuten nach der ersten offenen Änderung in die Projektdatei.
// Sofort in die Datei geht es beim Schließen des Projekts und immer, wenn speichereDatei oder raeumeAuf gerufen wird.
// Kennt weder Anzeige noch Browser. „sicherung“ und „ziele“ werden übergeben und lassen sich im Test ersetzen.
import { pruefeDaten } from '../logik/pruefen.mjs';
import { FORMAT_NR } from '../logik/datenmodell.mjs';
import { baueProjektdatei } from '../logik/projektdatei.mjs';
import { zeitstempel } from '../logik/projekt.mjs';
import { zeitwaechter } from '../logik/teilstand.mjs';

export const DATEI_MS = 5 * 60 * 1000;

// So lange wartet die App nach einem gescheiterten Versuch, bevor die nächste Eingabe einen neuen auslöst.
const PAUSE_MS = 5000;

// Steht für eine Datei, die es gibt, die wir aber nicht geschrieben haben. Verschwindet sie, wird sie wie jede andere gesucht.
const FREMDER_STAND = { geaendert: 0, groesse: -1 };
const gleicherStand = (a, b) => !!a && !!b && a.geaendert === b.geaendert && a.groesse === b.groesse;

// Format der letzten Projektdatei. Fehlt die Angabe, stammt der Stand aus einer Version vor 0.12.0. Ohne Datei gibt es nichts zu schützen.
export const dateiformatVon = (satz) => (satz.ziel || satz.gespeichertAm ? satz.dateiformat || 1 : FORMAT_NR);

const NICHTS = { ziele: [], formate: [], unklar: [] };

export class Speicherdienst {
  // baue(p) liefert die Bytes der Projektdatei, mit Passwort verschlüsselt. Alles aus p muss vor dem ersten Warten gelesen sein.
  // suche(p) nennt alle Dateien im gemerkten Ordner, die zu diesem Projekt gehören, siehe dateienVon in ordner.mjs.
  // gehalten(p): Der Nutzer sieht das Projekt nur an, weil jemand anderes es offen hat. Dann bleibt die Projektdatei unberührt.
  constructor({ sicherung, ziele, suche = async () => NICHTS, melde = () => {}, browserMs = 1000, dateiMs = DATEI_MS, baue = async (p) => baueProjektdatei(p.daten, p.anhaenge), gehalten = () => false }) {
    Object.assign(this, { sicherung, ziele, suche, melde, browserMs, dateiMs, baue, gehalten });
    // true, wenn der Browser gar keine Sicherung erlaubt und alles nur im Arbeitsspeicher liegt
    this.fluechtig = false;
    this.p = null;
    this.reihe = Promise.resolve();
    this.uhrBrowser = null;
    this.uhrDatei = null;
  }

  // satz: ein Projekt aus der Sicherung, siehe neuerSatz
  // ungesichert: Grund, warum dieser Stand noch nicht im Browser liegt
  oeffne(satz, anhaenge, ungesichert = '') {
    this.stoppe();
    this.p = {
      id: satz.id, daten: satz.daten, anhaenge, ziel: satz.ziel || null, stand: satz.stand || null,
      offen: new Map((satz.offen || []).map((k) => [k, 0])), nr: 0,
      gespeichertAm: satz.gespeichertAm || null, alsDownload: !!satz.alsDownload,
      dateiformat: dateiformatVon(satz), formatGefragt: !!satz.formatGefragt,
      bekannt: new Set(satz.bekannt || []), revision: satz.revision, gesichert: new Set(ungesichert ? [] : anhaenge.keys()),
      schmutzig: !!ungesichert, ersetzen: !!ungesichert, laeuft: false, versuch: 0, geloescht: false, fremd: false, grund: '', grundText: '', fehler: [], browserFehler: ungesichert,
      // Nach jeder Änderung: Die Zeit eines Teilprojekts geht nicht zurück, auch wenn jemand die Uhr zurückstellt.
      haltZeit: zeitwaechter(satz.daten),
    };
    this.melde();
    return this.p;
  }

  stoppe() {
    clearTimeout(this.uhrBrowser);
    clearTimeout(this.uhrDatei);
    this.uhrBrowser = this.uhrDatei = null;
  }

  // Solange der Nutzer nicht zugestimmt hat, bleibt eine Projektdatei im älteren Format unberührt. Hier prüfen alle Wege, die sie schreiben.
  altesFormat(p = this.p) { return !!p && p.dateiformat < FORMAT_NR; }

  // ja: Ab jetzt darf im neuen Format geschrieben werden. Sonst wird nur gemerkt, dass gefragt wurde.
  merkeFormat(ja) {
    const p = this.p;
    if (ja) { p.dateiformat = FORMAT_NR; if (p.grund === 'format') p.grund = ''; }
    p.formatGefragt = true;
    p.schmutzig = true;
    this.stelleUhr();
    this.melde();
    return this.sichere();
  }

  // Schreibt alles weg und schließt das Projekt.
  // Ergebnis: ok, fremd oder ungesichert. Bei den letzten beiden bleibt es offen, weil sonst Eingaben verloren gingen.
  async schliesse() {
    const p = this.p;
    if (!p) return 'ok';
    this.stoppe();
    let gut = await this.sichere();
    if (p.offen.size && p.ziel && !p.fremd) await this.speichereDatei();
    // Was während des Schreibens noch getippt wurde
    if (p.schmutzig && !p.fremd) gut = await this.sichere();
    if (p.fremd && p.schmutzig) return 'fremd';
    if (!gut && p.offen.size && !p.fremd) return 'ungesichert';
    // Nach einem Doppelklick kann schon ein anderes Projekt offen sein.
    if (this.p === p) this.verwirf();
    return 'ok';
  }

  // Schließt ohne zu speichern. Nur nach Rückfrage.
  verwirf() {
    this.stoppe();
    this.p = null;
    this.melde();
  }

  // Löscht das offene Projekt aus dem Browser. Danach schreibt nichts mehr, auch kein Schreibvorgang, der gerade noch wartete.
  loesche() {
    const p = this.p;
    this.stoppe();
    p.geloescht = true;
    return this.nacheinander(async () => {
      try { await this.sicherung.loesche(p.id); } catch (e) { p.geloescht = false; throw e; }
      if (this.p === p) this.verwirf();
    });
  }

  // schluessel nennt, was geändert wurde. Dasselbe Feld zählt bis zum Speichern nur einmal.
  aendere(schluessel) {
    const p = this.p;
    p.haltZeit();
    p.offen.set(schluessel, ++p.nr);
    p.schmutzig = true;
    if (!this.uhrBrowser) this.uhrBrowser = setTimeout(() => this.takt(), this.browserMs);
    this.stelleUhr();
    this.melde();
  }

  // Läuft die Uhr schon, bleibt sie, wie sie ist. So verschieben weitere Eingaben den Zeitpunkt nicht.
  stelleUhr() {
    if (this.uhrDatei || !this.p || !this.p.ziel || !this.p.offen.size || this.altesFormat() || this.gehalten(this.p)) return;
    this.uhrDatei = setTimeout(() => { this.uhrDatei = null; this.speichereDatei(); }, this.dateiMs);
  }

  async takt() {
    this.uhrBrowser = null;
    const p = this.p;
    await this.sichere();
    // Ohne Sicherung im Browser stünde die Eingabe sonst fünf Minuten lang nirgends.
    if (p && this.p === p && p.ziel && p.offen.size && !p.fremd && (this.fluechtig || p.browserFehler)) { await this.speichereDatei(); return; }
    if (await this.nacheinander(() => this.pruefeZiel(p)) && this.p === p) await this.speichereDatei();
  }

  // Stand der Projektdatei. Gab es sie schon und ist sie weg, legt die App nie still eine zweite an:
  // Genau eine Datei desselben Projekts im Ordner wird das neue Ziel. Sonst kommt 'fehlt', und p.gefunden sagt, was da ist.
  async zielstand(p) {
    const ist = await this.ziele.stand(p.ziel);
    if (ist || !p.stand) return ist;
    p.gefunden = p.ziel.art === 'ordner' ? await this.suche(p) : NICHTS;
    if (p.gefunden.ziele.length !== 1) { p.versuch = Date.now(); return 'fehlt'; }
    return this.wechsleZiel(p, 0);
  }

  // Ist es eine andere Datei als die zuletzt geschriebene, gilt auch ihr Format. Die Zustimmung zum Umstellen galt nur für die alte.
  async wechsleZiel(p, nr) {
    const { ziele, formate } = p.gefunden;
    p.ziel = ziele[nr];
    p.schmutzig = true;
    const ist = await this.ziele.stand(p.ziel);
    if (!gleicherStand(ist, p.stand) && formate[nr] < FORMAT_NR) Object.assign(p, { dateiformat: formate[nr], formatGefragt: false });
    return ist;
  }

  // Der Nutzer hat entschieden: eine der gefundenen Dateien, oder mit null dieselbe noch einmal neu
  async nimmZiel(nr) {
    const p = this.p;
    if (nr === null) p.stand = null; else await this.wechsleZiel(p, nr);
    p.grund = '';
    p.schmutzig = true;
    return this.speichereDatei({ nutzer: true });
  }

  // Sieht gleich nach der Eingabe nach, ob das Speichern später klappen wird. Sonst erführe der Nutzer erst nach fünf Minuten davon.
  // Liefert true, wenn sofort geschrieben werden soll: Der letzte Versuch scheiterte und könnte jetzt klappen.
  async pruefeZiel(p) {
    if (!p || this.p !== p || !p.ziel || !p.offen.size || p.fremd) return false;
    const vorher = p.grund;
    if (this.altesFormat(p)) { p.grund = 'format'; if (vorher !== 'format') this.melde(); return false; }
    if (this.gehalten(p)) { p.grund = 'ansehen'; if (vorher !== 'ansehen') this.melde(); return false; }
    const gescheitert = vorher === 'fehler' || vorher === 'pruefung' || vorher === 'fehlt';
    if (gescheitert && Date.now() - p.versuch < PAUSE_MS) return false;
    try {
      if (!await this.ziele.erlaubt(p.ziel, false)) p.grund = 'freigabe';
      else {
        const ist = await this.zielstand(p);
        if (ist === 'fehlt') p.grund = 'fehlt';
        else if (ist && !gleicherStand(ist, p.stand)) p.grund = 'aussen';
        else if (gescheitert) return true;
        else p.grund = '';
      }
    } catch { return true; }
    if (p.grund !== vorher) this.melde();
    return false;
  }

  // Schreibt offene Änderungen sofort in die Datei, ohne den Nutzer etwas zu fragen. Ohne verbundene Datei passiert nichts.
  async raeumeAuf() {
    const p = this.p;
    if (!p) return;
    if (p.offen.size && p.ziel && !p.fremd) await this.speichereDatei();
    else await this.sichere();
  }

  nacheinander(tu) {
    const lauf = this.reihe.then(tu);
    this.reihe = lauf.catch(() => {});
    return lauf;
  }

  sichere() {
    const p = this.p;
    return this.nacheinander(() => this.schreibeSicherung(p));
  }

  async schreibeSicherung(p) {
    if (!p || p.fremd || p.geloescht) return false;
    if (!p.schmutzig) return !p.browserFehler;
    try {
      let ids;
      if (p.ersetzen) {
        // Im Browser liegt noch ein anderer Stand, vielleicht mit anderem Schutz. Er wird ganz ersetzt, auch alle alten Anhänge.
        p.schmutzig = false;
        ids = new Set(p.anhaenge.keys());
        p.revision = (await this.sicherung.ersetze({ ...this.satzVon(p), daten: structuredClone(p.daten) }, new Map(p.anhaenge), p.revision || 'keine')).revision;
        p.gesichert = ids;
        p.ersetzen = false;
        p.browserFehler = '';
        return true;
      }
      const revision = await this.sicherung.schreibe(p.id, p.revision, (allesNeu) => {
        // Läuft in einem Zug, während geschrieben wird. So passen Daten und Anhänge zusammen.
        p.schmutzig = false;
        ids = new Set(p.anhaenge.keys());
        return {
          satz: this.satzVon(p),
          neu: [...p.anhaenge].filter(([id]) => allesNeu || !p.gesichert.has(id)),
          weg: [...p.gesichert].filter((id) => !ids.has(id)),
        };
      });
      p.revision = revision;
      p.gesichert = ids;
      p.browserFehler = '';
      return true;
    } catch (e) {
      p.schmutzig = true;
      if (e && e.name === 'FremderStand') p.fremd = true;
      else p.browserFehler = (e && e.message) || String(e);
      return false;
    } finally {
      this.melde();
    }
  }

  satzVon(p) {
    return { id: p.id, daten: p.daten, ziel: p.ziel, stand: p.stand, offen: [...p.offen.keys()], gespeichertAm: p.gespeichertAm, alsDownload: p.alsDownload, bekannt: [...p.bekannt], dateiformat: p.dateiformat, formatGefragt: p.formatGefragt };
  }

  // Passwort setzen, ändern oder entfernen. setze(true) schaltet um, setze(false) stellt das Alte wieder her. pruefe(bytes) öffnet die neue Datei zur Probe.
  // Erst die Projektdatei, dann der Browser. Bis die neue Datei ganz geschrieben ist, gilt die alte.
  // Ergebnis: ok, fremd, aussen, fehler (alles wie vorher), format, ansehen oder browser (Datei umgestellt, Sicherung im Browser noch nicht)
  stelleUm(setze, pruefe) {
    const p = this.p;
    if (this.altesFormat(p)) return Promise.resolve('format');
    if (p.ziel && this.gehalten(p)) return Promise.resolve('ansehen');
    return this.nacheinander(async () => {
      await this.pruefeFremd(p);
      if (p.fremd) return 'fremd';
      let umgestellt = false;
      p.laeuft = true;
      this.melde();
      try {
        setze(true);
        umgestellt = true;
        const bis = p.nr;
        const bytes = await this.baue(p);
        await pruefe(bytes);
        if (p.ziel) {
          const ist = await this.zielstand(p);
          if (ist && !gleicherStand(ist, p.stand)) { setze(false); return ist === 'fehlt' ? 'fehlt' : 'aussen'; }
          p.stand = await this.ziele.schreibe(p.ziel, bytes);
          this.erledigt(p, bis, false);
          umgestellt = false;
        }
        p.schmutzig = false;
        const ids = new Set(p.anhaenge.keys());
        try {
          p.revision = (await this.sicherung.ersetze(this.satzVon(p), new Map(p.anhaenge), p.revision)).revision;
          p.gesichert = ids;
          p.ersetzen = false;
          p.browserFehler = '';
        } catch (e) {
          p.schmutzig = true;
          if (e && e.name === 'FremderStand') { p.fremd = true; if (umgestellt) setze(false); return 'fremd'; }
          if (umgestellt) throw e;
          // Beim nächsten Sichern wird der alte Stand ganz ersetzt.
          p.ersetzen = true;
          p.browserFehler = (e && e.message) || String(e);
          return 'browser';
        }
        return 'ok';
      } catch (e) {
        if (umgestellt) setze(false);
        p.grundText = (e && e.message) || String(e);
        return 'fehler';
      } finally {
        p.laeuft = false;
        this.melde();
      }
    });
  }

  // nutzer: Der Nutzer hat geklickt, die App darf nach der Freigabe fragen.
  // ueberschreiben: Der Nutzer hat bestätigt, dass eine von außen geänderte Datei ersetzt wird. Ein Stand statt true gilt nur für genau diese Datei.
  // Ergebnis: ok, fremd, kein-ziel, format, ansehen, freigabe, fehlt, aussen, pruefung oder fehler
  async speichereDatei({ nutzer = false, ueberschreiben = false } = {}) {
    const p = this.p;
    if (!p) return 'kein-ziel';
    clearTimeout(this.uhrDatei);
    this.uhrDatei = null;
    if (p.ziel && this.altesFormat(p)) {
      if (p.offen.size) p.grund = 'format';
      await this.sichere();
      this.melde();
      return p.fremd ? 'fremd' : 'format';
    }
    if (p.ziel && this.gehalten(p)) return this.nurAngesehen(p);
    if (p.ziel) {
      let darf = false;
      try { darf = await this.ziele.erlaubt(p.ziel, nutzer); } catch { /* gilt als nicht erlaubt */ }
      if (!darf) {
        p.grund = 'freigabe';
        await this.sichere();
        this.melde();
        return p.fremd ? 'fremd' : 'freigabe';
      }
    }
    return this.nacheinander(() => this.schreibeDatei(p, nutzer, ueberschreiben));
  }

  async nurAngesehen(p) {
    if (p.offen.size) p.grund = 'ansehen';
    await this.sichere();
    this.melde();
    return p.fremd ? 'fremd' : 'ansehen';
  }

  async schreibeDatei(p, nutzer, ueberschreiben) {
    if (p.geloescht) return 'ok';
    p.versuch = Date.now();
    await this.schreibeSicherung(p);
    await this.pruefeFremd(p);
    if (p.fremd) return 'fremd';
    if (!p.ziel) return 'kein-ziel';
    if (!p.offen.size && !nutzer) return 'ok';
    if (this.gehalten(p)) return 'ansehen';
    p.laeuft = true;
    this.melde();
    try {
      const neueFehler = this.neueFehler(p);
      if (neueFehler.length) {
        p.grund = 'pruefung';
        p.fehler = neueFehler;
        return 'pruefung';
      }
      const bis = p.nr;
      const bytes = await this.baue(p);
      const gemeint = p.ziel;
      const ist = await this.zielstand(p);
      if (ist === 'fehlt') { p.grund = 'fehlt'; return 'fehlt'; }
      // Die Zustimmung zum Ersetzen galt nur für die Datei, nach der gefragt wurde.
      if (p.ziel !== gemeint) ueberschreiben = null;
      if (this.altesFormat(p)) { p.grund = 'format'; return 'format'; }
      if (ist && !gleicherStand(ist, p.stand) && ueberschreiben !== true && !gleicherStand(ist, ueberschreiben)) {
        p.grund = 'aussen';
        return 'aussen';
      }
      p.stand = await this.ziele.schreibe(p.ziel, bytes);
      this.erledigt(p, bis, false);
      await this.schreibeSicherung(p);
      if (this.p === p) this.stelleUhr();
      return p.fremd ? 'fremd' : 'ok';
    } catch (e) {
      p.grund = 'fehler';
      p.grundText = (e && e.message) || String(e);
      return 'fehler';
    } finally {
      p.laeuft = false;
      this.melde();
    }
  }

  // Auch ein Fenster ohne eigene Änderungen kann veraltet sein und dürfte die Datei nicht überschreiben.
  async pruefeFremd(p) {
    try {
      const da = await this.sicherung.revision(p.id);
      if (da && p.revision && da !== p.revision) p.fremd = true;
    } catch { /* Ohne Browserspeicher gibt es kein zweites Fenster zu erkennen. */ }
  }

  neueFehler(p = this.p) {
    return pruefeDaten(p.daten, p.anhaenge).filter((f) => !p.bekannt.has(f.schluessel));
  }

  erledigt(p, bis, alsDownload) {
    for (const [k, nr] of p.offen) if (nr <= bis) p.offen.delete(k);
    p.gespeichertAm = zeitstempel();
    p.alsDownload = alsDownload;
    p.grund = '';
    p.grundText = '';
    p.fehler = [];
    p.schmutzig = true;
  }

  // Für Browser ohne Ordnerzugriff. speichern(bytes) stößt den Download an.
  // kopie: Notfall-Kopie. Sie geht immer, gilt aber nie als gespeichert.
  // Ergebnis: ok, fremd, format, pruefung oder fehler
  speichereAlsDownload(speichern, { kopie = false } = {}) {
    const p = this.p;
    return this.nacheinander(async () => {
      await this.schreibeSicherung(p);
      await this.pruefeFremd(p);
      try {
        if (!kopie) {
          if (p.fremd) return 'fremd';
          if (this.altesFormat(p)) return 'format';
          const neueFehler = this.neueFehler(p);
          if (neueFehler.length) {
            p.grund = 'pruefung';
            p.fehler = neueFehler;
            return 'pruefung';
          }
        }
        const bis = p.nr;
        speichern(await this.baue(p));
        // Gibt es eine verbundene Datei, ist der Download nur eine Kopie.
        if (!kopie && !p.ziel) {
          this.erledigt(p, bis, true);
          await this.schreibeSicherung(p);
        }
        return 'ok';
      } catch (e) {
        p.grund = 'fehler';
        p.grundText = (e && e.message) || String(e);
        return 'fehler';
      } finally {
        this.melde();
      }
    });
  }

  // Die Datei weicht ab, und der Nutzer hat noch nicht entschieden. Das bleibt sichtbar, bis er es tut.
  merkeAussen() {
    const p = this.p;
    if (!p || p.fremd) return;
    p.grund = 'aussen';
    if (!p.offen.size) p.offen.set('projekt', ++p.nr);
    p.schmutzig = true;
    this.melde();
    this.sichere();
  }

  // Die Datei wurde nur berührt, ihr Inhalt ist derselbe.
  uebernimmStand(stand) {
    const p = this.p;
    p.stand = stand;
    if (p.grund === 'aussen') p.grund = '';
    p.schmutzig = true;
    this.melde();
    return this.sichere();
  }

  // format: das Dateiformat, wenn dort schon eine Datei dieses Projekts liegt
  async setzeZiel(ziel, format = FORMAT_NR) {
    const p = this.p;
    const vorher = p.stand;
    // Dieselbe Datei an einem anderen Ort: Dann gibt es nichts zu fragen.
    const ist = await this.ziele.stand(ziel).catch(() => null);
    if (this.p !== p) return 'ok';
    p.ziel = ziel;
    const dieselbe = gleicherStand(ist, vorher);
    p.stand = dieselbe ? ist : ist && FREMDER_STAND;
    if (ist && !dieselbe && format < FORMAT_NR) Object.assign(p, { dateiformat: format, formatGefragt: false });
    p.grund = '';
    if (!p.offen.size) p.offen.set('projekt', ++p.nr);
    p.schmutzig = true;
    return this.speichereDatei({ nutzer: true });
  }
}

export function neuerSatz(daten, mehr = {}) {
  return { id: daten.PROJEKT[0].projekt_id, daten, ziel: null, stand: null, offen: [], gespeichertAm: null, alsDownload: false, bekannt: [], dateiformat: FORMAT_NR, formatGefragt: false, ...mehr };
}
