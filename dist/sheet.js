// What buying a competitor really costs and brings, the same figures everywhere (the panel of a game, « ⚔️ Rivaux », « 🤝 Fusions »). Pure rules.
//  - The price is what is paid; the cash that comes with the business is given back at once, so the real cost is the difference.
//  - The sales grow with the customers it brings (`more`: their share of today's), and the profit by what this business really keeps of its sales.
//  - Customers one already turns away bring nothing more: `lost` is the share of them who leave without being served.
import {money as fmt} from './money.js';
import {SECTORS} from './ma.js';
const pos=v=>Number.isFinite(v)&&v>0?v:0,pc=v=>`${Math.round(v*100)} %`;
// What a business keeps of 100 € of sales: its own accounts when it has some, else 40 % of the usual gross margin of the trade.
export const marginOf=(kind,y)=>y?.n&&y.revenue>0?Math.max(-.5,Math.min(.6,y.net/y.revenue)):.4*(SECTORS[kind]?.margin??.3);
// A competitor kept as a business of its own opens in an empty office: its equipment is sold and that money waits in its till, to fit it out again.
export const KIT=.4,kitOf=d=>Math.round(KIT*Math.max(0,d.price-pos(d.cash)));
export function keepRows(d,kind=d.kind){const kit=kitOf(d),profit=d.rev*12*marginOf(kind);return [['Prix à payer',fmt(d.price)],['Sa trésorerie, en caisse','+ '+fmt(d.cash),'ok'],['Son matériel revendu, en caisse','+ '+fmt(kit),'ok'],['Coût réel',fmt(d.price-d.cash-kit),'t'],['Clients dès l’ouverture',`+ ${pc(d.clients)}`,'ok'],['Ventes à retrouver',`${fmt(d.rev*12)} par an`],['Bénéfice visé à ce niveau',`${fmt(profit)} par an`]];}
export function sheetOf({price,cash=0,year=0,more=0,margin=0,lost=0}){const net=price-pos(cash),sales=pos(year)*pos(more),room=lost>.2?.25:lost>.08?.6:1,profit=sales*margin*room;return {price,cash:pos(cash),net,sales:sales*room,profit,lost,back:net<=0?0:profit>0?net/profit:Infinity};}
export const backText=s=>s.net<=0?'tout de suite':!Number.isFinite(s.back)?'jamais, au rythme actuel':s.back<1?`en ${Math.max(1,Math.round(s.back*12))} mois`:s.back>30?'en plus de 30 ans':`en ${s.back.toFixed(s.back<10?1:0).replace('.',',')} an${s.back>=2?'s':''}`;
// The lines of the sheet: [label, value, tone, note].
export function sheetRows(s){return [['Prix à payer',fmt(s.price)],...(s.cash?[['Sa trésorerie, pour vous','+ '+fmt(s.cash),'ok'],['Coût réel',fmt(s.net),'t']]:[]),['Ventes en plus',`+ ${fmt(s.sales)} par an`,'ok'],['Bénéfice en plus',`${s.profit<0?'− ':'+ '}${fmt(Math.abs(s.profit))} par an`,s.profit>0?'ok':'bad'],['Remboursé',backText(s),s.back<=6?'ok':s.back<=15?'':'bad']];}
export const sheetWarn=s=>s.lost>.08?`${pc(s.lost)} de vos clients repartent déjà sans être servis : agrandissez d’abord, sinon les nouveaux feront pareil.`:s.profit<=0?'Elle perd de l’argent sur chaque vente : plus de clients n’arrangerait rien.':'';
