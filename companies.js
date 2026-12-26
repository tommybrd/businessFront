// "Entreprises" menu shared by the games: one card per business, with where the player stands in each one (read from its
// local save, read-only; `cost` is what founding it from the HQ costs, 0 for the first business). Each business is its own page with its own save; this only links them. Adding a business is one line.
import {holdingMoney,groupReport} from './holding.js';
import {kindOf,keyOf,knownIds,hrefOf,labelOf} from './instances.js';
import {money as fmtM,num as fmtN} from './money.js';
export const COMPANIES=[
 {id:'arcade',name:'BurgerFront',icon:'🍔',kind:'Restaurant-ferme',href:'./arcade.html',key:'flux-arcade-v1',cost:0,floor:'#f0a43a',intro:'Cultivez, grillez, servez : un restaurant de burgers sans fin.'},
 {id:'camping',name:'CampingFront',icon:'🌴',kind:'Camping du Paradis ★★★',href:'./camping.html',key:'flux-camping-v1',cost:500,floor:'#8fd16a',day:'Épisode',intro:'Soleil, ragots et karaoké : dirigez un camping de vacances, façon sitcom.'},
 {id:'saas',name:'SaaSFront',icon:'💻',kind:'Logiciel SaaS',href:'./saas.html',key:'flux-saas-v1',cost:900,floor:'#9fc2e8',intro:'Codez, corrigez, supportez : faites grossir une start-up de logiciel par abonnement.'},
 {id:'tube',name:'TubeFront',icon:'🎬',kind:'Chaîne YouTube',href:'./tube.html',key:'flux-tube-v1',cost:700,floor:'#e8a8a0',intro:'Idées, tournage, montage, publication : devenez youtubeur et grimpez en abonnés.'},
 {id:'logi',name:'LogiFront',icon:'🚚',kind:'Logistique & livraison',href:'./logi.html',key:'flux-logi-v1',cost:800,floor:'#a9bccb',intro:'Une carte, onze villes, des délais : conduisez, composez vos tournées et choisissez vos véhicules.'},
 {id:'bakery',name:'CaféFront',icon:'🥐',kind:'Café-boulangerie',href:'./bakery.html',key:'flux-bakery-v1',cost:400,floor:'#e9c99a',intro:'Planifiez vos fournées heure par heure : ni vitrine vide, ni pain rassis, ni four qui brûle.'},
 {id:'hotel',name:'HotelFront',icon:'🏨',kind:'Hôtel',href:'./hotel.html',key:'flux-hotel-v1',cost:1000,floor:'#cdb8e0',intro:'Construisez votre hôtel chambre par chambre, fixez les tarifs et soignez chaque clientèle : les avis décident du reste.'},
 {id:'gym',name:'GymFront',icon:'🏋️',kind:'Salle de sport',href:'./gym.html',key:'flux-gym-v1',cost:900,floor:'#9fd8b4',intro:'Placez vos machines, programmez vos cours et tenez l’heure de pointe pour garder vos membres.'},
 {id:'btp',name:'BuildFront',icon:'🏗️',kind:'BTP',href:'./btp.html',key:'flux-btp-v1',cost:1200,floor:'#e0c48c',intro:'Gagnez des appels d’offres et bâtissez étage par étage, avec la météo et les délais contre vous.'}];
const CSS=`#cobtn,#qgbtn{border:0;border-radius:12px;background:#ffffffe8;padding:9px 13px;font:inherit;font-size:14px;font-weight:800;color:#26343f;cursor:pointer;box-shadow:0 3px 0 #0002}
#copanel{position:fixed;right:12px;bottom:max(64px,calc(env(safe-area-inset-bottom) + 64px));z-index:7;width:min(360px,calc(100vw - 24px));max-height:calc(100vh - 140px);overflow:auto;background:#fffffff5;color:#26343f;border-radius:16px;box-shadow:0 8px 30px #0003;padding:14px;box-sizing:border-box}
#copanel header{display:flex;justify-content:space-between;align-items:center;font-size:16px}#copanel header button{border:0;background:#eef2f4;border-radius:8px;width:30px;height:30px;font-size:14px;cursor:pointer}#copanel p{margin:8px 0;font-size:12.5px;color:#5b6a73}
.cocard{display:grid;grid-template-columns:44px 1fr;gap:2px 10px;align-items:center;margin-top:8px;padding:10px;border-radius:12px;border:2px solid #dde4e8;background:#fff;color:inherit;text-decoration:none}.cocard.here{border-color:#2f9e4f;background:#effaf1}
.cocard .ico{grid-row:span 3;font-size:34px;text-align:center}.cocard b{font-size:15px}.cocard small{color:#6b7a84;font-weight:700}.cocard .go{font-weight:800;font-size:13px;color:#2b6fd6}.cocard.here .go{color:#2f9e4f}
#qgbtn{text-decoration:none;display:inline-block}
@media(max-width:600px){#qgbtn{font-size:14px;padding:10px 10px;white-space:nowrap}#cobtn{font-size:14px;padding:10px 10px;white-space:nowrap}#copanel{bottom:calc(max(10px,env(safe-area-inset-bottom)) + 52px)}}`;
// What the other save says, in a few words (a business never opened has no save).
function summary(c,id=c.id){try{const raw=localStorage.getItem(keyOf(id));if(!raw)return 'Pas encore ouverte · gratuite';const o=JSON.parse(raw);if(typeof o?.money!=='number')return 'Partie en cours';return `${c.day??'Jour'} ${o.day??1} · ${fmtM(o.money)}`;}catch{return 'Partie en cours';}}
export function mountCompanies(currentId,dock,session=()=>null){
 const st=document.createElement('style');st.textContent=CSS;document.head.append(st);
 const qg=document.createElement('a');qg.id='qgbtn';qg.href='./hq.html?from='+currentId;qg.title='Retourner au QG du groupe';qg.setAttribute('aria-label','Retour au QG');qg.textContent=matchMedia('(max-width:600px)').matches?'🏛️':'🏛️ QG';dock.prepend(qg);
 const btn=document.createElement('button');btn.id='cobtn';btn.type='button';btn.title='Changer d’entreprise';btn.setAttribute('aria-label','Mes entreprises');qg.after(btn);
 const phone=matchMedia('(max-width:600px)'),label=()=>btn.textContent=phone.matches?'🏢':'🏢 Entreprises';label();phone.addEventListener?.('change',label);
 const panel=document.createElement('section');panel.id='copanel';panel.hidden=true;panel.setAttribute('aria-label','Mes entreprises');document.body.append(panel);
 const render=()=>{panel.textContent='';const head=document.createElement('header'),b=document.createElement('b');b.textContent='🏢 Mes entreprises';const x=document.createElement('button');x.type='button';x.textContent='✕';x.setAttribute('aria-label','Fermer');x.onclick=()=>panel.hidden=true;head.append(b,x);
  const p=document.createElement('p');p.textContent='Chaque entreprise a sa propre partie et sa propre caisse, sauvegardées sur cet appareil : vous retrouvez l’autre exactement où vous l’avez laissée.';panel.append(head,p);
  const hm=holdingMoney();if(hm!=null){const h=document.createElement('p');h.style.fontWeight='800';h.textContent=`🏛️ Trésorerie du QG : ${fmtM(hm)} — chaque entreprise a sa propre caisse ; les virements se font au QG (🏦 Banque).`;panel.append(h);}
  const G=groupReport(),pc=x=>`+${Math.round((x-1)*100)} %`,ex=document.createElement('div');ex.className='cocard here';ex.style.gridTemplateColumns='1fr';
  const t=document.createElement('b');t.textContent='🤝 Échanges du groupe';const l1=document.createElement('small'),l2=document.createElement('small');
  l1.textContent=G.syn.burger>1?`🌴→🍔 Les vacanciers du camping ${G.camping.stars}★ remplissent BurgerFront : affluence ${pc(G.syn.burger)}.`:'🌴→🍔 Un camping classé 3★ ou plus enverra ses vacanciers chez BurgerFront (affluence en hausse).';
  l2.textContent=G.syn.menu>1?`🍔→🌴 Le menu BurgerFront au restaurant du camping : repas vendus ${pc(G.syn.menu)}.`:'🍔→🌴 Dès le 3ᵉ jour de BurgerFront, son menu s’affiche au restaurant du camping (repas mieux vendus).';
  ex.append(t,l1,l2);panel.append(ex);
  const code=session();if(code){const m=document.createElement('p');m.textContent=`👥 Partie à plusieurs en cours (code ${code}) : vous pouvez passer d’une entreprise à l’autre, les autres joueurs aussi. La partie vous suit.`;m.style.fontWeight='800';panel.append(m);}
  // Every business of the group (several of the same kind are listed one by one), in the order of the catalogue.
  const list=knownIds().sort((a,b)=>COMPANIES.findIndex(c=>c.id===kindOf(a))-COMPANIES.findIndex(c=>c.id===kindOf(b)));
  for(const id of list){const c=COMPANIES.find(c=>c.id===kindOf(id));if(!c)continue;const here=id===currentId,a=document.createElement(here?'div':'a');a.className='cocard'+(here?' here':'');if(!here)a.href=hrefOf(c.href,id);
   const ico=document.createElement('span');ico.className='ico';ico.textContent=c.icon;const n=document.createElement('b');n.textContent=labelOf(id)+' · '+c.kind;const s=document.createElement('small');s.textContent=c.intro;const go=document.createElement('span');go.className='go';go.textContent=here?'Vous êtes ici':summary(c,id)+' → Y aller';a.append(ico,n,s,go);panel.append(a);}};
 btn.addEventListener('click',()=>{panel.hidden=!panel.hidden;if(!panel.hidden){render();for(const id of ['handspanel','teampanel','bankpanel','multipanel','reviewspanel','gestionpanel','diagpanel'])document.getElementById(id)&&(document.getElementById(id).hidden=true);}});
 for(const id of ['multi','bankbtn','hands','team','reviews','gestion'])document.getElementById(id)?.addEventListener('click',()=>panel.hidden=true);
 return {close:()=>panel.hidden=true};}
