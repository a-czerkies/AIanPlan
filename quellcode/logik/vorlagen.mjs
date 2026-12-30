// Texte aus dem Ordner „vorlagen“. Ein Test vergleicht beide, geändert wird immer an beiden Stellen.
import { T, jeSprache } from './sprache.mjs';
export const FRAGEN_JE_REITER = jeSprache(() => ({
  Vorgaben: [
    T('was-muesste-passieren'),
    T('welche-vorgabe-sollte-ich'),
    T('was-koennen-wir-weglassen'),
  ],
  'Entwürfe': [
    T('welche-variante-wuerdest'),
    T('wo-wird-ein-nutzer-im'),
    T('hoechstens-drei'),
  ],
  Plan: [
    T('ist-die-reihenfolge-der'),
    T('welche-etappe-wuerdest-du'),
    T('nenne-nach-dieser-etappe'),
  ],
  Entscheidungen: [
    T('was-spricht-gegen-diese'),
    T('welche-offene-frage-muss'),
    T('welche-entscheidung'),
  ],
  Tests: [
    T('reichen-diese-tests-um-die'),
    T('welcher-test-fehlt-am'),
    T('welche-sonderfaelle-fehlen'),
  ],
  Ideen: [
    T('hilft-diese-idee-beim-ziel'),
    T('welche-idee-wuerdest-du'),
    T('hoechstens-drei-2'),
  ],
  'Änderungen': [
    T('was-haengt-an-dieser'),
    T('in-welcher-reihenfolge-2'),
    T('ist-eine-aenderung-unklar'),
  ],
  Aufgaben: [
    T('welche-dieser-aufgaben-ist'),
    T('was-empfiehlst-du-mir-als'),
    T('welche-aufgaben-kann-ich'),
  ],
}));
