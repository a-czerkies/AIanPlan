// Legt sich vor die Sicherung im Browser und verschlüsselt geschützte Projekte. Nach außen verhält sie sich wie die Sicherung selbst.
// Geheimnisse stehen nur hier im Arbeitsspeicher. Mit dem Fenster oder mit „Jetzt sperren“ sind sie weg.
import { T } from '../logik/sprache.mjs';
import { DATENTABELLEN } from '../logik/datenmodell.mjs';
import { baueUm } from '../logik/umbau.mjs';
import { entschluessle, verschluessle } from '../logik/schluessel.mjs';

export class Gesperrt extends Error {
  constructor(schluesseldaten) {
    super(T('das-projekt-ist-mit-einem'));
    this.name = 'Gesperrt';
    this.schluesseldaten = schluesseldaten;
  }
}

// Das bleibt auch ohne Passwort lesbar, sonst wüsste niemand, welches Projekt zu entsperren ist.
const OFFENE_FELDER = ['name', 'farbe', 'angelegt_am', 'geaendert_am', 'archiviert_am', 'projektart', 'hauptprojekt_id'];
const ALS_TEXT = new TextEncoder();
const kennungVon = (id, k) => 'browser/' + id + '/' + k;

export class Tresor {
  // geloescht(id): sagt Bescheid, wenn die App ein Projekt aus dem Browser entfernt hat
  constructor(innen, geloescht = () => {}) {
    this.innen = innen;
    this.geloescht = geloescht;
    this.geheimnisse = new Map();
  }

  geheimnis(id) { return this.geheimnisse.get(id) || null; }

  // geheimnis null: Das Projekt ist ab jetzt nicht mehr geschützt oder wieder gesperrt.
  merke(id, geheimnis) { if (geheimnis) this.geheimnisse.set(id, geheimnis); else this.geheimnisse.delete(id); }

  nachSalz(salz) { return [...this.geheimnisse.values()].find((g) => g.schluesseldaten.salz === salz) || null; }

  revision(id) { return this.innen.revision(id); }

  // Wie das Projekt wirklich im Browser liegt: fehlt, offen, anders (mit einem anderen Passwort) oder geschützt
  async zustandIm(id) {
    const x = (await this.innen.liste()).find((y) => y.id === id);
    if (!x) return 'fehlt';
    if (!x.kasten) return 'offen';
    const g = this.geheimnis(id);
    return g && g.schluesseldaten.salz === x.schluesseldaten.salz ? 'geschützt' : 'anders';
  }

  async loesche(id) {
    await this.innen.loesche(id);
    this.geheimnisse.delete(id);
    this.geloescht(id);
  }

  async liste() {
    return Promise.all((await this.innen.liste()).map(async (x) => {
      if (!x.kasten) { baueUm(x.daten); return x; }
      try { return await this.packeAus(x); } catch {
        const daten = Object.fromEntries(DATENTABELLEN.map((t) => [t.name, []]));
        daten.PROJEKT = [{ projekt_id: x.id, ...x.schild }];
        return { ...x, daten: baueUm(daten), gesperrt: true };
      }
    }));
  }

  async lies(id) {
    const x = await this.innen.lies(id);
    // Es zählt, was im Browser liegt. Ein anderes Fenster kann den Schutz inzwischen entfernt haben.
    if (x && !x.satz.kasten) this.geheimnisse.delete(id);
    if (x && !x.satz.kasten) baueUm(x.satz.daten);
    if (!x || !x.satz.kasten) return x;
    const satz = await this.packeAus(x.satz);
    const { schluessel } = this.geheimnis(id);
    // Ein unlesbarer Anhang darf nicht das ganze Projekt versperren. Er fehlt dann, und die Prüfung meldet ihn.
    const gebraucht = new Set(satz.daten.ANHANG.map((a) => a.anhang_id));
    const anhaenge = new Map((await Promise.all([...x.anhaenge].filter(([k]) => gebraucht.has(k)).map(async ([k, b]) => { try { return [k, await entschluessle(schluessel, kennungVon(id, k), b)]; } catch { return null; } }))).filter(Boolean));
    return { satz, anhaenge };
  }

  // Schreibt nur, wenn seit dem Lesen niemand anderes geschrieben hat, siehe BrowserSicherung.
  async schreibe(id, revision, baue) {
    const g = this.geheimnis(id);
    if (!g) return this.innen.schreibe(id, revision, baue);
    // Verschlüsseln geht nicht mitten im Schreibvorgang. Deshalb wird vorher alles fertig gemacht.
    const alles = await this.innen.revision(id) === null;
    const { satz, neu, weg } = baue(alles);
    const fertig = await this.packeEin(satz, neu, g);
    return this.innen.schreibe(id, revision, (allesNeu) => {
      if (allesNeu && !alles) throw new Error(T('die-sicherung-im-browser-3'));
      return { satz: fertig.satz, neu: fertig.inhalte, weg };
    });
  }

  async ersetze(satz, inhalte, erwartet) {
    const g = this.geheimnis(satz.id);
    if (!g) return this.innen.ersetze(satz, inhalte, erwartet);
    const fertig = await this.packeEin(satz, [...inhalte], g);
    const { revision } = await this.innen.ersetze(fertig.satz, new Map(fertig.inhalte), erwartet);
    return { ...satz, revision };
  }

  async packeEin({ daten, bekannt, offen, ...rest }, inhalte, { schluessel, schluesseldaten }) {
    // Vor dem ersten Warten in Text verwandeln, sonst mischen sich spätere Eingaben hinein.
    const text = ALS_TEXT.encode(JSON.stringify({ daten, bekannt, offen }));
    const schild = Object.fromEntries(OFFENE_FELDER.map((f) => [f, daten.PROJEKT[0][f] ?? null]));
    const { id } = rest;
    const [kasten, fertige] = await Promise.all([verschluessle(schluessel, kennungVon(id, 'daten'), text), Promise.all(inhalte.map(async ([k, b]) => [k, await verschluessle(schluessel, kennungVon(id, k), b)]))]);
    return { satz: { ...rest, schluesseldaten, schild, kasten, offen: offen.map((x, i) => String(i)) }, inhalte: fertige };
  }

  async packeAus({ kasten, schild, schluesseldaten, ...rest }) {
    const g = this.geheimnis(rest.id);
    if (!g || g.schluesseldaten.salz !== schluesseldaten.salz) throw new Gesperrt(schluesseldaten);
    const satz = { ...rest, schluesseldaten, ...JSON.parse(new TextDecoder().decode(await entschluessle(g.schluessel, kennungVon(rest.id, 'daten'), kasten))) };
    baueUm(satz.daten);
    return satz;
  }
}
