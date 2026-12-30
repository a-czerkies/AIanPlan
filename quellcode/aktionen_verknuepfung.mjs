// Was beim Verknüpfen, Lösen und Aufklappen eines Kärtchens passiert.
import { N, T, W } from './logik/sprache.mjs';
import { reiterName } from './logik/team.mjs';
import { el, frage } from './anzeige/bau.mjs';
import { waehleVerknuepfung } from './anzeige/verknuepfung.mjs';
import { eintragMit, reiterZu } from './logik/eintraege.mjs';
import { etappenName, etappenVon } from './logik/plan.mjs';
import { istPm } from './logik/projekt.mjs';
import { ordneEtappen } from './logik/schleife.mjs';
import { merkeFolge } from './logik/testschritt.mjs';
import { kopiereTestbilder } from './logik/testbilder.mjs';
import { brauchtEtappe, loeseTest, neuesZuTest, oeffneIdeeWieder, ruhendeIdee, setzeIst, verknuepfeTest, verknuepftMit } from './logik/verknuepfung.mjs';

export function verknuepfungsaktionen({ zustand, dienst, tun, aendere, mitRueckweg, zeichneMitFokus, frische, hinweis }) {
  const daten = () => dienst.p.daten;
  const name = (id) => T('zeichen', N(eintragMit(daten(), id)));
  const fokus = (id, ruhig = true) => { const f = document.getElementById(id); if (f) f.focus({ preventScroll: ruhig }); return f; };

  const a = {
    // ---------- Kärtchen ----------
    kaertchenUm: (id) => { const war = zustand.kaertchen; zustand.kaertchen = id; zeichneMitFokus(); fokus(id ? 'kaertchentitel' : 'kaertchen-' + war, false); },

    // ---------- Verknüpfen und lösen ----------
    verknuepfen: async (id) => {
      const p = dienst.p;
      const x = await waehleVerknuepfung(p.daten, eintragMit(p.daten, id));
      if (dienst.p !== p || !eintragMit(p.daten, id)) return;
      if (!x) { fokus('verknuepfe-' + id); return; }
      if (x.neu) {
        const stelle = tun.merkeStelle();
        const { ergebnis: neu, zurueck } = mitRueckweg('eintrag:' + id, () => { const n = neuesZuTest(p.daten, id, x.neu, x.name); if (n && n.art === 'aenderung') { kopiereTestbilder(p.daten, p.anhaenge, id, n.eintrag_id); ordneEtappen(p.daten); } if (n && istPm(p.daten)) merkeFolge(p.daten, id, n.eintrag_id); return n; });
        if (!neu) return;
        tun.oeffneNeu(neu, { test: id });
        hinweis(() => T('neu-und-verknuepft', name(neu.eintrag_id), reiterName(daten(), reiterZu(neu.art))), () => { stelle(); zustand.testAuf = id; zurueck(); tun.zumTestZurueck(id); });
        return;
      }
      const [test, ziel] = eintragMit(p.daten, id).art === 'test' ? [id, x.id] : [x.id, id];
      const { ergebnis, zurueck } = mitRueckweg('eintrag:' + test, () => { const gut = verknuepfeTest(p.daten, test, ziel); if (gut && istPm(p.daten)) merkeFolge(p.daten, test, ziel); return gut; });
      zeichneMitFokus();
      fokus('kaertchen-' + x.id);
      if (ergebnis) hinweis(() => T('ist-verknuepft-mit', name(test), name(ziel)), zurueck);
    },
    loeseTest: async (id) => {
      const p = dienst.p;
      const ziel = verknuepftMit(p.daten, id);
      if (!ziel) return;
      let etappe = null;
      if (brauchtEtappe(p.daten, id)) {
        const alle = etappenVon(p.daten);
        if (!alle.length) return;
        const s = el('select', { id: 'wohintest', 'aria-label': T('gehoert-zu-etappe') }, alle.map((e) => el('option', { value: e.eintrag_id }, etappenName(p.daten, e))));
        const wahl = await frage({ titel: T('wohin-mit-dem-test'), text: [T('wohin-mit-dem-test-text', N(eintragMit(p.daten, id))), s], knoepfe: [{ text: T('loesen'), wert: true, klasse: 'blau' }, { text: T('abbrechen'), wert: null }] });
        if (!wahl || dienst.p !== p || !eintragMit(p.daten, id)) return;
        etappe = s.value;
      }
      const { ergebnis, zurueck } = mitRueckweg('eintrag:' + id, () => loeseTest(p.daten, id, etappe));
      zeichneMitFokus();
      if (!document.activeElement || document.activeElement === document.body) (fokus('verknuepfe-' + id) || fokus('testdazu'));
      if (ergebnis) hinweis(() => T('verknuepfung-geloest', name(id), name(ziel.eintrag_id)), zurueck);
    },

    // ---------- Ist-Zustand ----------
    setzeIst: (id, text) => { if (setzeIst(daten(), id, text)) { aendere('ergebnis:' + id); frische(); } },

    // ---------- Idee und Ergebnis ----------
    // Nach dem Löschen oder Verwerfen des Ergebnisses. davor nimmt auch das zurück, sonst bliebe die Hälfte. Ohne Antwort bleibt die Idee, wo sie ist.
    fragIdee: async (id, davor) => {
      const p = dienst.p;
      const e = ruhendeIdee(p.daten, id);
      if (!e || !await frage({ titel: T('idee-wieder-offen-frage'), text: T('idee-wieder-offen-text', N(e)), knoepfe: [{ text: T('ja-idee-wieder-offen'), wert: true, klasse: 'blau' }, { text: T('nein'), wert: null }] }) || dienst.p !== p || !eintragMit(p.daten, e.eintrag_id)) return;
      const { zurueck } = mitRueckweg('ablage:' + e.eintrag_id, () => oeffneIdeeWieder(p.daten, e.eintrag_id));
      zeichneMitFokus('neuereintrag');
      hinweis(() => T('steht-wieder-unter', N(e), W('Ideen'), ''), () => { zurueck(); if (davor) davor(); });
    },
  };
  return a;
}
