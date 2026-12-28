// SaaSFront — the automation chains. Each chain is a line of machines that work one after the other: it does as much as its weakest link, and
// what a chain can do is told in customers. Three chains hold the customers the company already has (support, quality, servers); the fourth
// brings new ones. Every level makes a link 30 % stronger for 44 % more money, without limit. Pure rules: the levels live in `s.levels`
// (one entry per link) and saas-engine.js turns the customers held into real work done every second.
export const CHAINS={support:{icon:'🎧',name:'Support',c:'#f2a33a',links:[['tri','📥','Trier','Range les demandes par urgence'],['rep','💬','Répondre','Répond seul aux questions connues'],['ver','✔️','Vérifier','Relit la réponse avant l’envoi']]},
 bugs:{icon:'🐞',name:'Qualité',c:'#3fbf6a',links:[['det','🔍','Détecter','Repère les erreurs avant les clients'],['cor','🔧','Corriger','Propose et applique la correction'],['tes','🧪','Tester','Teste, puis met en ligne']]},
 ops:{icon:'🖥️',name:'Serveurs',c:'#8e5fd0',links:[['bal','🔀','Répartir','Partage le trafic entre les serveurs'],['heb','🗄️','Héberger','Ajoute des serveurs quand il le faut'],['rel','🩹','Relancer','Relance seul ce qui tombe']]},
 sales:{icon:'🤝',name:'Ventes',c:'#e86fa8',links:[['att','📣','Attirer','Fait venir des prospects'],['qua','🔎','Qualifier','Écarte les mauvais prospects'],['dem','🎯','Démontrer','Montre le logiciel'],['sig','✍️','Signer','Fait signer le contrat']]}};
export const HOLD=['support','bugs','ops'],KEYS=Object.keys(CHAINS),STEP=1.3,PRICE=1.44;
export const TOOLS={support:['🧠','Assistant de réponse'],bugs:['🧬','Correcteur maison'],ops:['🛰️','Pilote des serveurs']};
export const LINKS=Object.fromEntries(KEYS.flatMap(k=>CHAINS[k].links.map(([id,icon,name,txt],i)=>[id,{k,i,icon,name,txt}])));
// The levels sold before the chains, and the link each became.
export const FORMER={helpdesk:'rep',qa:'tes',cdn:'bal',servers:'heb',infra:'rel',mkt:'att',crm:'qua',bot:'dem',sign:'sig'};
const FIRST={hold:60,sales:100},BASE={hold:45,sales:35};
const of=k=>k==='sales'?'sales':'hold',lv=(s,id)=>s.levels[id]|0;
// What a link does alone at level n: customers held, or contracts signed in a year.
export const linkCap=(k,n)=>n>0?FIRST[of(k)]*STEP**(n-1):0;
export const linkPrice=(id,n)=>{const v=BASE[of(LINKS[id].k)]*PRICE**n,e=10**Math.max(1,Math.floor(Math.log10(v))-2);return Math.round(v/e)*e;};
export const levelFor=(k,v)=>v<=0?0:v<=FIRST[of(k)]?1:1+Math.ceil(Math.log(v/FIRST[of(k)])/Math.log(STEP)-1e-9);
export const toolMul=(s,k)=>1+.1*(s.tool?.[k]??0);
export const chainCap=(s,k)=>Math.min(...CHAINS[k].links.map(([id])=>linkCap(k,lv(s,id))))*toolMul(s,k);
export const spent=s=>{let t=0;for(const id of Object.keys(LINKS))for(let i=0;i<lv(s,id);i++)t+=linkPrice(id,i);return t;};
// Raising a whole chain: every link under the level that follows its weakest one.
export function chainPlan(s,k){const L=CHAINS[k].links.map(([id])=>id),t=Math.min(...L.map(id=>lv(s,id)))+1,ids=L.filter(id=>lv(s,id)<t);return {ids,to:t,price:ids.reduce((a,id)=>a+linkPrice(id,lv(s,id)),0)};}
// An older save: each former level becomes its link, and the new links start where they must be to hold the customers of the day (`need`: {chain: customers or contracts}).
export function convert(levels,need){const L={};for(const [id,l] of Object.entries(LINKS)){const old=Object.keys(FORMER).find(k=>FORMER[k]===id);L[id]=Math.max(Math.min(999,Math.max(0,(old?levels?.[old]:0)|0)),need[l.k]>25?levelFor(l.k,need[l.k]):0);}return L;}
