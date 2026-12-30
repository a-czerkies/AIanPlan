// Zwei kleine Fenster: die Erinnerung ans Abgleichen und die Wahl ihrer Wochentage.
import { T, gebiet } from '../logik/sprache.mjs';
import { el, frage } from './bau.mjs';
import { WERKTAGE } from '../logik/erinnerung.mjs';
import { heuteTag } from '../logik/heute.mjs';
import { tagWort } from '../logik/termine.mjs';

const erinnerungstag = (t) => new Intl.DateTimeFormat(gebiet(), { weekday: 'long' }).format(new Date(2024, 0, t));

// am: wann zuletzt abgeglichen wurde. Gibt „jetzt“, „spaeter“ oder „aendern“ zurück, mit Escape „spaeter“.
export const erinnere = async (am) => (await frage({ titel: T('gibt-es-neue-mails'), text: am ? T('zuletzt-abgeglichen-am', tagWort(heuteTag(new Date(am)))) : T('noch-nie-abgeglichen'),
  knoepfe: [{ text: T('jetzt-abgleichen'), wert: 'jetzt', klasse: 'kidunkel' }, { text: T('spaeter'), wert: 'spaeter' }, { text: T('erinnerung-aendern'), wert: 'aendern', klasse: 'verweis' }] })) || 'spaeter';

// Gibt die gewählten Tage zurück oder null, wenn nichts gespeichert werden soll.
export async function waehleTage(tage) {
  const felder = WERKTAGE.map((t) => el('input', { type: 'checkbox', id: 'erinnerungstag-' + t, checked: tage.includes(t) }));
  const ja = await frage({ titel: T('erinnerung-aendern'), text: [T('an-welchen-tagen'), el('div', { klasse: 'erinnerungstage', role: 'group', 'aria-label': T('an-welchen-tagen') }, WERKTAGE.map((t, i) => el('label', {}, felder[i], erinnerungstag(t)))), T('kein-haken-keine-erinnerung')], knoepfe: [{ text: T('speichern'), wert: true, klasse: 'blau' }, { text: T('abbrechen'), wert: null }] });
  return ja ? WERKTAGE.filter((t, i) => felder[i].checked) : null;
}
