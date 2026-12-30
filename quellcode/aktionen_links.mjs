// Das Feld für einen Link: Was darin getippt ist, geht nie still verloren. Verlässt man den Bereich, fügt es die App von selbst hinzu.
import { T } from './logik/sprache.mjs';
import { anhangliste } from './anzeige/anhaenge.mjs';
import { teillinkliste } from './anzeige/abgabe.mjs';
import { neuerTeillink } from './logik/abgabe.mjs';
import { ergaenzeHttps } from './logik/adresse.mjs';
import { eintragMit } from './logik/eintraege.mjs';
import { fuegeLinkHinzu } from './logik/projekt.mjs';

// Schreibt den Link in die Daten. art: anhang oder teil. Liefert den Schlüssel der Änderung oder löst einen Fehler mit einer lesbaren Meldung aus.
export function schreibeLink(daten, art, id, { name, adresse }) {
  const angaben = { name, adresse: ergaenzeHttps(adresse) };
  if (art === 'teil') { neuerTeillink(daten, id, angaben); return 'teillink:' + id; }
  return 'anhang:' + fuegeLinkHinzu(daten, id, angaben).anhang_id;
}

export function linkaktionen({ zustand, dienst, tun, aendere, zeichne, zeichneMitFokus, hinweis }) {
  // Getippt, aber noch nicht hinzugefügt: „Projekt|Art|Eintrag“ → { adresse, name, fehler }. Nur in diesem Fenster.
  const entwuerfe = new Map();
  const formular = (art, id) => document.querySelector('[data-linkform="' + art + '|' + id + '"]');
  const schluessel = (art, id) => dienst.p.id + '|' + art + '|' + id;

  // Trägt ein, was getippt ist und noch nicht versucht wurde. drin: das Formular, in dem gerade gearbeitet wird. Liefert [{ art, id, adresse, fehler }].
  function trageEin(drin) {
    const { p } = dienst;
    const aus = [];
    if (!p) return aus;
    for (const [k, x] of [...entwuerfe]) {
      const [projekt, art, id] = k.split('|');
      if (projekt !== p.id || x.fehler || (drin && drin.dataset.linkform === art + '|' + id)) continue;
      if (!x.adresse.trim() || !eintragMit(p.daten, id)) { entwuerfe.delete(k); continue; }
      let fehler = '';
      try { const was = schreibeLink(p.daten, art, id, x); entwuerfe.delete(k); aendere(was); } catch (f) { fehler = f.message; x.fehler = fehler; }
      aus.push({ art, id, adresse: x.adresse.trim(), fehler });
    }
    return aus;
  }
  // Erneuert nur die Liste der Links und das Formular. Alles andere auf der Seite bleibt, damit kein Klick und keine Schreibmarke verloren geht.
  function zeigeErgebnis(liste) {
    for (const { art, id, adresse, fehler } of liste) {
      const form = formular(art, id);
      if (!form) { if (fehler) hinweis(() => T('link-steht-noch-im-feld', adresse, fehler)); continue; }
      const [feld, name] = form.querySelectorAll('input');
      if (fehler) { form.nextElementSibling.textContent = fehler; feld.setAttribute('aria-invalid', 'true'); continue; }
      if (tun.linkEntwurf(art, id)) continue;
      Object.assign(feld, { value: '' });
      Object.assign(name, { value: '' });
      feld.removeAttribute('aria-invalid');
      form.nextElementSibling.textContent = '';
      const anker = art === 'teil' ? form : form.closest('.anhangfeld');
      const alt = anker.previousElementSibling;
      const neu = art === 'teil' ? teillinkliste(dienst.p.daten, id, tun) : anhangliste(dienst.p.daten, id, tun);
      if (alt && alt.matches('ul.anhaenge')) alt.replaceWith(...(neu ? [neu] : [])); else if (neu) anker.before(neu);
    }
  }
  // Der Klick, mit dem jemand den Bereich verlässt, soll sein Ziel treffen. Deshalb ändert sich die Seite erst danach.
  function verlassen(e) {
    if (!entwuerfe.size || !(e.target instanceof Element) || e.target.closest('dialog')) return;
    const bereich = e.target.closest('.anhangfeld');
    const liste = trageEin(bereich && bereich.querySelector('[data-linkform]'));
    if (!liste.length) return;
    const zeige = () => setTimeout(() => zeigeErgebnis(liste), 0);
    if (e.type === 'focusin') { zeige(); return; }
    const fertig = () => { removeEventListener('pointerup', fertig, true); removeEventListener('pointercancel', fertig, true); zeige(); };
    addEventListener('pointerup', fertig, true);
    addEventListener('pointercancel', fertig, true);
  }
  addEventListener('pointerdown', verlassen, true);
  addEventListener('focusin', verlassen, true);

  return {
    linkEntwurf: (art, id) => { const x = dienst.p ? entwuerfe.get(schluessel(art, id)) : null; return x && (x.adresse.trim() || x.name.trim()) ? x : null; },
    merkeLinkEntwurf: (art, id, { adresse, name }) => { entwuerfe.set(schluessel(art, id), { adresse, name, fehler: '' }); },
    // „Link hinzufügen“. Liefert den Grund, wenn es nicht geht, sonst ''.
    fuegeLinkEin: (art, id, angaben) => {
      let was;
      try { was = schreibeLink(dienst.p.daten, art, id, angaben); } catch (f) { return f.message; }
      entwuerfe.delete(schluessel(art, id));
      aendere(was);
      if (art === 'teil') { zeichneMitFokus('teillinkadresse'); return ''; }
      zustand.anhangOffen = null;
      zeichne();
      const k = document.getElementById('anhangknopf-' + id);
      if (k) k.focus();
      return '';
    },
    // Nach jedem Neuzeichnen und vor dem Schließen: Steht das Feld nicht mehr da, gilt es als verlassen.
    nimmVerwaisteLinks: () => {
      if (!entwuerfe.size || !dienst.p || zustand.ansicht !== 'projekt') return;
      const da = document.querySelectorAll('[data-linkform]');
      const weg = [...entwuerfe.keys()].some((k) => k.startsWith(dienst.p.id + '|') && ![...da].some((f) => k === dienst.p.id + '|' + f.dataset.linkform));
      if (weg) { const drin = document.activeElement && document.activeElement.closest('[data-linkform]'); zeigeErgebnis(trageEin(drin)); }
    },
    nimmLinks: () => { if (entwuerfe.size) zeigeErgebnis(trageEin(null)); },
    hatLinkEntwurf: () => [...entwuerfe.values()].some((x) => x.adresse.trim()),
    vergissLinks: (projekt) => { for (const k of [...entwuerfe.keys()]) if (k.startsWith(projekt + '|')) entwuerfe.delete(k); },
  };
}
