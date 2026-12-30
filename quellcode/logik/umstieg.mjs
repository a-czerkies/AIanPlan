// „Mit einem Agenten weitermachen“: Ein Projekt aus dem KI-Chat geht an einen Agenten auf dem PC. Es bleibt dasselbe Projekt. Reine Logik.
import { istPm } from './projekt.mjs';
import { istUebersprungen } from './weg.mjs';
import { ordnername } from './ordnernamen.mjs';

export const UMSTIEG = 'umstieg';
const gebautIst = (daten) => istUebersprungen(daten, 'Bauen') || daten.ETAPPE.some((z) => z.gebaut_am || z.abgenommen_am) || daten.RUNDE.some((r) => r.art === 'etappe' && r.eingespielt_am);
// Was der Browser nicht mehr weiß, sagt der Projektverlauf.
const beimAgenten = (daten, u) => !!u.agent || /für einen Agenten/.test((daten.VERLAUF.filter((x) => x.art === 'Ausgegeben' && /^Gesamtausgabe /.test(x.titel)).pop() || {}).titel || '');
// Die Seite bleibt erreichbar, bis alle vier Schritte erledigt sind.
export const kannUmsteigen = (daten, u) => !istPm(daten) && daten.PROJEKT[0].mit_ki !== false && (!!(u.arten || {})[UMSTIEG] || (gebautIst(daten) && !beimAgenten(daten, u)));
// Wartet noch eine Antwort aus dem Chat?
export const wartetAufChat = (daten) => daten.RUNDE.some((r) => r.ausgegeben_am && !r.eingespielt_am && r.art !== 'plan');

// 1 Ordner, 2 Paket, 3 letzte Fassung, 4 Agent. Den Ordner für die Anwendung legt die App mit dem Paket an, deshalb kommt die Fassung danach.
export const umstiegsschritt = (zustand) => { const a = zustand.uebergabe.arten[UMSTIEG]; return a ? (a.nr > 2 ? 4 : 3) : zustand.umstieg ? 2 : 1; };

// Im neuen Ordner gelten immer die nummerierten Namen. Der Ordner der Anwendung ist da, aber leer.
export const mitAnwendungsordner = (dateien) => [...dateien, { name: ordnername('anwendung', true) + '/', daten: new Uint8Array(0) }];
