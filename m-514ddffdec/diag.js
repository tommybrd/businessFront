// « Diagnostic : le stock à vendre ». In every business it only shows what customers can buy right now: how much is ready, how much fits, and what
// runs out. Not how it is made: machines, staff and supplies belong to the other panels. Same shape everywhere:
// {headline, summary:[[name,value]], rows:[{id,icon,label,value,fill 0..1 (the bar),ratio 1-fill,status ok|warn|bad,note}]}. Read from the real state
// of the game, never changing it. `E` is the engine of the business.
const pct=v=>Math.round(v*100)+' %',one=v=>v.toFixed(1).replace('.',','),num=v=>Math.round(v).toLocaleString('fr-FR'),pl=(n,w)=>`${num(n)} ${w}${n>1?'s':''}`,c01=v=>Math.max(0,Math.min(1,Number.isFinite(v)?v:0));
const RANK={bad:0,warn:1,ok:2};
export const saleRow=(id,icon,label,value,fill,status,note)=>({id,icon,label,value,fill:c01(fill),ratio:1-c01(fill),status,note,staff:null});
// Goods on a shelf: empty is red, below a quarter is a warning. miss: share of the time the shelf stood empty (when the game measures it).
export function goods(id,icon,label,n,cap,miss=0,note=''){const f=cap>0?n/cap:0,st=n<1?'bad':f<.25||miss>=.24?'warn':'ok';
 return saleRow(id,icon,label,`${num(n)} / ${num(cap)}`,f,st,note||(n<1?'Rien à vendre : les clients repartent sans.':(f<.25?'Bientôt vide.':'De quoi servir.')+(miss>=.05?` Vide ${pct(miss)} du temps ces derniers jours.`:'')));}
// Places to rent (rooms, pitches, machines): sold is good, free can be sold, out: neither (dirty, broken).
export function places(id,icon,label,free,sold,out,words={}){const all=free+sold+out,w={sold:'occupée',out:'inutilisable',...words},s=n=>n>1?'s':'';if(!all)return saleRow(id,icon,label,'aucune',0,'bad','Rien à proposer à ceux qui en cherchent.');
 return saleRow(id,icon,label,`${num(free)} libre${s(free)} / ${num(all)}`,free/all,out&&!free?'bad':!free||out/all>=.34?'warn':'ok',!free&&!out?'Complet : tout est vendu.':!sold&&!out?'Rien n’est encore pris.':`${pl(sold,w.sold)}${out?`, ${num(out)} ${w.out}${w.out.endsWith('r')?'':s(out)}`:''}.`);}
export function saleDiag(rows,summary,fine='Il y a de quoi vendre partout.',more={}){rows.sort((a,b)=>RANK[a.status]-RANK[b.status]||a.fill-b.fill);const no=rows.filter(r=>r.status==='bad'),low=rows.filter(r=>r.status==='warn'),say=L=>L.slice(0,3).map(r=>`${r.icon} ${r.label}`).join(', ')+(L.length>3?`, et ${L.length-3} de plus`:'');
 return {headline:no.length?`Urgent : ${say(no)}`:low.length?`À surveiller : ${say(low)}`:fine,rows,summary,list:[],...more};}
// ---- BurgerFront: the shelves of the counter.
const ICON={fries:'🍟',burger:'🍔',soda:'🥤',icecream:'🍦',nuggets:'🍗',salad:'🥗',coffee:'☕'};
export function arcadeDiag(s,E){const L=s.lastDay,g=E.topGripe(s),rows=Object.keys(ICON).filter(k=>E.shelfOpen(s,k)).map(k=>goods(k,ICON[k],E.SHELVES[k].name,s.shelves[k],E.shelfCap(s,k),s.short[k]??0));
 return saleDiag(rows,[['Clients servis hier',String(L?.served??0)],['Partis sans être servis',String(L?.lost??0)],['Partis, trop cher',String(L?.dear??0)],['Avis',one(s.rep)+' ★'],...(g?[['Plainte la plus fréquente',g.text]]:[])],'Le comptoir est bien garni.');}
// ---- CampingFront: the pitches, the shelves of the shop and the dishes ready at the restaurant.
const SHOP={bread:'🥖',ice:'🍦',drink:'🥤',cream:'🧴',gas:'🔥',souv:'🎁'};
export function campingDiag(s,E){const L=s.lastDay,on=k=>!!s.unlocked[k],open=E.openPitches(s),sold=E.occupied(s),out=s.pitches.filter((p,i)=>p.by==null&&(p.trash>0||p.down)&&E.pitchOpen(s,i)).length;
 const rows=[places('full','⛺','Emplacements',Math.max(0,open-sold-out),sold,Math.min(out,Math.max(0,open-sold)),{sold:'occupé',out:'à nettoyer'})];
 if(on('shop'))for(const k of Object.keys(SHOP))if(E.shelfOpen(s,k)&&(k!=='bread'||on('bakery')))rows.push(goods(k,SHOP[k],E.SHELVES[k].name,s.shop[k],E.shelfCap(s,k)));
 if(on('resto')){const r=s.resto;for(const [k,i,t] of [['fries','🍟','Frites du restaurant'],['steak','🥩','Steaks du restaurant']])rows.push(saleRow('r'+k,i,t,pl(r[k],k==='fries'?'portion':'steak'),r[k]/6,r[k]<1?'bad':r[k]<2?'warn':'ok',r[k]<1?'Rien de prêt : les clients attendent.':'De quoi servir.'));}
 const m=E.avgMood(s);return saleDiag(rows,[['Arrivées hier',String(L?.arrivals??0)],['Partis fâchés hier',String(L?.lost??0)],['Humeur moyenne',m==null?'—':Math.round(m)+' %'],['Note','★ '+one(s.rep)]]);}
