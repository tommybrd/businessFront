// « Implantations »: a trade of the group grows from its home market to the region, the country and the world. Pure rules, no DOM and no storage:
// holding.js keeps the record `e` ({c:{[kind]:…}}) and moves the money, hq-expand.js draws it.
//  - The home market is the one of rivals.js: the business the player runs. A good rating there sells better in every other site.
//  - Three scales, each with three markets. Building a site takes months, buying one is dearer but immediate, a franchise is cheap and only
//    pays a royalty. A site sells poorly as long as the trade has not been adapted to its market.
//  - What holds it back: a market saturates towards 60 %, a head office that is too small slows every site, and each scale has conditions.
//  - Every trade has its own figures (TRADE): software opens fast but sells nothing without a translation, hotels are slow and keep more, etc.
// One month of the network lasts one day of play of the trade. Amounts are yearly, and scale with `F`, what an ordinary site sells in a year.
import {MONTHS,corpTax} from './finance.js';
export const FMIN=60e3,FMAX=250e3,F0=98e3,CAP=.6,FULL=55;
export const SCALES=[{id:'loc',n:'Local',f:'locale',i:'🏠'},{id:'reg',n:'Régional',f:'régionale',i:'🏞️',cost:120e3/F0,need:[40,'local'],what:'le siège régional',go:'Ouvrir la région'},
 {id:'nat',n:'National',f:'nationale',i:'🚆',cost:600e3/F0,need:[15,'régional'],what:'la marque et la centrale d’achats',go:'Ouvrir le pays'},{id:'mon',n:'Mondial',f:'mondiale',i:'🌍',cost:6e6/F0,need:[10,'national'],what:'les filiales, les langues et les paiements',go:'Ouvrir le monde'}];
export const UNIT={reg:1,nat:10,mon:100},NOTE=4;
const DELAY={reg:[3,1],nat:[5,2],mon:[8,3]};
// The nine markets: scale, size (in ordinary sites), and how close its habits are to home (1: the same).
export const MARKETS={r1:{sc:'reg',size:24.5,fit:1},r2:{sc:'reg',size:14.3,fit:1},r3:{sc:'reg',size:9.2,fit:1},
 sud:{sc:'nat',size:347,fit:1,n:'Grand Sud',i:'☀️',t:'Le plus gros marché du pays'},ouest:{sc:'nat',size:286,fit:1,n:'Façade ouest',i:'🌊',t:'Un public familial et fidèle'},est:{sc:'nat',size:184,fit:.95,n:'Nord et Est',i:'🌲',t:'Des clients des pays voisins'},
 eur:{sc:'mon',size:11200,fit:.9,n:'Europe',i:'🇪🇺',t:'Habitudes proches des vôtres'},amn:{sc:'mon',size:16300,fit:.8,n:'Amérique du Nord',i:'🌎',t:'Grand marché, clients exigeants'},asi:{sc:'mon',size:19400,fit:.65,n:'Asie-Pacifique',i:'🌏',t:'Marché jeune, tout est à adapter'}};
const SHARES0={r1:[22,17,12],r2:[26,15,9],r3:[18,14,8],sud:[24,16,9],ouest:[21,18,11],est:[19,13,10],eur:[18,12,9],amn:[27,19,8],asi:[16,13,9]};
// By trade. one/many: what is opened; cost, time: against an ordinary site; marg: what is left of a sale; roy: share of the sales of a franchise;
// raw: how well a site sells before any adaptation; syn: sites of a same market that help each other. reg: its three regional markets; riv: 27 competitors.
export const TRADE={
 arcade:{one:'restaurant',many:'restaurants',fit:'Carte et goûts locaux',trait:'Un restaurant rapporte vite et se franchise bien.',cost:1,time:1,marg:.22,roy:.11,raw:.6,
  reg:[['Zones commerciales','🛍️','Des familles, surtout le week-end'],['Gares et autoroutes','🚉','Des clients pressés, toute l’année'],['Parcs de loisirs','🎡','Des groupes et des soirées']],
  riv:'Le Bun Pressé|Pain & Braise|La Cantine à Lulu|Grill 21|Cheddar Club|La Frite Dorée|Chez Marcel Grill|Double Steak|Le Petit Cornet|Grillades de France|Tablée Rapide|Maison Burger|Bun Atlantique|La Bonne Frite|Pique & Grille|Steak & Cie|Le Grand Comptoir|Estaminet Express|Nordic Grill|Bistro Union|Pan Burger|Big Oak Burgers|Maple Diner|Route Nine Grill|Sakura Buns|Harbour Grill|Lotus Kitchen'},
 camping:{one:'camping',many:'campings',fit:'Langues et saisons',trait:'Le bord de mer remplit l’été, la montagne vend deux saisons.',cost:1,time:1,marg:.24,roy:.1,raw:.6,
  reg:[['Bord de mer','🏖️','Très demandé l’été'],['Montagne','⛰️','Deux saisons, été et neige'],['Campagne et lacs','🌾','Calme, terrains moins chers']],
  riv:'Sable & Pins|La Vague Bleue|Azur Plein Air|Les Alpages|Camp des Cimes|Le Refuge|Verte Rive|Les Roseaux|La Prairie|Soleil Vacances|Domaines du Sud|Pinède & Cie|Atlantis|Dunes & Cie|Les Embruns|Forêts & Lacs|Rhin Loisirs|Grand Air|Continental Camp|Parcs du Fjord|Nordic Tents|Big Pine Parks|Wagon Trail|Lakeside Camps|Sakura Outdoor|Pacific Tents|Green Valley'},
 saas:{one:'équipe',many:'équipes',fem:1,fit:'Traduction, lois, support de nuit',trait:'Rien à construire : on ouvre vite, mais sans traduction on ne vend presque rien.',cost:.6,time:.5,marg:.25,roy:.18,raw:.4,
  reg:[['Commerces','🛒','Des petites équipes, des prix serrés'],['Artisans','🔧','Peu équipés, très fidèles'],['Professions libérales','⚖️','Moins nombreux, mais ils paient bien']],
  riv:'CaisseFacile|Comptoir Numérique|Boutik|Devis Express|Chantier Clair|L’Atelier Web|Cabinet Net|Agenda Plus|Dossier Zen|Gestio|Nuage Sud|Pilotea|Océan Data|Ouest Logiciels|Marée Haute|Rhin Software|Nord Digital|Clé en Main|Eurodesk One|Papyra|Blauwolke|Clearpoint Suite|Redwood Desk|Ledgerly One|Sakura Systems|Koala Desk|Bamboo Works'},
 tube:{one:'chaîne',many:'chaînes',fem:1,fit:'Doublage et sujets',trait:'Une chaîne coûte peu, mais chaque langue demande son doublage et ses sujets.',cost:.5,time:.5,marg:.22,roy:.08,raw:.35,
  reg:[['Sport amateur','⚽','Tous les clubs du coin'],['Cuisine de pays','🍲','Un public plus âgé, très fidèle'],['Sorties et patrimoine','🏰','Suivi surtout l’été']],
  riv:'Terrain TV|Crampons|Vestiaire|Mamie Cuisine|La Marmite|Recettes d’Ici|Vieilles Pierres|Week-end Malin|Balades|Soleil TV|La Bande du Sud|Mistral Média|Vents d’Ouest|Marée Média|La Petite Équipe|Nord Direct|Canal des Forges|Frontière TV|Continent Studio|Aurora Clips|Piccolo Média|Sunset Stories|Maple Media|Front Porch|Neko Studio|Reef Media|Lotus Channel'},
 logi:{one:'dépôt',many:'dépôts',fit:'Douanes et flotte',trait:'Les dépôts d’un même marché se passent les colis : plus il y en a, mieux chacun travaille.',cost:1,time:1,marg:.17,roy:.09,raw:.6,syn:.3,
  reg:[['Ports','🚢','Gros volumes, horaires stricts'],['Vallées de montagne','⛰️','Peu de monde, longues tournées'],['Plaines agricoles','🌾','De gros envois à la récolte']],
  riv:'Quai Nord|Marine Fret|Docks & Cie|Transalp|Col Express|Les Muletiers|Agri Transport|La Moisson|Route Verte|Sud Messagerie|Garrigue Fret|Cap Colis|Bretons du Fret|Atlantic Colis|Les Routiers d’Ouest|Ardenne Express|Flandre Fret|Rhin Cargo|Continental Cargo|Danube Freight|Baltik Line|Prairie Haul|Big River Freight|Coastline Cargo|Hoshi Freight|Monsoon Cargo|Southern Reef Line'},
 bakery:{one:'boutique',many:'boutiques',fem:1,fit:'Recettes locales',trait:'Petites boutiques, petite marge : c’est le métier où la franchise paie le mieux.',cost:.7,time:.7,marg:.16,roy:.14,raw:.6,
  reg:[['Marchés couverts','🧺','Des habitués, tôt le matin'],['Gares','🚉','Du café à emporter toute la journée'],['Parcs d’affaires','🏢','Des déjeuners, cinq jours sur sept']],
  riv:'Le Panier Doré|Les Halles Gourmandes|Au Blé d’Antan|Quai du Café|Express & Mie|Le Dernier Wagon|Midi Pile|La Pause|Tartines & Co|Fournil du Soleil|La Fougasse|Olive & Levain|Le Kouign|Beurre Salé|Pain des Dunes|Le Bretzel d’Or|Maison Flamande|Les Quatre Farines|Brot & Kaffee|Forno Vivo|La Miga|Maple Bakehouse|Corner Crumb|Golden Loaf|Mugi Bakery|Banyan Coffee|Coral Café'},
 hotel:{one:'hôtel',many:'hôtels',fit:'Étoiles et plateformes',trait:'Cher et long à construire, mais c’est lui qui garde la plus grande part de ses recettes.',cost:1.7,time:1.6,marg:.3,roy:.09,raw:.65,
  reg:[['Bord de mer','🏖️','Plein l’été, calme l’hiver'],['Montagne','⛰️','Deux saisons bien remplies'],['Vignobles','🍇','Des séjours courts et chers']],
  riv:'Hôtel de la Plage|Le Grand Large|Les Mouettes|Le Chamois|Hôtel des Neiges|Les Edelweiss|Le Clos|Relais des Vignes|La Treille|Riviera Séjours|Mas & Bastides|Les Lauriers|Phare Hôtels|Les Marées|Ty Repos|Maisons du Rhin|Le Beffroi|Hôtels des Forêts|Continental Stay|Kloster Hotels|Villa Serena|Redwood Lodges|Maple Inn|Blue Ridge Stay|Hana Ryokan|Coral Bay Hotels|Jade Garden'},
 gym:{one:'salle',many:'salles',fem:1,fit:'Formules et horaires',trait:'La même salle plaît partout : s’adapter compte moins que dans les autres métiers.',cost:1.1,time:1,marg:.22,roy:.1,raw:.75,
  reg:[['Zones commerciales','🛍️','Le parking fait la différence'],['Campus','🎓','Des étudiants, des petits prix'],['Entreprises','🏢','Le midi et le soir']],
  riv:'Tonic Center|Forme & Cie|La Salle|Campus Forme|Vitalité|Le Vestiaire|Pause Muscle|Bureau Actif|Le Second Souffle|Azur Forme|Palestra Sud|Olympe|Force Ouest|Iode Forme|Les Rameurs|Haltères & Cie|Nord Athlétic|La Fabrique|Kraftraum|Vigor Club|Nordic Move|Big Oak Fitness|Lakeside Gyms|Iron Prairie|Dojo Fit|Harbour Fit|Lotus Move'},
 btp:{one:'agence',many:'agences',fem:1,fit:'Normes et matériaux',trait:'Une agence coûte peu et rapporte peu par chantier : il en faut beaucoup, aux normes de chaque pays.',cost:.5,time:1,marg:.12,roy:.05,raw:.5,
  reg:[['Maisons individuelles','🏠','Beaucoup de petits chantiers'],['Écoles et mairies','🏫','Des appels d’offres réguliers'],['Fermes et hangars','🚜','De grands volumes, simples à bâtir']],
  riv:'Toits & Murs|Maisons Lenoir|Le Bon Mortier|Bâti Public|Les Compagnons|Préau & Cie|Hangars Dubois|Charpente 33|Granges & Fils|Sud Bâtir|Pierre Sèche|Les Maçons du Midi|Granit Ouest|Ardoise & Bois|Cap Construction|Brique & Cie|Nord Structure|Les Bâtisseurs du Rhin|Kontinent Bau|Edilizia Nova|Nordbygg|Prairie Builders|Big Oak Construction|Lakefront Works|Kawa Build|Reef Construction|Bamboo Structures'}};
const IDS=Object.keys(MARKETS),RIV=Object.fromEntries(Object.entries(TRADE).map(([k,T])=>[k,T.riv.split('|')]));
export const marketsOf=sc=>IDS.filter(id=>MARKETS[id].sc===sc);
export const rivalsOf=(kind,id)=>{const i=IDS.indexOf(id);return RIV[kind].slice(3*i,3*i+3);};
export function infoOf(kind,id){const M=MARKETS[id],i=['r1','r2','r3'].indexOf(id),R=i<0?null:TRADE[kind].reg[i];return R?{...M,n:R[0],i:R[1],t:R[2]}:M;}
// ---- The record ----
const clamp=(v,a,b)=>Math.max(a,Math.min(b,Number.isFinite(v)?v:a)),pos=v=>Number.isFinite(v)&&v>0?v:0,int=v=>Math.max(0,Math.floor(pos(v)));
export const siteYear=y=>clamp(y,FMIN,FMAX);
export const fresh=(F=F0)=>({F:siteYear(F),scope:0,dir:1,t:0,y:{n:0,net:0},paid:0,mk:Object.fromEntries(IDS.map(id=>[id,{own:0,fr:0,ad:0,q:[],riv:SHARES0[id].slice()}]))});
// The book of a network: one line a month (what `month` closes), the last twelve. inv: what the business spent on it (sites, works, equipment…).
export const BOOK=['own','roy','cost','pay','cx','work','tax','net','inv'];
// Notes what the treasury of the trade has just spent on this network; the next closed month carries it.
export const spent=(c,n)=>{if(n>0)c.sp=pos(c.sp)+n;};
export const newExp=()=>({at:null,c:{}});
export function fixExp(e){if(!e||typeof e!=='object')e=newExp();if(!Number.isFinite(e.at))e.at=null;if(!e.c||typeof e.c!=='object')e.c={};
 for(const [k,c0] of Object.entries(e.c)){if(!TRADE[k]||!c0||typeof c0!=='object'){delete e.c[k];continue;}const c=c0,d=fresh(c.F);c.F=d.F;c.scope=clamp(c.scope|0,0,3);c.dir=Math.max(1,c.dir|0);c.t=clamp(c.t,0,1);c.y=c.y&&c.y.n>=0?{n:c.y.n|0,net:+c.y.net||0}:d.y;c.paid=pos(c.paid);c.sp=pos(c.sp);if(c.cx)c.cx=typeof c.cx==='object'?{s:clamp(c.cx.s,1,1.8),sv:clamp(c.cx.sv,0,.3),ex:clamp(c.cx.ex,0,1),pay:pos(c.cx.pay),dg:c.cx.dg?1:0}:null;c.pt=c.pt&&typeof c.pt==='object'?{s:clamp(c.pt.s,.1,8),gr:clamp(c.pt.gr,0,.5)}:null;
  c.bk=(Array.isArray(c.bk)?c.bk:[]).filter(b=>b&&typeof b==='object').slice(-MONTHS).map(b=>Object.fromEntries(BOOK.map(q=>[q,Number.isFinite(b[q])?b[q]:0])));
  const mk=c.mk&&typeof c.mk==='object'?c.mk:{};c.mk=Object.fromEntries(IDS.map(id=>{const m=mk[id]??{};return [id,{own:int(m.own),fr:int(m.fr),ad:int(m.ad),q:(Array.isArray(m.q)?m.q:[]).filter(j=>j&&(j[0]==='own'||j[0]==='fr')&&j[1]>0&&j[2]>0),riv:Array.isArray(m.riv)&&m.riv.length===3&&m.riv.every(v=>v>0)?m.riv:SHARES0[id].slice()}];}));}
 return e;}
// ---- What the network sells and leaves in a year. `note`: the rating of the business (0 to 5) ----
const siteOf=c=>.8*c.F;
export const perf=(kind,id,ad)=>1-(1-TRADE[kind].raw*MARKETS[id].fit)*.6**ad;
export const sitesOf=c=>IDS.reduce((t,id)=>t+(c.mk[id].own+c.mk[id].fr)*UNIT[MARKETS[id].sc],0);
// The head office: how many sites it can follow. A franchise asks a third of the work.
export const dirCap=c=>Math.round(6*1.7**(c.dir-1)),followed=c=>IDS.reduce((t,id)=>t+(c.mk[id].own+.3*c.mk[id].fr)*UNIT[MARKETS[id].sc],0);
export const care=c=>clamp(dirCap(c)/Math.max(1,followed(c)),.5,1);
export const sizeOf=(c,id)=>MARKETS[id].size*c.F;
const quality=note=>.4+.15*clamp(note,1,5);
export function sales(c,kind,id,note){const M=MARKETS[id],m=c.mk[id],n=m.own+m.fr;if(!n)return {all:0,own:0,fr:0};const f=c.net?.f?.[id],own=m.own*(f?.o??1),fr=m.fr*(f?.f??1),w=own+fr;const T=TRADE[kind],one=(c.cx?.s??1)*(c.pt?.s??1)*quality(note)*care(c)*perf(kind,id,m.ad)*UNIT[M.sc]*siteOf(c)*(1+(T.syn??0)*(1-Math.exp(-(n-1)/6))),top=CAP*sizeOf(c,id),all=top*(1-Math.exp(-w*one/top));return {all,own:all*own/w,fr:all*fr/w};}
export const share=(c,kind,id,note)=>100*sales(c,kind,id,note).all/sizeOf(c,id);
export const scaleShare=(c,kind,sc,note)=>{const L=marketsOf(sc);return 100*L.reduce((t,id)=>t+sales(c,kind,id,note).all,0)/L.reduce((t,id)=>t+sizeOf(c,id),0);};
// `c.net` (network.js), when the trade has one, says what its sites are worth: f[market] = {o,f} on the sales, g on the margin; pay: the zone managers.
// rev: what the group takes in; net: what is left after corporate tax.
export function totals(c,kind,note){const p=parts(c,kind,note);return {rev:p.own+p.roy,net:p.net};}
// `c.cx`, when the trade has a committee, is what it does to every site (board.js, holding.js): s on the sales, those extra sales leaving `ex` of
// their price since the sites are already paid for; sv, a share of the own sales, off the costs; pay: its salaries of a year.
// `c.pt`: its trajectory (path.js): s on the sales of every site, gr the share of the sales put into growing faster.
// Following a franchise takes this part of its fee.
export const FOLLOW_COST=.1;
// The same year in detail: sales of the own sites, fees of the franchises, what they cost (following a franchise takes a tenth of its fee),
// the zone managers, the tax; `by`: sales, fees and costs of each market.
export function parts(c,kind,note){const T=TRADE[kind],by={},p={own:0,roy:0,cost:0,pay:c.net?.pay??0,cx:c.cx?.pay??0,by},X=c.cx;for(const id of IDS){const v=sales(c,kind,id,note),roy=T.roy*v.fr,gr=pos(c.pt?.gr),m=T.marg*(c.net?.f?.[id]?.g??1),cost=v.own*(1-m-(X?X.sv+(1-1/X.s)*Math.max(0,X.ex-m):0))+FOLLOW_COST*roy+gr*(v.own+roy);by[id]={own:v.own,roy,cost};p.own+=v.own;p.roy+=roy;p.cost+=cost;}
 const gain=p.own+p.roy-p.cost-p.pay-p.cx;p.tax=MONTHS*corpTax(gain/MONTHS);p.net=gain-p.tax;return p;}
// What one more site would add in a year (what:'own'|'fr'), once open.
export function adds(c,kind,id,note,what='own'){const a=totals(c,kind,note).net,m=c.mk[id];m[what]++;const b=totals(c,kind,note).net;m[what]--;return b-a;}
// ---- Prices ----
const nice=v=>{const e=10**Math.max(2,Math.floor(Math.log10(Math.max(1,v)))-1);return Math.round(v/e)*e;};
const K={own:.55,buy:.95,fr:.2,ad:.25};
export const price=(c,kind,id,what)=>nice(K[what]*TRADE[kind].cost*UNIT[MARKETS[id].sc]*siteOf(c)*(what==='ad'?1.7**c.mk[id].ad:1));
export const dirPrice=c=>nice(.09*siteOf(c)*dirCap(c));
export const enterPrice=(c,i=c.scope+1)=>nice(SCALES[i].cost*c.F);
export const delayOf=(kind,id,what)=>Math.max(1,Math.round(DELAY[MARKETS[id].sc][what==='own'?0:1]*TRADE[kind].time));
// ---- What the player does. `spend(n)` takes the money from the treasury of the trade (false when it cannot) ----
// home: the share of the home market, in %.
export const heldShare=(c,kind,i,note,home)=>i===0?pos(home):scaleShare(c,kind,SCALES[i].id,note);
export const ready=(c,kind,note,home)=>c.scope<3&&note>=NOTE&&heldShare(c,kind,c.scope,note,home)>=SCALES[c.scope+1].need[0];
export function enter(c,kind,note,home,spend){if(!ready(c,kind,note,home)||!spend(enterPrice(c)))return false;c.scope++;return true;}
export const isOpen=(c,id)=>SCALES.findIndex(s=>s.id===MARKETS[id].sc)<=c.scope;
export const canBuy=(c,kind,id,note)=>share(c,kind,id,note)<FULL&&Math.max(...c.mk[id].riv)>2.01;
// Buys up to n sites (stops at the first refusal). Returns how many.
export function act(c,kind,id,what,n,note,spend){const m=c.mk[id];if(!m||!K[what]||!isOpen(c,id))return 0;
 if(what==='ad'){if(!(m.own+m.fr+m.q.length)||!spend(price(c,kind,id,'ad')))return 0;m.ad++;return 1;}
 let k=0;const p=price(c,kind,id,what);n=clamp(Math.floor(n),1,100);
 while(k<n){if(what==='buy'&&!canBuy(c,kind,id,note))break;if(!spend(p))break;k++;if(what==='buy'){m.own++;const i=m.riv.indexOf(Math.max(...m.riv));m.riv[i]=Math.max(2,m.riv[i]-100*UNIT[MARKETS[id].sc]*siteOf(c)/sizeOf(c,id));}}
 if(k&&what!=='buy'){const d=delayOf(kind,id,what),j=m.q.find(q=>q[0]===what&&q[1]===d);if(j)j[2]+=k;else m.q.push([what,d,k]);}return k;}
export function growDir(c,spend){if(!spend(dirPrice(c)))return false;c.dir++;return true;}
// ---- Time ----
// The end of a month: the sites under way open, the profit of the month is returned (after tax).
// `each`: the decisions of the network (network.js), played once the new sites are open; what it returns was spent on top.
export function month(c,kind,note,each){for(const m of Object.values(c.mk)){for(const j of m.q)j[1]--;for(const j of m.q)if(j[1]<=0)m[j[0]]+=j[2];m.q=m.q.filter(j=>j[1]>0);}
 const work=each?.(kind,c)??0,P=parts(c,kind,note),net=P.net/MONTHS-work,r=v=>Math.round(v);c.y.n++;c.y.net+=net;c.paid+=net;if(c.hqN>0&&c.bk?.length>=MONTHS)c.hqN--;
 c.bk=[...(c.bk??[]),{own:r(P.own/MONTHS),roy:r(P.roy/MONTHS),cost:r(P.cost/MONTHS),pay:r(P.pay/MONTHS),cx:r(P.cx/MONTHS),work:r(work),tax:r(P.tax/MONTHS),net:r(net),inv:r(c.sp??0)}].slice(-MONTHS);c.sp=0;return net;}
// info: {kind:{note, sec}} of the trades the group runs (sec: seconds of a month). paid(kind,net,year): year is the total of the year when one ends.
export function tick(e,now,info,paid,each){if(e.at==null||now<e.at)e.at=now;const dt=Math.min(60,(now-e.at)/1000);e.at=now;
 for(const [kind,c] of Object.entries(e.c)){const I=info[kind];if(!I||!c.scope)continue;c.t+=dt/I.sec;while(c.t>=1){c.t--;const net=month(c,kind,I.note,each);let y=null;if(c.y.n>=MONTHS){y=c.y.net;c.y={n:0,net:0};}paid(kind,net,y);}}
 return e;}
// ---- The « network » levels CaféFront, HotelFront, LogiFront, GymFront and BuildFront used to sell: each made sales and costs × 1.35.
// They become sites that sell as much as what the business loses: regional ones first, then the country and the world. `year`: its turnover of a year, network included.
const NETBASE={bakery:20000,btp:400000};
export const netMult=n=>1.35**n;
export const netSpent=(kind,n)=>{let t=0;for(let i=0;i<n;i++)t+=Math.round((NETBASE[kind]??25000)*1.9**i/5)*5;return t;};
export function convert(e,kind,n,year,note=NOTE){const k=netMult(n),home=pos(year)/k,had=e.c[kind],c=e.c[kind]??=fresh(home||F0),was=totals(c,kind,note).rev,want=was+(pos(year)>0?pos(year)-home:(k-1)*siteOf(c));
 if(!had)c.F=siteYear(home||F0);c.scope=Math.max(1,c.scope);const sync=()=>{while(dirCap(c)<followed(c))c.dir++;};
 for(let i=0;i<4000&&(totals(c,kind,note).rev<want||!sitesOf(c));i++){const sc=SCALES[c.scope].id,L=marketsOf(sc).filter(id=>share(c,kind,id,note)<48);
  if(!L.length){if(c.scope>=3)break;c.scope++;continue;}const id=L.sort((a,b)=>share(c,kind,a,note)-share(c,kind,b,note))[0],m=c.mk[id];m.ad=Math.max(2,m.ad);m.own+=sc==='mon'?5:1;sync();}
 return c;}
