// Die Beispielskizzen, je Vorgabe. Sie zählen nicht als Inhalt und werden nie ausgegeben.
import { T, jeSprache } from './sprache.mjs';
export const BEISPIELSKIZZEN = jeSprache(() => ({
  ablauf: [
    {art:'stift',punkte:[[142,127],[171,125],[205,124],[239,125],[274,126],[276,141],[276,157],[276,173],[275,189],[242,191],[209,192],[176,191],[143,190],[141,174],[141,158],[141,143],[142,127],[142,127]],rot:false},
    {art:'stift',punkte:[[332,127],[361,125],[395,124],[429,125],[464,126],[466,141],[466,157],[466,173],[465,189],[432,191],[399,192],[366,191],[333,190],[331,174],[331,158],[331,143],[332,127],[332,127]],rot:false},
    {art:'stift',punkte:[[522,127],[551,125],[585,124],[619,125],[654,126],[656,141],[656,157],[656,173],[655,189],[622,191],[589,192],[556,191],[523,190],[521,174],[521,158],[521,143],[522,127],[522,127]],rot:false},
    {art:'stift',punkte:[[712,127],[745,125],[781,124],[820,125],[858,126],[860,141],[860,157],[860,173],[859,189],[823,191],[786,192],[750,191],[713,190],[711,174],[711,158],[711,143],[712,127],[712,127]],rot:false},
    {art:'stift',punkte:[[278,159],[290,157],[302,157],[314,158],[325,159]],rot:false},
    {art:'stift',punkte:[[313,150],[326,159],[314,169]],rot:false},
    {art:'stift',punkte:[[468,158],[480,159],[492,160],[504,159],[515,158]],rot:false},
    {art:'stift',punkte:[[503,149],[516,158],[504,168]],rot:false},
    {art:'stift',punkte:[[658,159],[670,157],[682,157],[694,158],[705,159]],rot:false},
    {art:'stift',punkte:[[693,150],[706,159],[694,169]],rot:false},
    {art:'stift',punkte:[[864,159],[873,158],[882,158],[891,158],[900,159]],rot:true},
    {art:'stift',punkte:[[888,150],[901,159],[889,169]],rot:true},
    {art:'text',punkte:[[208,165]],rot:false,text:T('vorgaben'),mitte:true},
    {art:'text',punkte:[[398,165]],rot:false,text:T('pruefen-lassen'),mitte:true},
    {art:'text',punkte:[[588,165]],rot:false,text:T('paket'),mitte:true},
    {art:'text',punkte:[[785,165]],rot:false,text:T('bauen-testen'),mitte:true},
    {art:'text',punkte:[[942,165]],rot:true,text:T('skizze-passt'),mitte:true},
  ],
  datenmodell: [
    { art: 'rechteck', punkte: [[120, 110], [320, 210]], rot: false },
    { art: 'rechteck', punkte: [[450, 110], [650, 210]], rot: false },
    { art: 'rechteck', punkte: [[780, 110], [980, 210]], rot: false },
    { art: 'linie', punkte: [[320, 160], [450, 160]], rot: false },
    { art: 'linie', punkte: [[650, 160], [780, 160]], rot: true },
    { art: 'text', punkte: [[220, 166]], rot: false, text: T('kunde'), mitte: true },
    { art: 'text', punkte: [[550, 166]], rot: false, text: T('auftrag'), mitte: true },
    { art: 'text', punkte: [[880, 166]], rot: false, text: T('artikel'), mitte: true },
    { art: 'text', punkte: [[715, 145]], rot: true, text: T('skizze-mehrere'), mitte: true },
  ],
}));
