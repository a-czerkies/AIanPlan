// Die Ordner, in denen ein Agent arbeitet. Neue Projekte haben nummerierte, angefangene behalten ihre alten bis zum Schluss. Reine Logik.
import { T, dateiname } from './sprache.mjs';

const NUMMERIERT = { anwendung: '1_Anwendung', antworten: '2_Antworten', entwuerfe: '3_Entwuerfe', anhaenge: '4_Anhaenge', bereinigung: '5_Bereinigung' };
const FRUEHER = { antworten: 'Antworten', entwuerfe: 'bilder', anhaenge: 'eingang', bereinigung: 'Bereinigung' };
// Steht im Projekt und wird nie erraten.
export const hatNummern = (daten) => daten.PROJEKT[0].ordner_nummeriert === true;
// was: anwendung, antworten, entwuerfe, anhaenge oder bereinigung. Den Ordner der Anwendung gibt es nur nummeriert, früher hieß er wie das Projekt.
export const ordnername = (was, nummeriert) => dateiname((nummeriert ? NUMMERIERT : FRUEHER)[was]);
export const ordnerFuer = (daten, was) => ordnername(was, hatNummern(daten));
// Für die Anzeige: jeder Ordner und wofür er da ist
export const ordnerliste = () => [['anwendung', T('ordner-wofuer-anwendung')], ['antworten', T('ordner-wofuer-antworten')], ['entwuerfe', T('ordner-wofuer-entwuerfe')], ['anhaenge', T('ordner-wofuer-anhaenge')], ['bereinigung', T('ordner-wofuer-bereinigung')]].map(([was, wofuer]) => [ordnername(was, true), wofuer]);
