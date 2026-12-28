// The spa of GymFront, in the free corner of the room. No timetable: baths you buy and enlarge without limit, and two standing decisions, who may come in
// and how warm it is. Members go there after their session (they stay happier), visitors come for the spa alone and pay a ticket. The water gets
// cloudy with use and must be cleaned. Everything is a flow of guests: `s.spa.in` is how many are inside now, the scene draws that number.
import {DAY,clamp,cost,popup} from './biz-core.js';
import * as K from './biz-kit.js';
import {money as fmtM,num as fmtN} from './money.js';
import {places as placesRow} from './diag.js';
export const ZONE={x0:5.1,x1:12.9,z0:-8.3,z1:-.9},STAY=9;
// seats: places per level; at: where it stands; pads: where its first guests are drawn.
export const BATHS={sauna:{name:'Sauna et hammam',icon:'🧖',seats:3,base:900,growth:1.45,at:[6.9,-7],pads:[[6.1,-6.8],[6.9,-6.8],[7.7,-6.8]],desc:'+3 places au chaud. Le premier bain qu’on vient chercher'},
 cold:{name:'Bain froid',icon:'🧊',seats:2,base:700,growth:1.45,at:[9.35,-7.1],pads:[[9.35,-7.1]],desc:'+2 places. Quelques minutes suffisent : idéal après la fonte'},
 jet:{name:'Bain à remous',icon:'🫧',seats:4,base:2200,growth:1.45,at:[11.6,-6.9],pads:[[11,-6.5],[12.2,-6.5],[11.6,-7.5]],desc:'+4 places dans les bulles'},
 massage:{name:'Massage automatique',icon:'💆',seats:2,base:3600,growth:1.5,at:[6.7,-3.2],pads:[[6.1,-3.1],[7.4,-3.1]],desc:'+2 places. Des tables qui massent toutes seules : le ticket vaut 8 % de plus par niveau'},
 pool:{name:'Bassin',icon:'🏊',seats:8,base:9000,growth:1.5,at:[10.7,-2.7],pads:[[9.4,-3],[10.3,-2.2],[11.2,-3.1],[12,-2.3]],desc:'+8 places dans l’eau tiède'}};
export const ACCESS={all:{name:'Ouvert à tous',icon:'🌍',txt:'Compris pour les membres, ticket pour les visiteurs'},ticket:{name:'Au ticket',icon:'🎟️',txt:'Les membres paient demi-tarif : la moitié s’en passe'},club:{name:'Membres seuls',icon:'💳',txt:'Pas de visiteurs : plus calme, et l’abonnement vaut 6 % de plus'}};
export const HEAT={eco:{name:'Économe',icon:'🍃',joy:.7,bill:.6,wear:.8,txt:'Chauffé juste ce qu’il faut'},mid:{name:'Confort',icon:'👌',joy:1,bill:1,wear:1,txt:'La température attendue'},hot:{name:'Très chaud',icon:'🔥',joy:1.25,bill:1.7,wear:1.6,txt:'Un vrai plaisir, une vraie facture, et l’eau se trouble plus vite'}};
export const LEVELS=Object.fromEntries([...Object.entries(BATHS).map(([k,B])=>[k,{name:B.name,icon:B.icon,group:'Spa',desc:B.desc,base:B.base,growth:B.growth}]),
 ['filter',{name:'Filtration de l’eau',icon:'💧',group:'Automatisation',desc:'Entretient le spa sans personne',base:380,growth:1.5}]]);
export const MISSION={id:'spa',label:'Entretenir le spa',icon:'💧'};
const KEYS=Object.keys(BATHS),n=(s,k)=>s.levels[k]|0,WANT={run:.5,lift:.35,zen:.85,fit:.55},HOURS=[.7,.8,1.2,1.35];
export const fresh=()=>({acc:'all',heat:'mid',water:1,in:0,room:1,got:0,lost:0,cash:0,last:null});
export const seats=s=>KEYS.reduce((t,k)=>t+n(s,k)*BATHS[k].seats,0),kinds=s=>KEYS.filter(k=>n(s,k)>0).length;
export const ticket=s=>9*(1+.05*n(s,'stand'))*(1+.1*kinds(s))*(1+.08*n(s,'massage'))*HEAT[s.spa.heat].joy**.5;
export const energy=s=>1.4*seats(s)*HEAT[s.spa.heat].bill;
// What the spa adds to the subscription people accept.
export const feeMult=s=>!seats(s)||s.spa.acc==='ticket'?1:1+.03*kinds(s)+(s.spa.acc==='club'?.06:0);
// Visitors a day who come for the spa alone: known for its baths and their variety, more slowly than it grows.
export const guests=s=>s.spa.acc==='club'||!seats(s)?0:5.5*seats(s)**.62*(.25+.25*s.rep)*(1+.05*n(s,'mkt'))*(.6+.3*kinds(s))*HEAT[s.spa.heat].joy*(s.share??1);
export const asks=(s,prof)=>WANT[prof]*(s.spa.acc==='ticket'?.5:1);
export const perDay=s=>seats(s)*DAY/STAY;
// The word of a member (or of someone trying the gym) about the spa, after the session.
export function word(s,p,say){if(!seats(s)||Math.random()>asks(s,p.prof))return;if(Math.random()>s.spa.room)return say(p,-.25,'spa complet');if(s.spa.water<.45)return say(p,-.6,'l’eau du spa est trouble');
 say(p,(.16+.07*kinds(s))*HEAT[s.spa.heat].joy*(s.spa.acc==='club'?1.3:1)*(p.prof==='zen'?1.5:1),'le spa après la séance');}
export function step(s,dt,visits,part,W){const c=seats(s),P=s.spa;if(!c){P.in=0;return;}const cap=c/STAY,h=HOURS[part],mem=Object.keys(WANT).reduce((t,k)=>t+visits[k]*asks(s,k),0)/DAY*h,ext=guests(s)/DAY*h,all=mem+ext,k=all>cap?cap/all:1;
 P.room+=(k-P.room)*Math.min(1,dt/6);P.in+=(all*k*STAY-P.in)*Math.min(1,dt/3);const price=ticket(s)*(P.water<.45?.6:1),pay=(ext+(P.acc==='ticket'?mem*.5:0))*k*price*dt;if(pay>0)P.cash+=K.sell(s,pay);
 P.got+=all*k*dt;P.lost+=all*(1-k)*dt;s.today.lost+=ext*(1-k)*dt;K.pay(s,energy(s)*K.sites(s)*dt/DAY,'own');
 P.water=clamp(P.water-all*k*dt/c*.055*HEAT[P.heat].wear,0,1);
 if(P.water<.75){const L=KEYS.filter(b=>n(s,b)>0),q=P.water<.5?2:1;for(const b of L){if(s.jobs.filter(j=>j.m==='spa').length>=q)break;if(!W.has(s,j=>j.m==='spa'&&j.b===b)){const [x,z]=BATHS[b].at;W.add(s,{m:'spa',b,x,z:z+1.5,w:5,item:'spray',pri:P.water<.5?2.2:1.2});}}}}
export function cleaned(s){s.spa.water=Math.min(1,s.spa.water+.34);}
export function endDay(s){const P=s.spa;P.last={got:Math.round(P.got),lost:Math.round(P.lost),cash:Math.round(P.cash)};P.got=P.lost=P.cash=0;}
// Until December 2026 the sauna was a single option bought once: it becomes the first two levels of the new one.
export function load(s,raw){const d=fresh(),P=raw?.spa&&typeof raw.spa==='object'?raw.spa:{};s.spa={...d,...P};if(!ACCESS[s.spa.acc])s.spa.acc='all';if(!HEAT[s.spa.heat])s.spa.heat='mid';for(const k of ['water','in','room','got','lost','cash'])if(!Number.isFinite(s.spa[k]))s.spa[k]=d[k];s.spa.water=clamp(s.spa.water,0,1);
 if(raw?.modules?.sauna&&!n(s,'sauna')){s.levels.sauna=2;popup(s,'🧖 Votre sauna devient un spa',8,-4,'money');}}
export function act(s,k,v){if(k==='acc'&&ACCESS[v]&&s.spa.acc!==v){s.spa.acc=v;return true;}if(k==='heat'&&HEAT[v]&&s.spa.heat!==v){s.spa.heat=v;return true;}return false;}
const pl=(v,w)=>`${fmtN(v)} ${w}${v>1?'s':''}`;
export function rows(s,shop){const c=seats(s),P=s.spa,L=P.last,list=shop.list(s).filter(u=>u.group==='Spa');
 return [c?{icon:'🧖',name:`${pl(Math.round(P.in),'personne')} pour ${pl(c,'place')}`,sub:L?`Mois dernier : ${pl(L.got,'entrée')}, ${fmtM(L.cash)} de tickets${L.lost>L.got*.05?`, ${fmtN(L.lost)} refusées faute de place`:''}`:'Le premier mois commence.',bar:P.in/c,tone:P.room<.85?'warn':'ok'}:{icon:'🧖',name:'Le coin est libre',sub:'Un premier bain ouvre le spa : les membres y passent après leur séance, des visiteurs viennent exprès.',tone:'warn'},
  ...(c?[{icon:'💧',name:`Eau ${P.water>.75?'claire':P.water>.45?'un peu trouble':'trouble'}`,sub:P.water>.45?'Elle se trouble avec l’affluence. Un robot, vous ou la filtration s’en occupent.':'Les avis baissent et le ticket perd 40 % : entretenez le spa.',bar:P.water,tone:P.water>.75?'ok':P.water>.45?'warn':'bad'},
   {icon:ACCESS[P.acc].icon,name:`Accès : ${ACCESS[P.acc].name.toLowerCase()}`,sub:ACCESS[P.acc].txt,badges:[`ticket ${fmtM(ticket(s))}`],buttons:Object.entries(ACCESS).map(([k,A])=>({label:A.name,act:'spa:acc:'+k,on:P.acc===k}))},
   {icon:HEAT[P.heat].icon,name:`Chaleur : ${HEAT[P.heat].name.toLowerCase()}`,sub:HEAT[P.heat].txt,badges:[`énergie ${fmtM(energy(s)*K.sites(s)*12)} par an`],buttons:Object.entries(HEAT).map(([k,H])=>({label:H.name,act:'spa:heat:'+k,on:P.heat===k}))}]:[]),
  {group:'Bains, sans limite de niveau'},...list.map(u=>({icon:u.icon,name:u.name+(u.level?` · ${pl(u.level*BATHS[u.id].seats,'place')}`:''),sub:u.desc,buttons:[{label:`${u.level?'Agrandir':'Installer'} · ${fmtM(u.price)}`,act:'spa:buy:'+u.id,off:!u.afford}]}))];}
export const diagRow=s=>{const c=seats(s),used=Math.min(c,Math.round(s.spa.in));return c?[placesRow('spa','🧖','Places au spa',c-used,used,0,{sold:'prise'})]:[];};
export const tiles=Object.fromEntries(KEYS.map(k=>[k,()=>[BATHS[k].at[0],BATHS[k].at[1]+(BATHS[k].at[1]<-5?1.85:1.7)]]));
