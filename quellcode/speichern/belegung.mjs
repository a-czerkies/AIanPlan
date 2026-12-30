// Führt die kleine Datei neben einer geteilten Projektdatei, siehe logik/belegung.mjs. Kennt weder Anzeige noch Speicherdienst.
// Kein Fehler hier darf das Öffnen oder Speichern stören: Klappt etwas nicht, gibt es nur keine Warnung.
import { ENDUNG_BELEGUNG, belegungAlsText, belegungAusText, istFrisch } from '../logik/belegung.mjs';
import { zeitstempel } from '../logik/projekt.mjs';

const nameZu = (ziel) => ziel.name + ENDUNG_BELEGUNG;
// Antwortet ein Laufwerk nicht, geht es nach dieser Zeit ohne Warnung weiter. Sonst stünde die ganze App.
const HOECHSTENS_MS = 3000;
const kann = (ziel) => !!ziel && ziel.art === 'ordner';

export class Belegung {
  // fenster: Kennung aus Browser und Fenster, mit Bindestrich getrennt. lebt(kennung): ob ein Fenster desselben Browsers noch offen ist. null, wenn das nicht zu sagen ist.
  constructor({ fenster, name, lebt = async () => null, jetzt = () => Date.now(), hoechstens = HOECHSTENS_MS }) {
    Object.assign(this, { fenster, name, lebt, jetzt, hoechstens });
    // Wo gerade unser Eintrag steht: { ziel, seit }
    this.steht = null;
    this.reihe = Promise.resolve();
  }

  nacheinander(tu) {
    const lauf = this.reihe.then(() => {
      let uhr;
      return Promise.race([tu(), new Promise((gut) => { uhr = setTimeout(() => gut(null), this.hoechstens); })]).finally(() => clearTimeout(uhr));
    }).catch(() => null);
    this.reihe = lauf;
    return lauf;
  }

  eigenerBrowser(e) { return e.fenster.split('-')[0] === this.fenster.split('-')[0]; }

  // Fremde Einträge. Ein abgestürztes Fenster dieses Browsers zählt nicht mehr.
  async #lies(ziel) {
    let text;
    try { text = await (await (await ziel.ordner.getFileHandle(nameZu(ziel))).getFile()).text(); } catch (e) { if (e && e.name === 'NotFoundError') return []; throw e; }
    const liste = [];
    for (const e of belegungAusText(text)) {
      if (e.fenster === this.fenster || (this.eigenerBrowser(e) && await this.lebt(e.fenster) === false)) continue;
      liste.push({ ...e, frisch: istFrisch(e, this.jetzt()), hier: this.eigenerBrowser(e) });
    }
    return liste;
  }

  async #schreibe(ziel, liste) {
    const strom = await (await ziel.ordner.getFileHandle(nameZu(ziel), { create: true })).createWritable();
    try { await strom.write(belegungAlsText(liste)); await strom.close(); } catch (e) { await strom.abort().catch(() => {}); throw e; }
  }

  // Wer die Datei sonst offen hat. Leere Liste, wenn niemand oder wenn es sich nicht feststellen lässt.
  andere(ziel) {
    if (!kann(ziel)) return Promise.resolve([]);
    return this.nacheinander(() => this.#lies(ziel)).then((x) => x || []);
  }

  // Trägt dieses Fenster ein oder erneuert den Eintrag. Frische fremde Einträge bleiben, veraltete fallen weg. Liefert die frischen fremden.
  belege(ziel) {
    if (!kann(ziel)) return Promise.resolve([]);
    return this.nacheinander(async () => {
      const andere = (await this.#lies(ziel)).filter((e) => e.frisch);
      const jetzt = zeitstempel(new Date(this.jetzt()));
      const seit = this.steht ? this.steht.seit : jetzt;
      await this.#schreibe(ziel, [...andere, { name: this.name(), seit, zuletzt: jetzt, fenster: this.fenster }]);
      this.steht = { ziel, seit };
      return andere;
    }).then((x) => x || []);
  }

  // Nimmt nur den eigenen Eintrag heraus. Die Datei verschwindet erst, wenn niemand sonst darin steht.
  gibFrei() {
    if (!this.steht) return this.reihe;
    const { ziel } = this.steht;
    this.steht = null;
    return this.nacheinander(async () => {
      const andere = await this.#lies(ziel);
      if (andere.length) await this.#schreibe(ziel, andere);
      else await ziel.ordner.removeEntry(nameZu(ziel));
    });
  }
}
