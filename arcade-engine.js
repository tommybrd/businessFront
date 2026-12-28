// BurgerFront (alpha, dist/arcade*): the player walks around a burger farm-restaurant, carries stacks of goods by hand from the field,
// the farm and the deliveries to the machines and the shelves, serves customers, collects cash and spends it on unlock
// tiles. Helpers and robots take over the same loops. Every chain can be scaled up forever through levelled upgrades.
// The simulation runs in real seconds; the 3D view only draws this state.
import {track} from './idle.js';
import {DAY,OPEN,isOpen,hourOf,dayMul,openHours,openLen,drainMul,restHours,REF_HOURS,CLEAN_OK,priceMul,visitMul,shop,recordOrder,review,cleanliness,wipe,stepManage,openDay,fixManage,foldAds,act,MANAGE,rivals} from './arcade-manage.js';
export * from './arcade-manage.js';
export const SAVE_SCHEMA=2,RADIUS=1.05,PLAYER_R=.32;
export const ITEMS={potato:{name:'Pomme de terre'},fries:{name:'Frites',price:4},raw:{name:'Steak cru'},steak:{name:'Steak grillé'},burger:{name:'Burger',price:9},
 cup:{name:'Gobelet'},soda:{name:'Soda',price:3},beef:{name:'Bœuf'},milk:{name:'Lait'},icecream:{name:'Glace',price:6},tray:{name:'Plateau sale'},
 chicken:{name:'Poulet'},nuggets:{name:'Nuggets',price:5},lettuce:{name:'Salade'},salad:{name:'Salade composée',price:6},beans:{name:'Café en grains'},coffee:{name:'Café',price:3}};
export const PRODUCTS=['fries','burger','soda','icecream','nuggets','salad','coffee'];
// Machines turn one input into output after `time` seconds (`yield` outputs per input). `needs`: unlock that opens it.
export const STATIONS={
 fryer:{name:'Friteuse',in:'potato',out:'fries',time:1.4,inCap:24,outCap:20,pos:[-2,-8.4],baskets:2},
 grill:{name:'Grill',in:'raw',out:'steak',time:1.6,inCap:24,outCap:20,pos:[2.2,-8.4],needs:'grill'},
 burger:{name:'Poste burger',in:'steak',out:'burger',time:1.8,inCap:24,outCap:16,pos:[6.2,-8.4],needs:'burger'},
 soda:{name:'Machine à soda',in:'cup',out:'soda',time:1,inCap:24,outCap:20,pos:[10.8,-9.2],needs:'soda'},
 butcher:{name:'Boucherie',in:'beef',out:'raw',time:2.4,inCap:12,outCap:30,yield:3,pos:[-3.6,5.2],needs:'farm'},
 nugget:{name:'Friteuse à nuggets',in:'chicken',out:'nuggets',time:1.6,inCap:24,outCap:20,pos:[-8.6,-11.6],needs:'nuggets'},
 saladbar:{name:'Bar à salades',in:'lettuce',out:'salad',time:1.2,inCap:20,outCap:16,pos:[-8.6,-14.8],needs:'salad'},
 coffee:{name:'Machine à café',in:'beans',out:'coffee',time:1,inCap:24,outCap:20,pos:[-8.6,-18],needs:'coffee'},
 icecream:{name:'Machine à glaces',in:'milk',out:'icecream',time:1.8,inCap:20,outCap:16,pos:[14.8,-8.4],needs:'dessert'}};
// Each kind of machine grows two ways: levels (capacity and speed, +25 % each) bought on the floor behind it, and more machines of the same
// kind bought in the 🏭 Usine panel (`s.copies`). The machines of a kind share its two trays, so robots, belts and players use them as one; each
// brings its own rate and capacity, and a breakdown stops only one of them.
export const BACK_ROW=-14.6;
export const UNIT_BASE={fryer:900,grill:1100,burger:1300,soda:900,nugget:1100,saladbar:900,coffee:800,icecream:1300},UNIT_GROWTH=1.7;
export const units=(s,id)=>1+(s.copies?.[id]|0);
export const unitsUp=(s,id)=>Math.max(1,units(s,id)-(s.stations[id]?.broken?1:0));
export const unitAvailable=(s,id)=>id in UNIT_BASE&&stationOpen(s,id);
export const unitPriceAt=(s,id,n)=>Math.round(UNIT_BASE[id]*UNIT_GROWTH**n*lineMul(s,id));
export const unitPrice=(s,id)=>unitPriceAt(s,id,units(s,id)-1);
export function buyUnit(s,id){if(!unitAvailable(s,id))return false;const p=unitPrice(s,id);if(wallet(s)<p)return false;spend(s,p);s.copies??={};s.copies[id]=units(s,id);popup(s,`${STATIONS[id].name} ×${units(s,id)}`,STATIONS[id].pos[0],STATIONS[id].pos[1],'info');return true;}
// Where the machines stand: the big ones line up behind the first one, the small ones (nuggets, salads, coffee) share its worktop. Past UNITS_SHOWN the sign counts them.
export const UNITS_SHOWN=4,COLUMN=['fryer','grill','burger','soda','icecream'],UNIT_STEP=1.25;
export const unitPos=(id,i)=>{const [x,z]=STATIONS[id].pos;return COLUMN.includes(id)?[x,z-UNIT_STEP*Math.min(i,UNITS_SHOWN-1)]:[x,z];};
const LINE={fryer:'lvFryer',grill:'lvGrill',burger:'lvBurger',soda:'lvSoda',butcher:'lvButcher'};
// Saves from the time of "Friteuse 2", "Grill 3"…: those extra machines are folded into levels (one extra machine = 4 levels).
const EXTRA={fryer:['fryer2','fryer3'],grill:['grill2','grill3'],burger:['burger2','burger3'],soda:['soda2','soda3']};
export const baseOf=id=>STATIONS[id].base??id;
export const SHELVES={fries:{name:'Frites',pos:[1,-3.2],cap:24},burger:{name:'Burgers',pos:[3.4,-3.2],cap:20,needs:'burger'},soda:{name:'Sodas',pos:[-.4,-3.2],cap:20,needs:'soda'},icecream:{name:'Glaces',pos:[4.8,-3.2],cap:16,needs:'dessert'},
 nuggets:{name:'Nuggets',pos:[-2.2,-3.2],cap:16,needs:'nuggets'},salad:{name:'Salades',pos:[-3.5,-3.2],cap:12,needs:'salad'},coffee:{name:'Cafés',pos:[-4.8,-3.2],cap:14,needs:'coffee'}};
// Deliveries that refill by themselves: meat crates and cup stacks.
export const SOURCES={meat:{name:'Viande livrée',item:'raw',pos:[.1,-10.7],cap:10,every:2.2,needs:'grill'},cups:{name:'Gobelets',item:'cup',pos:[13,-10.6],cap:20,every:.9,needs:'soda'},
 milk:{name:'Lait livré',item:'milk',pos:[16.6,-11.4],cap:12,every:1.6,needs:'dessert'},
 chicken:{name:'Poulet livré',item:'chicken',pos:[-6,-12.4],cap:10,every:2.4,needs:'nuggets'},beans:{name:'Café livré',item:'beans',pos:[-6,-17.4],cap:12,every:1.8,needs:'coffee'}};
// Registers along the counter: each has its own queue, serving spot (kitchen side), cashier place and cash pile.
export const REGISTERS=[{pos:[6.4,-3.2],serve:[6.4,-4.5],cash:[8,-4.5],cashier:[7.05,-3.95]},{pos:[10.4,-3.2],serve:[10.4,-4.5],cash:[12,-4.5],cashier:[11.05,-3.95]}];
// Self-order kiosks (customer side) and the pickup line in front of the left part of the counter.
export const KIOSKS=[[-.2,1.6],[1.6,1.6],[3.4,1.6],[-2,1.6]],PICKUP=Array.from({length:7},(_,i)=>[-.6+i*.85,-1.95]);
// Pasture south of the field: one spot per cow.
export const COWS=[[-12.4,2.6],[-10.4,2.6],[-12.4,4.6],[-10.4,4.6],[-12.4,6.6],[-10.4,6.6],[-8.8,5.6],[-8.8,7.2]];
export const PASTURE={x0:-13.6,x1:-7.8,z0:1.3,z1:8.2,gate:[3,4.8]};
export const DOOR=[8.4,8],EXIT=[-2,9],MEGAPHONE=[13.6,1.2],MAX_QUEUE=9,KIOSK_QUEUE=4,WORLD={minX:-13.3,maxX:17.2,minZ:-19.9,maxZ:9};
// Terrace tables (eat-in customers leave a dirty tray), the dish sink, the office desk for bills, the robots' charging
// dock, and the drive: a pad by the side window where the orders are put, and the car stop on the road beyond it.
export const TABLES=[[-.4,7.2],[1.5,7.2],[3.4,7.2],[5.3,7.2]],SINK=[6.6,4.6],DESK=[15.8,.6],DOCK=[-4,-15.3];
// Back office in the north-east corner of the kitchen: the safe (cash is stored there) and the bank terminal.
export const SAFE=[15.6,-18.6],ATM=[15.6,-15.4];
export const DRIVE={pad:[15.8,-3.4],road:18.6,stop:-3.4,gap:2.6,cap:12,maxCars:4,patience:75};
export const MEAT=SOURCES.meat.pos,REGISTER=REGISTERS[0].pos,SERVE_SPOT=REGISTERS[0].serve,CASH_SPOT=REGISTERS[0].cash;
export const inZone=([x,z])=>[x-1.25,z+1.55],outZone=([x,z])=>[x+1.25,z+1.55],shelfZone=([x,z])=>[x,z-1.3];
export const CARD_FEE=.02,KIOSK_ORDER=3,PICKUP_STEP=.35;
const plot=(i,x,z,zone,tier)=>({id:i,x,z,zone,...(tier?{tier}:{}),grow:Math.random(),ripe:false});
// The salad greenhouse: two more beds per level (they exist from the start, hidden until the level is bought).
const SERRE=[[-12.8,-16.6,1],[-11.2,-16.6,1],[-12.8,-18.4,2],[-11.2,-18.4,2]];

// One-off unlocks: dashed tiles on the floor, each shown once the previous step (`after`) is bought.
export const UNLOCKS=[
 {id:'field2',name:'Champ +6',price:30,pos:[-10.8,-2],after:null},
 {id:'bag',name:'Grand sac',price:45,pos:[-4.4,-1.6],after:'field2'},
 {id:'grill',name:'Grill + viande',price:90,pos:[2.2,-10.4],after:'cashier'},
 {id:'burger',name:'Poste burger',price:140,pos:[6.2,-10.4],after:'grill'},
 {id:'shoes',name:'Baskets',price:70,pos:[-4.4,1.2],after:'bag'},
 {id:'terminal1',name:'Terminal CB',price:90,pos:[8.4,-1.2],after:'cashier'},
 {id:'megaphone',name:'Mégaphone',price:50,pos:MEGAPHONE,after:'cashier'},
 {id:'water',name:'Arrosage',price:120,pos:[-10.8,-10.4],after:'helper'},
 {id:'fastFryer',name:'Friteuse turbo',price:180,pos:[-5,-9.8],after:'helper'},
 {id:'meat2',name:'Livraison viande +',price:160,pos:[4.2,-12.7],after:'helper2'},
 {id:'fastKitchen',name:'Grill + burger turbo',price:320,pos:[8.2,-11.2],after:'helper2'},
 {id:'soda',name:'Machine à soda',price:250,pos:[10.8,-9.2],after:'burger'},
 {id:'farm',name:'Ferme + boucherie',price:400,pos:[-6.2,1.6],after:'grill'},
 {id:'register2',name:'Caisse 2',price:260,pos:[10.4,-1.2],after:'cashier'},
 {id:'terminal2',name:'Terminal CB 2',price:120,pos:[8.4,-1.2],after:'register2'},
 {id:'shelf2',name:'Grandes étagères',price:150,pos:[-3.6,3],after:'register2'},
 {id:'crewBags',name:'Sacs des aides',price:300,pos:[-5,-9.8],after:'helper3'},
 {id:'terrace',name:'Terrasse 4 tables',price:350,pos:[2.4,5.4],after:'register2'},
 {id:'dessert',name:'Glaces + lait',price:600,pos:[14.8,-8.4],after:'soda'},
 {id:'drive',name:'Drive',price:500,pos:DRIVE.pad,after:'register2'},
 {id:'safe',name:'Coffre-fort',price:300,pos:SAFE,after:'register2'},
 {id:'tubes',name:'Tubes à billets',price:700,pos:[13.4,-17.6],after:'safe'},
 {id:'bank',name:'Fourgon blindé',price:400,pos:ATM,after:'safe'},
 {id:'nuggets',name:'Nuggets + poulet',price:450,pos:[-7.2,-9.9],after:'burger'},
 {id:'salad',name:'Potager + bar à salades',price:400,pos:[-11.4,-11.4],after:'field2'},
 {id:'coffee',name:'Machine à café',price:300,pos:[-6.4,-19],after:'cashier'}];

// Staff used to be bought as floor tiles; these ids are only kept so that the oldest saves (and the quick late-game saves of the checks) still replay them.
export const STAFF_IDS=['cashier','helper','helper2','helper3','helper4','sodaHelper','farmer','cashier2','busboy','dessertHelper','driveHelper','collector','robotPotato','robotFries','robotMeat','robotSteak','robotBurger','robotCups','robotSoda','robotMilk','robotIce'];
// Levelled upgrades: bought again and again, each level dearer (price = base × growth^level). This is the endless scale.
const SAC_ASIDE=[-6.2,3.5]; // the lockers hide its usual place
export const LEVELS=[
 {id:'sac',name:'Sac',after:'bag',base:150,growth:1.6,pos:s=>lvl(s,'casiers')?SAC_ASIDE:[-4.4,-1.6],tip:'+6 objets portés'},
 {id:'prix',name:'Recettes premium',after:'burger',base:400,growth:1.8,pos:[13.6,-1],tip:'+10 % sur les prix du marché'},
 {id:'stock',name:'Stockage',after:'shelf2',base:300,growth:1.7,pos:[-3.6,3],tip:'+50 % de stock partout'},
 {id:'cuisine',name:'Cuisine rapide',after:'fastKitchen',base:500,growth:1.7,pos:[.1,-12.7],tip:'Machines 15 % plus rapides'},
 {id:'lvFryer',name:'Friteuse',after:'fastFryer',base:300,growth:1.45,pos:[-2,BACK_ROW],tip:'+25 % de capacité et de cadence'},
 {id:'lvGrill',name:'Grill',after:'fastKitchen',base:400,growth:1.45,pos:[2.2,BACK_ROW],tip:'+25 % de capacité et de cadence'},
 {id:'lvBurger',name:'Poste burger',after:'fastKitchen',base:450,growth:1.45,pos:[6.2,BACK_ROW],tip:'+25 % de capacité et de cadence'},
 {id:'lvSoda',name:'Machine à soda',after:'soda',base:350,growth:1.45,pos:[10.8,BACK_ROW],tip:'+25 % de capacité et de cadence'},
 {id:'chickenFeed',name:'Alimentation du poulet',after:'nuggets',base:260,growth:1.6,pos:[-6,-14.2],tip:'Poulet livré plus vite, +3 en stock, friteuse à nuggets plus rapide'},
 {id:'meatFeed',name:'Viande en gros',after:'meat2',base:260,growth:1.55,pos:[4.2,-12.7],tip:'Viande livrée 19 % plus vite, +6 en stock'},
 {id:'lvButcher',name:'Boucherie',after:'farm',base:300,growth:1.45,pos:[-5.9,4.2],tip:'+25 % de capacité et de cadence'},
 {id:'cupFeed',name:'Gobelets en gros',after:'soda',base:240,growth:1.55,pos:[13,BACK_ROW],tip:'Gobelets livrés 19 % plus vite, +6 en stock'},
 {id:'milkFeed',name:'Lait en citerne',after:'dessert',base:260,growth:1.55,pos:[16.5,-13.4],tip:'Lait livré 19 % plus vite, +4 en stock, machine à glaces plus rapide'},
 {id:'saladFert',name:'Engrais du potager',after:'salad',base:240,growth:1.6,pos:[-9.9,-14.7],tip:'Salades 15 % plus vite, bar à salades plus rapide'},
 {id:'serre',name:'Serre à salades',after:'salad',base:520,growth:1.7,pos:[-9.9,-17.9],tip:'Deux carrés de salade en plus'},
 {id:'beanRoast',name:'Café en grains',after:'coffee',base:280,growth:1.6,pos:[-5.3,-16.3],tip:'Grains livrés plus vite, +3 en stock, machine à café plus rapide'},
 {id:'cows',name:'Vache',after:'farm',base:250,growth:1.5,pos:[-6.2,1.6],tip:'Une vache de plus'},
 {id:'kiosk',name:'Borne',after:'register2',base:300,growth:1.45,pos:s=>nextSpot(s,'kiosk'),tip:'Commande et paiement CB en libre-service : autant que vous voulez'},
 {id:'retrait',name:'Comptoir retrait',short:'Comptoir',after:'register2',show:s=>kioskCount(s)>0,base:900,growth:1.6,pos:[8.4,-1.2],tip:'+1 bras robot'},
 {id:'casiers',name:'Casiers retrait',short:'Casiers',after:'register2',show:s=>kioskCount(s)>0,base:1200,growth:1.6,pos:[-5.7,-.6],tip:'+4 casiers'},
 {id:'table',name:'Table',after:'terrace',base:140,growth:1.3,pos:s=>nextSpot(s,'table'),tip:'Une table de plus en terrasse (2 places)'},
 {id:'spuds',name:'Parcelle',after:'field2',base:70,growth:1.3,pos:s=>nextSpot(s,'spud'),tip:'Un carré de pommes de terre de plus'}];
export const lvl=(s,id)=>s.levels[id]??0;
export const levelPrice=(s,L)=>Math.round(L.base*L.growth**lvl(s,L.id));

// ---- Endless space ----
// Kiosks, tables, cows and beds can be bought without limit. Each new one takes the free cell nearest to its anchor (never on something that
// already stands there), the world grows to hold it, and the choice is saved in `s.slots` so that it never moves afterwards.
const PITCH={kiosk:1.9,table:2.1,cow:1.9,spud:1.75,leaf:1.75},CLEAR={kiosk:1.35,table:1.5,cow:1.2,spud:1.5,leaf:1.5};
const ANCHOR={kiosk:[1.6,3.4],table:[2.4,6.2],cow:[-10.2,5],spud:[-9.2,-5],leaf:[-12,-15.8]};
const WORLD0={...WORLD},SLOT_KINDS=Object.keys(PITCH);
const PLOT_SPOTS=[...Array.from({length:9},(_,i)=>[-12.4+(i%3)*1.6,-7.6+Math.floor(i/3)*1.6]),...Array.from({length:6},(_,i)=>[-12.4+(i%3)*1.6,-2.8+Math.floor(i/3)*1.6]),[-12.8,-13],[-11.2,-13],[-12.8,-14.8],[-11.2,-14.8],...SERRE.map(([x,z])=>[x,z])];
let fixedCache=null;const cellCache={};
function fixedSpots(){if(fixedCache)return fixedCache;const p=[],add=a=>{if(Array.isArray(a)&&a.length===2&&a.every(Number.isFinite))p.push(a);};
 for(const d of Object.values(STATIONS)){add(d.pos);add(inZone(d.pos));add(outZone(d.pos));}
 for(const d of Object.values(SHELVES))add(d.pos);for(const d of Object.values(SOURCES))add(d.pos);for(const R of REGISTERS){add(R.pos);add(R.serve);add(R.cash);}
 KIOSKS.forEach(add);TABLES.forEach(add);COWS.forEach(add);PLOT_SPOTS.forEach(add);[SINK,DESK,DOCK,DOOR,EXIT,MEGAPHONE,DRIVE.pad,SAFE,ATM].forEach(add);
 for(const u of UNLOCKS)add(u.pos);for(const L of LEVELS)add(L.pos);add(SAC_ASIDE);
 for(let i=0;i<9;i++)add([-1+i*.85,-1.95]);
 return fixedCache=p;}
const inRect=(x,z,[x0,z0,x1,z1])=>x>=x0&&x<=x1&&z>=z0&&z<=z1;
// Parts of the map that must stay free: the counter and kitchen, the drive lane, the entrance corridor, the pasture (except for cows).
const KEEPOUT=[[-5.7,-.9,-.2,2.7],[-9,-21.5,17.6,-2.3],[14,-13,20.5,12],[3.6,5,10,13],[-6,8.2,-.6,13]];
function cellsOf(kind){if(cellCache[kind])return cellCache[kind];const [ax,az]=ANCHOR[kind],pit=PITCH[kind],R=Math.ceil(60/pit),fx=fixedSpots(),out=[];
 for(let i=-R;i<=R;i++)for(let j=-R;j<=R;j++){const x=+(ax+i*pit).toFixed(2),z=+(az+j*pit).toFixed(2);if(Math.abs(x)>70||Math.abs(z)>70)continue;
  if(KEEPOUT.some(r=>inRect(x,z,r)))continue;if(kind!=='cow'&&inRect(x,z,[PASTURE.x0-.5,PASTURE.z0-.5,PASTURE.x1+.5,PASTURE.z1+.5]))continue;
  if(fx.some(([fx0,fz0])=>Math.hypot(x-fx0,z-fz0)<CLEAR[kind]))continue;out.push([x,z,Math.hypot(x-ax,z-az)]);}
 out.sort((a,b)=>a[2]-b[2]);return cellCache[kind]=out;}
// The free cell nearest to the anchor of this kind (pure: looks only at what is already claimed).
export function nextSpot(s,kind){const claimed=[];for(const k of SLOT_KINDS)for(const c of s.slots?.[k]??[])claimed.push([c,PITCH[k]]);const pit=PITCH[kind];
 for(const [x,z] of cellsOf(kind))if(!claimed.some(([c,p])=>Math.hypot(x-c[0],z-c[1])<(p+pit)/2*.92))return [x,z];return [ANCHOR[kind][0],ANCHOR[kind][1]+1];}
export const kioskAt=(s,i)=>i<KIOSKS.length?KIOSKS[i]:s.slots.kiosk[i-KIOSKS.length]??KIOSKS[0];
export const tableAt=(s,i)=>i<TABLES.length?TABLES[i]:s.slots.table[i-TABLES.length]??TABLES[0];
export const cowAt=(s,i)=>i<COWS.length?COWS[i]:s.slots.cow[i-COWS.length]??COWS[0];
export const tableCount=s=>s.unlocked.terrace?TABLES.length+lvl(s,'table'):0;
// Pickup line: seven spots in front of the counter, then more rows as soon as there are more than four kiosks.
export const pickupSpot=i=>i<PICKUP.length?PICKUP[i]:[-.6+((i-PICKUP.length)%7)*.85,-1.95+.85*(1+Math.floor((i-PICKUP.length)/7))];
export const pickupCap=s=>PICKUP.length+2*Math.max(0,kioskCount(s)-4);
// Pickup (click and collect). The counter hands over one order at a time, plus one per arm (level « Comptoir retrait »). The lockers (level « Casiers
// retrait ») take four orders a level and fill one more at a time, even while the customer is still walking; their door is ready when all is inside.
export const armCount=s=>lvl(s,'retrait'),lockerCount=s=>4*lvl(s,'casiers'),LOCKERS={x:-4.6,z:.15,w:.78,cols:5,zone:[-5.7,-.9,-.2,2.7]};
export const lockerCols=s=>Math.min(LOCKERS.cols,lvl(s,'casiers'));
// Where the i-th locker customer waits: along the doors, then behind and beside, clear of the self-service kiosk.
export function lockerSpot(s,i){const n=lockerCols(s),row=[];for(let x=LOCKERS.x+.25;x<LOCKERS.x+n*LOCKERS.w-.05;x+=.7)row.push([x,.98]);const L=[...row,...[[-4.35,1.75],[-3.65,1.75],[-2.95,1.75],[-5.15,.98],[-5.15,1.75],[-4.35,2.5],[-3.65,2.5],[-5.15,2.5]]];return L[Math.min(i,L.length-1)];}
// The lockers need their floor: what an older game had put there moves to the next free cell.
function clearLockers(s){if(!lvl(s,'casiers'))return;for(const k of ['kiosk','table','cow','spud']){const L=s.slots[k];for(let i=0;i<L.length;i++)if(inRect(...L[i],LOCKERS.zone)){L[i]=[1e3,1e3];const c=L[i]=nextSpot(s,k),o=k==='cow'?s.cows[COWS.length+i]:k==='spud'?s.plots.filter(p=>p.xs==='spud')[i]:null;if(o){o.x=c[0];o.z=c[1];}}}}
// Keeps what the levels promise in line with the state: one more kiosk, table, cow or bed means one more slot (and its object) in the world.
export function syncGrowth(s){s.slots??={};for(const k of SLOT_KINDS)s.slots[k]??=[];clearLockers(s);
 const claim=(kind,have,want)=>{while(have()<want){const c=nextSpot(s,kind);s.slots[kind].push(c);}};
 claim('kiosk',()=>KIOSKS.length+s.slots.kiosk.length,kioskCount(s));
 const nt=tableCount(s);claim('table',()=>TABLES.length+s.slots.table.length,nt);while(s.tables.length<nt)s.tables.push({by:null,dirty:false});
 const nc=cowCount(s);claim('cow',()=>COWS.length+s.slots.cow.length,nc);while(s.cows.length<nc){const i=s.cows.length,[x,z]=cowAt(s,i);s.cows.push({id:i,x,z,grow:Math.random()*.5,ready:false});}
 const sp=lvl(s,'spuds');while(s.plots.filter(p=>p.xs==='spud').length<sp){const c=nextSpot(s,'spud');s.slots.spud.push(c);s.plots.push({...plot(s.plots.length,c[0],c[1],2),xs:'spud'});}
 const lf=Math.max(0,lvl(s,'serre')-2);while(s.plots.filter(p=>p.tier>2).length<2*lf){const c=nextSpot(s,'leaf'),tier=3+Math.floor(s.plots.filter(p=>p.tier>2).length/2);s.slots.leaf.push(c);s.plots.push(plot(s.plots.length,c[0],c[1],3,tier));}
 growWorld(s);}
// The playable world and the camera stretch to hold everything that was claimed.
function growWorld(s){Object.assign(WORLD,WORLD0);const all=[...SLOT_KINDS.flatMap(k=>s.slots[k]),...s.plots.map(p=>[p.x,p.z]),...s.cows.map(c=>[c.x,c.z])];
 for(const [x,z] of all){WORLD.minX=Math.min(WORLD.minX,x-2);WORLD.maxX=Math.max(WORLD.maxX,x+2);WORLD.minZ=Math.min(WORLD.minZ,z-2);WORLD.maxZ=Math.max(WORLD.maxZ,z+2);}}


// Robots: each one shuttles back and forth on a single leg of a chain, forever.
export const ROBOTS={robotPotato:{loop:'potato',at:[-7,-6]},robotFries:{loop:'friesRun',at:[-.75,-5.2]},robotMeat:{loop:'meatRun',at:[-.4,-10.4]},robotSteak:{loop:'steakRun',at:[4.2,-6.4]},robotBurger:{loop:'burgerRun',at:[7.4,-5.2]},
 robotCups:{loop:'cupRun',at:[12.2,-9]},robotSoda:{loop:'sodaRun',at:[9.4,-5.6]},robotMilk:{loop:'milkRun',at:[14.6,-10.2]},robotIce:{loop:'iceRun',at:[14.2,-5.6]}};
export const registerOpen=(s,r)=>r===0||!!s.unlocked.register2;
export const stockMul=s=>1+.5*lvl(s,'stock');
export const stationOpen=(s,id)=>!STATIONS[id].needs||!!s.unlocked[STATIONS[id].needs];
export const shelfOpen=(s,k)=>!SHELVES[k].needs||!!s.unlocked[SHELVES[k].needs];
export const sourceOpen=(s,k)=>!!s.unlocked[SOURCES[k].needs];
export const stationTime=(s,id)=>{const b=baseOf(id);return STATIONS[id].time*((b==='fryer'&&s.unlocked.fastFryer)||((b==='grill'||b==='burger')&&s.unlocked.fastKitchen)?.55:1)*.85**lvl(s,'cuisine')/lineMul(s,id)*(CHAIN_LEVEL[id]?.93**lvl(s,CHAIN_LEVEL[id]):1)/unitsUp(s,id);};
const CHAIN_LEVEL={nugget:'chickenFeed',coffee:'beanRoast',saladbar:'saladFert',icecream:'milkFeed'};
const lineMul=(s,id)=>1+.25*(LINE[id]?lvl(s,LINE[id]):0);
export const stationCaps=(s,id)=>({inCap:Math.round(STATIONS[id].inCap*stockMul(s)*lineMul(s,id)*units(s,id)),outCap:Math.round(STATIONS[id].outCap*stockMul(s)*lineMul(s,id)*units(s,id))});
export const shelfCap=(s,k)=>Math.round(SHELVES[k].cap*(s.unlocked.shelf2?1.6:1)*stockMul(s));
// Meat, chicken, coffee beans, cups and milk each have a level that fills their delivery faster and holds more (all but meat and cups speed up their machine too, see stationTime).
const FEED={meat:'meatFeed',chicken:'chickenFeed',beans:'beanRoast',cups:'cupFeed',milk:'milkFeed'},FEED_CAP={meat:6,cups:6,milk:4};
export const sourceCap=(s,k)=>Math.round(((k==='meat'&&s.unlocked.meat2?16:SOURCES[k].cap)+(FEED[k]?(FEED_CAP[k]??3)*lvl(s,FEED[k]):0))*stockMul(s));
const sourceEvery=(s,k)=>(k==='meat'&&s.unlocked.meat2?1.1:SOURCES[k].every)*(FEED[k]?.84**lvl(s,FEED[k]):1)*(s.mkt?.slow?.[k]?2:1);
export const plotOpen=(s,p)=>p.zone===3?!!s.unlocked.salad&&(!p.tier||lvl(s,'serre')>=p.tier):p.zone===1||!!s.unlocked.field2;
export const growTime=(s,p)=>(s.unlocked.water?3.5:6)*(p?.zone===3?.85**lvl(s,'saladFert'):1);
export const COW_TIME=14;
export const cowCount=s=>s.unlocked.farm?2+lvl(s,'cows'):0;
export const kioskCount=s=>lvl(s,'kiosk');
// Market price (raised by the premium recipes) and the price really asked (the player's factor and the promotion, see arcade-manage.js).
export const market=(s,k)=>ITEMS[k].price*(1+.1*lvl(s,'prix'));
export const price=(s,k)=>market(s,k)*priceMul(s,k);
const playerCap=s=>(s.unlocked.bag?12:6)+6*lvl(s,'sac');
// The whole team is robots. A robot has two levels of its own: speed (faster, carries more, battery lasts longer: `vit`, 0 to 8) and
// automation (`auto`: 1 runs the one leg it is given, 2 runs a whole chain, 3 chooses by itself the chain that needs it most).
// They run on a battery and go back to the charging dock when it runs low.
const robotStats=(s,h)=>{const v=h?.vit??0;return {cap:5+2*v+(s.unlocked.crewBags?4:0),speed:3.6*(1+.12*v),battMax:45+15*v};};
export const CHARGE_TIME=6;
// Patience: customers count their wait from the moment they arrive and leave angry past PATIENCE seconds.
export const PATIENCE=60;
const WAITING=['queue','kiosk','pickup'];
// Average wait: the last 20 customers who left (served or not) plus everyone still waiting, so a jam shows at once.
export const avgWait=s=>{const w=[...s.waits,...s.customers.filter(c=>WAITING.includes(c.phase)).map(c=>c.wait)];return w.length?w.reduce((a,b)=>a+b,0)/w.length:0;};
const leftAfter=(s,c)=>{s.waits.push(Math.round(c.wait*10)/10);if(s.waits.length>20)s.waits.shift();};
export const RUSH={length:25,cooldown:85,boost:2.2};
export const traffic=s=>visitMul(s)*(s.rush>0?RUSH.boost:1)*dayMul(s)*(s.syn?.burger??1)*(s.share??1);
// The day (see arcade-manage.js): open from s.hours.open to s.hours.close, then a short night with no new customers. Footfall peaks at lunch
// and dinner. A report of the day is kept when it ends.

export function createArcade(){const s={schema:SAVE_SCHEMA,t:0,money:10,piles:[0,0],fees:0,cardSales:0,cashSales:0,nextId:1,served:0,
 player:{id:0,role:'player',x:-6.4,z:-4.6,heading:0,carry:[],cap:6,speed:4.2,cool:0,moving:false},
 plots:[],cows:[],stations:{},shelves:{fries:0,burger:0,soda:0},sources:{},customers:[],helpers:[],cashiers:[null,null],unlocked:{},levels:{},paid:{},
 rep:2.5,waits:[],lost:0,rush:0,rushCool:0,spawnTimer:2,popups:[]};
 for(let r=0;r<3;r++)for(let c=0;c<3;c++)s.plots.push(plot(s.plots.length,-12.4+c*1.6,-7.6+r*1.6,1));
 for(let r=0;r<2;r++)for(let c=0;c<3;c++)s.plots.push(plot(s.plots.length,-12.4+c*1.6,-2.8+r*1.6,2));
 for(const [x,z] of [[-12.8,-13],[-11.2,-13],[-12.8,-14.8],[-11.2,-14.8]])s.plots.push(plot(s.plots.length,x,z,3));
 for(const [x,z,k] of SERRE)s.plots.push(plot(s.plots.length,x,z,3,k));
 COWS.forEach(([x,z],i)=>s.cows.push({id:i,x,z,grow:Math.random()*.5,ready:false}));
 return fill(s);}
const newDay=()=>({revenue:0,served:0,tips:0,lost:0,bills:0,came:0,dear:0,own:0});
// Fields added since the first saves get their defaults here, for new games and loaded ones alike.
function fill(s){s.guests=[];delete s.replica;fixManage(s);if(!s.plots.some(p=>p.zone===3))for(const [x,z] of [[-12.8,-13],[-11.2,-13],[-12.8,-14.8],[-11.2,-14.8]])s.plots.push(plot(s.plots.length,x,z,3));if(!s.plots.some(p=>p.tier))for(const [x,z,k] of SERRE)s.plots.push(plot(s.plots.length,x,z,3,k));for(const id of Object.keys(STATIONS))s.stations[id]??={in:0,out:0,timer:0,working:false};for(const k of Object.keys(SOURCES))s.sources[k]??={n:0,timer:0};
 if(s.copies){const C={};for(const id of Object.keys(UNIT_BASE)){const n=Math.floor(+s.copies[id]);if(n>0)C[id]=Math.min(n,99);}s.copies=C;}
 for(const [base,ids] of Object.entries(EXTRA)){const k=ids.filter(id=>s.unlocked[id]).length;if(k)s.levels[LINE[base]]=Math.max(s.levels[LINE[base]]??0,4*k);
  for(const id of ids){const o=s.stations[id];if(o){const b=s.stations[base],c=stationCaps(s,base);b.in=Math.min(c.inCap,b.in+(o.in??0));b.out=Math.min(c.outCap,b.out+(o.out??0));delete s.stations[id];}for(const h of s.helpers)if(h.station===id)h.station=null;if(s.event?.id===id)s.event=null;}}
 for(const k of Object.keys(SHELVES))s.shelves[k]??=0;for(const c of s.customers)for(const k of PRODUCTS){c.wants[k]??=0;c.got[k]??=0;}
 s.clock??=OPEN*.15;s.day??=1;s.today={...newDay(),...s.today};s.lastDay??=null;s.report??=0;s.bills??=[];s.supply??=0;s.deskCool??=0;s.event??=null;s.eventTimer??=120;
 s.tables??=TABLES.map(()=>({by:null,dirty:false}));s.short??={};for(const k of PRODUCTS)s.short[k]??=0;s.safe??=0;s.capsules??=[];s.tubeTimer??=0;
 s.drive??={pad:[],cars:[],timer:8,pick:0};syncGrowth(s);
 // The team is robots only: an old human becomes a robot of automation 2 (it ran whole chains), an old robot keeps its leg and takes the level of the former global "Robots" upgrade.
 const oldVit=Math.min(UPG.vit.max,s.levels.robotLvl??0);delete s.levels.robotLvl;let n=0;
 for(const h of s.helpers){n++;if(h.auto==null){const human=!h.robot;h.auto=human?(MISSIONS.find(m=>m.id===h.loop)?.humans?2:1):1;h.vit=human?0:oldVit;if(human){h.robot='robot';h.name='Robot '+n;}}
  h.vit??=0;h.auto=UPG.auto.length+1;const r=robotStats(s,h);h.cap=r.cap;h.speed=r.speed;h.battMax=r.battMax;h.batt??=r.battMax;h.paid??=0;}
 for(const c of s.cashiers)if(c)c.vit??=0;
 return s;}

// Tiles to show now: one-off unlocks whose prerequisite is bought, plus the next level of each levelled upgrade.
// What is bought only ever grows, so the lists that depend on it (tiles, obstacles) are rebuilt when this signature
// changes instead of on every frame. Callers must not modify the arrays they get.
const sig=s=>{let n=0,l=0;for(const k in s.unlocked)if(s.unlocked[k])n++;for(const k in s.levels)l+=s.levels[k];for(const k in s.copies)l+=1e4*s.copies[k];return n+':'+l+':'+s.helpers.length;};
const memo=build=>{const cache=new WeakMap();return s=>{const k=sig(s),c=cache.get(s);if(c&&c.k===k)return c.v;const v=build(s);cache.set(s,{k,v});return v;};};
export const visibleUnlocks=memo(listUnlocks);
function listUnlocks(s){const out=UNLOCKS.filter(u=>!s.unlocked[u.id]&&(!u.after||s.unlocked[u.after])).map(u=>({...u,key:u.id}));
 for(const L of LEVELS){if(!s.unlocked[L.after]||(L.show&&!L.show(s)))continue;const n=lvl(s,L.id);if(L.max!=null&&n>=L.max)continue;
  out.push({id:L.id,level:n+1,key:`${L.id}#${n+1}`,name:n||!L.short?`${L.short??L.name} niv. ${n+1}`:L.name,price:levelPrice(s,L),pos:typeof L.pos==='function'?L.pos(s):L.pos,tip:L.tip});}
 return out;}
export const isUnlocked=(s,id)=>!!s.unlocked[id];
const near=(a,[x,z],r=RADIUS)=>Math.hypot(a.x-x,a.z-z)<r;
const count=(a,k)=>a.carry.filter(c=>c===k).length;
function drop(a,k){const i=a.carry.lastIndexOf(k);if(i<0)return false;a.carry.splice(i,1);return true;}
// Money the player can spend: the account plus the cash stored in the safe (taken from the account first).
export const wallet=s=>s.money+(s.safe??0);
function spend(s,a){const m=Math.min(Math.max(0,s.money),a);s.money-=m;s.safe-=a-m;}
const popup=(s,text,x,z,kind='money')=>{s.popups.push({id:s.nextId++,text,x,z,t:0,kind});};
// The player picks up only the kinds left switched on in their pick filter (all by default); helpers take what their mission needs.
const takes=(a,item)=>a.role==='player'?a.pick?.[item]!==false:a.wants===item;
export const PICKABLE=['potato','fries','raw','steak','burger','cup','soda','beef','milk','icecream','tray','chicken','nuggets','lettuce','salad','beans','coffee'];
export function setPick(s,item,on,a=s.player){a.pick??={};if(item==='all'||item==='none'){for(const k of PICKABLE)a.pick[k]=item==='all';}else if(PICKABLE.includes(item))a.pick[item]=!!on;}
// Put back what someone carries: deliveries and machine outputs take their goods back while they have room; the rest is thrown away.
function putBack(s,list){let back=0;for(const k of list){const src=Object.entries(SOURCES).find(([,d])=>d.item===k);if(src&&sourceOpen(s,src[0])&&s.sources[src[0]].n<sourceCap(s,src[0])){s.sources[src[0]].n++;back++;continue;}
  const st=Object.entries(STATIONS).find(([sid,def])=>def.out===k&&stationOpen(s,sid)&&s.stations[sid].out<stationCaps(s,sid).outCap);if(st){s.stations[st[0]].out++;back++;}}
 return {back,thrown:list.length-back};}
export function emptyHands(s,p=s.player){if(!p.carry.length)return null;const r=putBack(s,p.carry);p.carry=[];popup(s,r.thrown?`🗑️ ${r.back} rangés · ${r.thrown} jetés`:`🗑️ ${r.back} rangés`,p.x,p.z,'info');return r;}

// Furniture and fences the player cannot walk through (axis-aligned boxes [x0,z0,x1,z1]).
export const obstacles=memo(listObstacles);
function listObstacles(s){growWorld(s);const o=[[-5.2,-20.6,17.4,-20.2],[-5.15,-12.6,-4.85,-10.9],[-1.2,-3.65,13.2,-2.75],[DESK[0]-.7,DESK[1]-.4,DESK[0]+.7,DESK[1]+.4]];
 const boxAt=([x,z],w,d)=>o.push([x-w/2,z-d/2,x+w/2,z+d/2]);
 for(const [id,def] of Object.entries(STATIONS))if(stationOpen(s,id)){const [x,z]=def.pos,back=z-unitPos(id,units(s,id)-1)[1];boxAt([x,z-back/2],1.8,1.2+back);}
 for(const [k,def] of Object.entries(SOURCES))if(sourceOpen(s,k))boxAt(def.pos,1.6,1.2);
 for(let i=0;i<kioskCount(s);i++)boxAt(kioskAt(s,i),.8,.6);
 if(lvl(s,'casiers')){const w=lockerCols(s)*LOCKERS.w;o.push([LOCKERS.x,LOCKERS.z-.3,LOCKERS.x+w,LOCKERS.z+.3]);}
 if(s.unlocked.terrace){for(let i=0;i<s.tables.length;i++)boxAt(tableAt(s,i),.9,.9);boxAt(SINK,1.2,.8);}
 if(s.helpers.some(h=>h.robot))boxAt(DOCK,1.2,.6);
 if(s.unlocked.drive)o.push([16.75,-4.5,17.05,-2.3]);
 if(s.unlocked.safe)boxAt(SAFE,1.4,1);if(s.unlocked.bank)boxAt(ATM,.9,.7);
 // Field fence: top, left, bottom (moves with "Champ +6"), and the right side except the gate.
 const zb=s.unlocked.field2?0:-3.15,fx0=-13.6,fx1=-8,t=.12;
 o.push([fx0-t,-8.9-t,fx1+t,-8.9+t],[fx0-t,-8.9,fx0+t,zb],[fx0-t,zb-t,fx1+t,zb+t],[fx1-t,-8.9,fx1+t,-7.2],[fx1-t,zb-1.5,fx1+t,zb]);
 if(s.unlocked.farm){const P=PASTURE;o.push([P.x0-t,P.z0-t,P.x1+t,P.z0+t],[P.x0-t,P.z1-t,P.x1+t,P.z1+t],[P.x0-t,P.z0,P.x0+t,P.z1],[P.x1-t,P.z0,P.x1+t,P.gate[0]],[P.x1-t,P.gate[1],P.x1+t,P.z1]);}
 return o;}
// Push a round body out of every box it overlaps (along the shallowest axis).
function collide(a,boxes,r=PLAYER_R){for(const [x0,z0,x1,z1] of boxes){const cx=Math.max(x0,Math.min(a.x,x1)),cz=Math.max(z0,Math.min(a.z,z1)),dx=a.x-cx,dz=a.z-cz,d=Math.hypot(dx,dz);
  if(d>=r)continue;if(d>1e-6){a.x=cx+dx/d*r;a.z=cz+dz/d*r;continue;}
  const pen=[[a.x-x0+r,-1,0],[x1-a.x+r,1,0],[a.z-z0+r,0,-1],[z1-a.z+r,0,1]].sort((p,q)=>p[0]-q[0])[0];a.x+=pen[1]*pen[0];a.z+=pen[2]*pen[0];}}

// One action per tick of cooldown: harvest, feed a machine, take its output, fill a shelf, pick from a delivery or a cow.
function interact(s,a,dt){a.cool-=dt;if(a.cool>0)return;let did=false;const room=a.carry.length<a.cap;
 if(room)for(const p of s.plots){const item=p.zone===3?'lettuce':'potato';if(p.ripe&&plotOpen(s,p)&&takes(a,item)&&near(a,[p.x,p.z],.85)){p.ripe=false;p.grow=0;a.carry.push(item);did=true;break;}}
 if(!did&&room&&takes(a,'beef'))for(let i=0;i<cowCount(s);i++){const c=s.cows[i];if(c.ready&&near(a,[c.x,c.z],.95)){c.ready=false;c.grow=0;a.carry.push('beef');did=true;break;}}
 if(!did)for(const [id,def] of Object.entries(STATIONS)){if(!stationOpen(s,id))continue;const st=s.stations[id],cap=stationCaps(s,id);
  if(near(a,inZone(def.pos))&&st.in<cap.inCap&&drop(a,def.in)){st.in++;did=true;break;}
  if(room&&near(a,outZone(def.pos))&&st.out>0&&takes(a,def.out)){st.out--;a.carry.push(def.out);did=true;break;}}
 if(!did&&room)for(const [k,def] of Object.entries(SOURCES)){const src=s.sources[k];if(sourceOpen(s,k)&&src.n>0&&near(a,def.pos,1.2)&&takes(a,def.item)){src.n--;a.carry.push(def.item);did=true;break;}}
 if(!did)for(const [k,def] of Object.entries(SHELVES)){if(!shelfOpen(s,k))continue;if(near(a,shelfZone(def.pos))&&s.shelves[k]<shelfCap(s,k)&&drop(a,k)){s.shelves[k]++;did=true;break;}}
 if(!did&&s.unlocked.terrace){if(room&&takes(a,'tray'))s.tables.forEach((t,i)=>{if(!did&&t.dirty&&near(a,tableAt(s,i),1.15)){t.dirty=false;a.carry.push('tray');did=true;}});
  if(!did&&near(a,SINK,1.2)&&drop(a,'tray'))did=true;}
 if(!did&&s.unlocked.drive&&near(a,DRIVE.pad,1.2)&&s.drive.pad.length<DRIVE.cap){const k=PRODUCTS.find(k=>a.carry.includes(k)&&driveNeed(s,k)>0);if(k){drop(a,k);s.drive.pad.push(k);did=true;}}
 if(did)a.cool=.11;}
// Drive: what the cars in line still want of a product, minus what already waits on the pad.
export const driveNeed=(s,k)=>{let n=0;for(const c of s.drive.cars)if(c.phase==='queue')n+=c.wants[k]-c.got[k];for(const x of s.drive.pad)if(x===k)n--;return n;};

function playerExtras(s,a,dt){const calm=dt/(s.pace||1);
 // Walking over a spot on the floor wipes it.
 if(s.dirt.length&&a.moving&&wipe(s,a.x,a.z,.8)&&cleanliness(s)>=100)popup(s,'✨ Sol impeccable',a.x,a.z,'info');
 // Office desk: standing there pays the bills, oldest first, as long as the account covers them.
 s.deskCool-=dt;if(s.deskCool<=0&&near(a,DESK,1.7)){const b=s.bills[0];if(b&&wallet(s)>=b.amount){spend(s,b.amount);s.today.bills+=b.amount;s.bills.shift();s.deskCool=.35;popup(s,`🧾 ${b.label} −${b.amount} $`,DESK[0],DESK[1],'info');}}
 // A broken machine is repaired by standing next to it for a moment, its two trays included (they are 2 m away).
 const ev=s.event;if(ev?.kind==='panne'){const st=s.stations[ev.id];if(st?.broken&&(near(a,STATIONS[ev.id].pos,REPAIR_REACH)||near(a,unitPos(ev.id,st.broken.u??0),REPAIR_REACH))){st.broken.fix+=dt;if(st.broken.fix>=REPAIR){delete st.broken;s.event=null;popup(s,'🔧 Réparé !',a.x,a.z,'info');}}}if(s.unlocked.megaphone&&s.rushCool<=0&&near(a,MEGAPHONE,.9)){s.rush=RUSH.length;s.rushCool=RUSH.cooldown;popup(s,'📣 RUSH !',MEGAPHONE[0],MEGAPHONE[1],'info');}
 REGISTERS.forEach((r,i)=>{if(s.piles[i]>0&&near(a,r.cash,1.2)){const take=Math.round(s.piles[i]);if(s.unlocked.safe)s.safe+=s.piles[i];else s.money+=s.piles[i];s.piles[i]=0;popup(s,`💵 +${take} $${s.unlocked.safe?' → 🔐':''}`,r.cash[0],r.cash[1]);}});
 let on=null;for(const u of visibleUnlocks(s)){if(!near(a,u.pos,.95)||wallet(s)<1)continue;on=u.key;if(a.buyKey!==u.key){a.buyKey=u.key;a.buyT=0;}a.buyT+=calm;if(!(s.paid[u.key]>0)&&a.buyT<BUY_DELAY)break;const left=u.price-(s.paid[u.key]??0),pay=Math.min(left,Math.floor(wallet(s)),Math.max(1,Math.ceil(u.price*calm*1.4)));
  spend(s,pay);s.paid[u.key]=(s.paid[u.key]??0)+pay;if(s.paid[u.key]>=u.price){delete s.paid[u.key];u.level?levelUp(s,u):unlock(s,u);}break;}
 if(!on){a.buyKey=null;a.buyT=0;}}
// Buying needs a deliberate stop: standing on a tile for BUY_DELAY seconds before the first coin goes in, so walking across one
// by accident costs nothing. Once something has been paid into a tile, paying carries on without the wait.
export const BUY_DELAY=1.2;
function unlock(s,u){s.unlocked[u.id]=true;popup(s,`${u.name} !`,u.pos[0],u.pos[1],'info');applyUnlock(s,u.id);}
function applyUnlock(s,id){s.player.cap=playerCap(s);if(id==='shoes')s.player.speed=5.6;
 if(id==='cashier')s.cashiers[0]=cashierAt(0);if(id==='cashier2')s.cashiers[1]=cashierAt(1);
 if(id==='helper'||id==='helper3')s.helpers.push(helper(s,'fries'));if(id==='helper2'||id==='helper4')s.helpers.push(helper(s,'burger'));
 if(id==='sodaHelper')s.helpers.push(helper(s,'soda'));if(id==='farmer')s.helpers.push(helper(s,'farm'));
 if(id==='busboy')s.helpers.push(helper(s,'trays'));if(id==='dessertHelper')s.helpers.push(helper(s,'dessert'));if(id==='driveHelper')s.helpers.push(helper(s,'drive'));
 if(id==='collector'){const h=helper(s,'cashRun');h.name='Convoyeur';h.x=SAFE[0]-1.5;h.z=SAFE[1]+1.5;s.helpers.push(h);}
 if(ROBOTS[id])s.helpers.push(robot(s,id));
 if(id==='crewBags')for(const h of s.helpers)h.cap=robotStats(s,h).cap;}
function levelUp(s,u){s.levels[u.id]=lvl(s,u.id)+1;popup(s,`${u.name} !`,u.pos[0],u.pos[1],'info');applyLevel(s,u.id);}
function applyLevel(s,id){s.player.cap=playerCap(s);syncGrowth(s);
 if(id==='equipe'){const chains=['fries','burger',...(s.unlocked.soda?['soda']:[]),...(s.unlocked.farm?['farm']:[])],worst=PRODUCTS.filter(k=>shelfOpen(s,k)).sort((a,b)=>s.short[b]-s.short[a])[0];
  const loop=s.short[worst]>.08?CHAIN_OF[worst]:chains[(lvl(s,'equipe')-1)%chains.length];s.helpers.push(helper(s,loop));popup(s,`👷 → ${MISSIONS.find(m=>m.id===loop)?.icon??''}`,-5,-9.8,'info');}
}
const CHAIN_OF={fries:'fries',burger:'burger',soda:'soda',icecream:'dessert',nuggets:'nuggets',salad:'salad',coffee:'coffee'};
const cashierAt=i=>({x:REGISTERS[i].cashier[0],z:REGISTERS[i].cashier[1],heading:0});

// Helpers repeat a fixed loop of the same actions as the player.
const LOOPS={fries:[{go:'field',until:'full'},{go:'in:fryer'},{go:'out:fryer',take:'fries',until:'full'},{go:'shelf:fries'}],
 burger:[{go:'meat',take:'raw',until:'full'},{go:'in:grill'},{go:'out:grill',take:'steak',until:'full'},{go:'in:burger'},{go:'out:burger',take:'burger',until:'full'},{go:'shelf:burger'}],
 soda:[{go:'cups',take:'cup',until:'full'},{go:'in:soda'},{go:'out:soda',take:'soda',until:'full'},{go:'shelf:soda'}],
 farm:[{go:'cows',until:'full'},{go:'in:butcher'},{go:'out:butcher',take:'raw',until:'full'},{go:'in:grill'}],
 potato:[{go:'field',until:'full'},{go:'in:fryer'}],friesRun:[{go:'out:fryer',take:'fries',until:'full'},{go:'shelf:fries'}],
 meatRun:[{go:'meat',take:'raw',until:'full'},{go:'in:grill'}],steakRun:[{go:'out:grill',take:'steak',until:'full'},{go:'in:burger'}],burgerRun:[{go:'out:burger',take:'burger',until:'full'},{go:'shelf:burger'}],
 cupRun:[{go:'cups',take:'cup',until:'full'},{go:'in:soda'}],sodaRun:[{go:'out:soda',take:'soda',until:'full'},{go:'shelf:soda'}],
 beefRun:[{go:'cows',until:'full'},{go:'in:butcher'}],butcherRun:[{go:'out:butcher',take:'raw',until:'full'},{go:'in:grill'}],
 dessert:[{go:'milk',take:'milk',until:'full'},{go:'in:icecream'},{go:'out:icecream',take:'icecream',until:'full'},{go:'shelf:icecream'}],
 milkRun:[{go:'milk',take:'milk',until:'full'},{go:'in:icecream'}],iceRun:[{go:'out:icecream',take:'icecream',until:'full'},{go:'shelf:icecream'}],
 nuggets:[{go:'chicken',take:'chicken',until:'full'},{go:'in:nugget'},{go:'out:nugget',take:'nuggets',until:'full'},{go:'shelf:nuggets'}],
 salad:[{go:'garden',until:'full'},{go:'in:saladbar'},{go:'out:saladbar',take:'salad',until:'full'},{go:'shelf:salad'}],
 coffee:[{go:'beans',take:'beans',until:'full'},{go:'in:coffee'},{go:'out:coffee',take:'coffee',until:'full'},{go:'shelf:coffee'}],
 chickenRun:[{go:'chicken',take:'chicken',until:'full'},{go:'in:nugget'}],nuggetRun:[{go:'out:nugget',take:'nuggets',until:'full'},{go:'shelf:nuggets'}],
 gardenRun:[{go:'garden',until:'full'},{go:'in:saladbar'}],saladRun:[{go:'out:saladbar',take:'salad',until:'full'},{go:'shelf:salad'}],
 beansRun:[{go:'beans',take:'beans',until:'full'},{go:'in:coffee'}],coffeeRun:[{go:'out:coffee',take:'coffee',until:'full'},{go:'shelf:coffee'}],
 trays:[{go:'tables',until:'full'},{go:'sink'}],drive:[{go:'driveTake'},{go:'drive'}],cashRun:[{go:'tills'},{go:'safe'}]};
const ROBOT_NAMES={robotPotato:'Robot récolte',robotFries:'Robot frites',robotMeat:'Robot viande',robotSteak:'Robot steaks',robotBurger:'Robot burgers',robotCups:'Robot gobelets',robotSoda:'Robot sodas',robotMilk:'Robot lait',robotIce:'Robot glaces'};
function robot(s,id){const r=ROBOTS[id],h={...helper(s,r.loop),auto:UPG.auto.length+1,vit:s.levels.robotLvl??0,name:ROBOT_NAMES[id],x:r.at[0],z:r.at[1]},st=robotStats(s,h);return {...h,...st,batt:st.battMax};}
// Missions the player can give: a robot of automation 2 can run a whole chain, any robot one leg; automation 3 adds "autonomous"; anyone can be put on pause.
export const MISSIONS=[
 {id:'fries',label:'Chaîne frites complète',icon:'🥔→🍟→🛒',humans:true,needs:null},
 {id:'burger',label:'Chaîne burgers complète',icon:'🥩→🍖→🍔→🛒',humans:true,needs:'burger'},
 {id:'soda',label:'Chaîne sodas complète',icon:'🥤→🛒',humans:true,needs:'soda'},
 {id:'farm',label:'Ferme → boucherie → grill',icon:'🐄→🔪→🔥',humans:true,needs:'farm'},
 {id:'potato',label:'Champ → friteuse',icon:'🥔→🍟',needs:null},
 {id:'friesRun',label:'Friteuse → étagère frites',icon:'🍟→🛒',needs:null},
 {id:'meatRun',label:'Viande livrée → grill',icon:'🥩→🔥',needs:'grill'},
 {id:'steakRun',label:'Grill → poste burger',icon:'🍖→🍔',needs:'burger'},
 {id:'burgerRun',label:'Poste burger → étagère',icon:'🍔→🛒',needs:'burger'},
 {id:'cupRun',label:'Gobelets → machine à soda',icon:'🥛→🥤',needs:'soda'},
 {id:'sodaRun',label:'Machine à soda → étagère',icon:'🥤→🛒',needs:'soda'},
 {id:'beefRun',label:'Vaches → boucherie',icon:'🐄→🔪',needs:'farm'},
 {id:'butcherRun',label:'Boucherie → grill',icon:'🔪→🔥',needs:'farm'},
 {id:'dessert',label:'Chaîne glaces complète',icon:'🍼→🍦→🛒',humans:true,needs:'dessert'},
 {id:'milkRun',label:'Lait → machine à glaces',icon:'🍼→🍦',needs:'dessert'},
 {id:'iceRun',label:'Machine à glaces → étagère',icon:'🍦→🛒',needs:'dessert'},
 {id:'chickenRun',label:'Poulet livré → friteuse à nuggets',icon:'🍗→🔥',needs:'nuggets'},
 {id:'nuggetRun',label:'Friteuse à nuggets → étagère',icon:'🍗→🛒',needs:'nuggets'},
 {id:'gardenRun',label:'Potager → bar à salades',icon:'🥬→🥗',needs:'salad'},
 {id:'saladRun',label:'Bar à salades → étagère',icon:'🥗→🛒',needs:'salad'},
 {id:'beansRun',label:'Grains → machine à café',icon:'🫘→☕',needs:'coffee'},
 {id:'coffeeRun',label:'Machine à café → étagère',icon:'☕→🛒',needs:'coffee'},
 {id:'trays',label:'Débarrasser les tables → plonge',icon:'🍽️→🧽',needs:'terrace'},
 {id:'drive',label:'Étagères → drive',icon:'🛒→🚗',needs:'drive'},
 {id:'cashRun',label:'Caisses → coffre-fort',icon:'💵→🔐',humans:true,needs:'safe'},
 {id:'nuggets',label:'Chaîne nuggets complète',icon:'🍗→🛒',humans:true,needs:'nuggets'},
 {id:'salad',label:'Chaîne salades complète',icon:'🥬→🥗→🛒',humans:true,needs:'salad'},
 {id:'coffee',label:'Chaîne cafés complète',icon:'☕→🛒',humans:true,needs:'coffee'},
 {id:'rest',label:'Pause',icon:'💤',needs:null}];
export const AUTO_MISSION={id:'auto',label:'Autonome : la chaîne où ça manque',icon:'🧠',needs:null};
export const missionsFor=(s,h)=>[...(h.auto>=3?[AUTO_MISSION]:[]),...MISSIONS.filter(m=>(!m.humans||h.auto>=2)&&(!m.needs||s.unlocked[m.needs]))];
// Changing a mission restarts the loop; what the worker carries is put back where it was taken (field goods are dropped).
export function assignMission(s,id,loop){const h=s.helpers.find(x=>x.id===id);if(!h)return false;const auto=loop==='auto'&&h.auto>=3;if(auto)loop=autoChain(s);
if(!MISSIONS.some(m=>m.id===loop)||!missionsFor(s,h).some(m=>m.id===loop))return false;h.autoMode=auto;
if(h.cashAmt){s.safe+=h.cashAmt;h.cashAmt=0;h.carry=[];}putBack(s,h.carry);h.carry=[];h.loop=loop;h.step=0;h.idle=0;h.station=null;h.moving=false;return true;}
// The team. Staff are hired and let go in the team panel, never on the floor, and they are all robots: a robot (carries goods) and a till robot
// (one per open till). Each new one costs more than the last; each robot can then be upgraded on its own, in speed and in automation.
// Letting one go gives back part of what it cost, upgrades included.
export const HIRE={robot:{base:200,growth:1.22},cashier:[40,160],refund:.4};
export const UPG={vit:{base:150,growth:1.5,max:Infinity},auto:[450,1400]};
export const AUTO_NAMES=['','Programmé','Polyvalent','Autonome'];
const robotsOf=s=>s.helpers,cashiersOn=s=>s.cashiers.filter(Boolean).length;
export const hirePrice=(s,kind)=>kind==='robot'?Math.round(HIRE.robot.base*HIRE.robot.growth**robotsOf(s).length):HIRE.cashier[Math.min(1,cashiersOn(s))];
const robotMissions=s=>MISSIONS.filter(m=>!m.humans&&m.id!=='rest'&&(!m.needs||s.unlocked[m.needs]));
// Why a kind of robot cannot be hired yet ('' when it can).
export function hireBlock(s,kind){
 if(kind==='cashier')return REGISTERS.some((_,i)=>registerOpen(s,i)&&!s.cashiers[i])?'':'toutes les caisses ont un robot';
 if(kind==='robot'){if(!s.unlocked.field2)return 'achetez d’abord le champ +6';return robotMissions(s).length?'':'aucune mission pour un robot';}
 return 'inconnu';}
// What the next upgrade of a robot costs and why it is not possible ('' when it is): what = 'vit' | 'auto' (a carrying robot, by id) or 'cashier' (a till robot, by till index).
export function upgradePrice(s,what,id){if(what==='cashier'){const c=s.cashiers[id];return c?Math.round(UPG.vit.base*.6*UPG.vit.growth**(c.vit??0)):null;}
 const h=s.helpers.find(x=>x.id===id);if(!h)return null;if(what==='vit')return Math.round(UPG.vit.base*UPG.vit.growth**h.vit);if(what==='auto')return UPG.auto[h.auto-1]??null;return null;}
export function upgradeBlock(s,what,id){const p=upgradePrice(s,what,id);if(p==null){if(what==='cashier')return s.cashiers[id]?'niveau maximum':'inconnu';const h=s.helpers.find(x=>x.id===id);return !h?'inconnu':'niveau maximum';}
 if(what==='cashier'){return s.cashiers[id].vit>=UPG.vit.max?'niveau maximum':'';}if(what==='vit'&&s.helpers.find(x=>x.id===id).vit>=UPG.vit.max)return 'niveau maximum';return '';}
function upgrade(s,what,id){if(upgradeBlock(s,what,id))return false;const price=upgradePrice(s,what,id);if(s.money<price)return false;s.money-=price;
 if(what==='cashier'){const c=s.cashiers[id];c.vit++;c.paid=(c.paid??0)+price;popup(s,`⚡ Caisse niveau ${c.vit}`,c.x,c.z,'info');return true;}
 const h=s.helpers.find(x=>x.id===id);if(what==='vit')h.vit++;else h.auto++;h.paid=(h.paid??0)+price;const r=robotStats(s,h);h.cap=r.cap;h.speed=r.speed;h.battMax=r.battMax;h.batt=r.battMax;
 popup(s,what==='vit'?`⚡ Vitesse ${h.vit}`:`🧠 Automatisation ${h.auto}`,h.x,h.z,'info');return true;}
// A robot of automation 3 on autonomous: the chain that needs hands most, the worst shortage on the shelves first, else the chain with the fewest robots.
function autoChain(s){const chains=['fries',...(s.unlocked.burger?['burger']:[]),...(s.unlocked.soda?['soda']:[]),...(s.unlocked.farm?['farm']:[]),...(s.unlocked.dessert?['dessert']:[]),...(s.unlocked.nuggets?['nuggets']:[]),...(s.unlocked.salad?['salad']:[]),...(s.unlocked.coffee?['coffee']:[])];
 const worst=PRODUCTS.filter(k=>shelfOpen(s,k)).sort((a,b)=>s.short[b]-s.short[a])[0];if(s.short[worst]>.08&&chains.includes(CHAIN_OF[worst]))return CHAIN_OF[worst];
 return chains.slice().sort((a,b)=>robotsOf(s).filter(h=>h.loop===a).length-robotsOf(s).filter(h=>h.loop===b).length)[0];}
// A new robot goes to the leg with the fewest robots on it.
function autoLeg(s){const l=robotMissions(s);return l.slice().sort((a,b)=>robotsOf(s).filter(h=>h.loop===a.id).length-robotsOf(s).filter(h=>h.loop===b.id).length)[0].id;}
function hire(s,kind,loop){if(hireBlock(s,kind))return false;const price=hirePrice(s,kind);if(s.money<price)return false;
 if(kind==='cashier'){const r=REGISTERS.findIndex((_,i)=>registerOpen(s,i)&&!s.cashiers[i]);if(r<0)return false;s.money-=price;s.cashiers[r]={...cashierAt(r),paid:price,vit:0};s.unlocked.cashier=true;if(cashiersOn(s)>=2)s.unlocked.cashier2=true;popup(s,'🤖 Robot caisse en service',REGISTERS[r].cashier[0],REGISTERS[r].cashier[1],'info');return true;}
 const l=loop&&robotMissions(s).some(m=>m.id===loop)?loop:autoLeg(s);s.money-=price;const h={...helper(s,l),x:DOCK[0],z:DOCK[1]+1,paid:price};s.helpers.push(h);const n=s.helpers.length;s.unlocked.helper=true;s.unlocked.robotPotato=true;for(let i=2;i<=4;i++)if(n>=i)s.unlocked['helper'+i]=true;popup(s,'🤖 Robot en service',h.x,h.z,'info');return true;}
function fire(s,kind,id){
 if(kind==='cashier'){const c=s.cashiers[id];if(!c)return false;s.money+=Math.round((c.paid??0)*HIRE.refund);s.cashiers[id]=null;return true;}
 const i=s.helpers.findIndex(h=>h.id===id);if(i<0)return false;const h=s.helpers[i];if(h.cashAmt){s.safe+=h.cashAmt;h.cashAmt=0;h.carry=[];}putBack(s,h.carry);s.money+=Math.round((h.paid??0)*HIRE.refund);s.helpers.splice(i,1);return true;}
// One entry point for the panel and for network guests: ('hire', 'robot'|'cashier' or 'robot:fries'), ('fire', 'helper'|'cashier', id), ('upgrade', 'vit'|'auto'|'cashier', id).
export function manage(s,action,k,n){if(MANAGE.includes(action))return act(s,action,k,n);if(action==='belt')return buyBelt(s,k);if(action==='unit')return typeof k==='string'&&buyUnit(s,k);if(action==='hire'&&typeof k==='string'){const [kind,loop]=k.split(':');return ['robot','cashier'].includes(kind)&&hire(s,kind,loop);}
 if(action==='fire'&&(k==='helper'||k==='cashier')&&Number.isInteger(n))return fire(s,k,n);
 if(action==='upgrade'&&['vit','auto','cashier'].includes(k)&&Number.isInteger(n))return upgrade(s,k,n);return false;}
function helper(s,loop){const n=s.helpers.length+1,auto=UPG.auto.length+1,h={id:s.nextId++,role:'helper',robot:'robot',name:'Robot '+n,auto,vit:0,loop,step:0,x:-5,z:-9.8,heading:0,carry:[],cool:0,moving:false,idle:0,wants:null};const r=robotStats(s,h);return {...h,...r,batt:r.battMax,paid:0};}
function target(s,h){const st=LOOPS[h.loop][h.step],[kind,id]=st.go.split(':'),dist=p=>Math.hypot(p.x-h.x,p.z-h.z);
 if(kind==='garden'){let ripe=null,best=Infinity;for(const p of s.plots)if(p.zone===3&&p.ripe&&s.unlocked.salad){const d=dist(p);if(d<best){best=d;ripe=p;}}return ripe?[ripe.x,ripe.z]:[-12,-13.9];}
 if(kind==='field'){let ripe=null,best=Infinity;for(const p of s.plots)if(p.ripe&&(p.zone===1||s.unlocked.field2)&&p.zone!==3){const d=dist(p);if(d<best){best=d;ripe=p;}}return ripe?[ripe.x,ripe.z]:[-10.8,-5.2];}
 if(kind==='cows'){const c=s.cows.slice(0,cowCount(s)).filter(c=>c.ready).sort((a,b)=>dist(a)-dist(b))[0];return c?[c.x,c.z]:[-9.4,4.6];}
 if(kind==='tables'){const i=s.tables.map((t,i)=>i).filter(i=>s.tables[i].dirty).sort((a,b)=>Math.hypot(tableAt(s,a)[0]-h.x,tableAt(s,a)[1]-h.z)-Math.hypot(tableAt(s,b)[0]-h.x,tableAt(s,b)[1]-h.z))[0];return i==null?[2.4,5.9]:[tableAt(s,i)[0],tableAt(s,i)[1]-.75];}
 if(SOURCES[kind]&&kind!=='meat'&&kind!=='cups'&&kind!=='milk')return SOURCES[kind].pos;
 if(kind==='sink')return SINK;if(kind==='drive')return [DRIVE.pad[0]-.6,DRIVE.pad[1]];if(kind==='milk')return SOURCES.milk.pos;
 if(kind==='meat')return SOURCES.meat.pos;if(kind==='cups')return SOURCES.cups.pos;if(kind==='in'||kind==='out'){const sid=h.station??=pickStation(s,id,kind);return (kind==='in'?inZone:outZone)(STATIONS[sid].pos);}return shelfZone(SHELVES[id].pos);}
// Among the open machines of one kind, feed the emptiest and empty the fullest (chosen once per step).
function pickStation(s,base,kind){const ids=Object.keys(STATIONS).filter(id=>baseOf(id)===base&&stationOpen(s,id));
 const score=id=>kind==='in'?s.stations[id].in/stationCaps(s,id).inCap:-s.stations[id].out;return ids.sort((a,b)=>score(a)-score(b))[0]??base;}
// Workload: the share of the last minute a robot really worked (walked, carried or handled goods) rather than waiting for a machine or an order.
// A smoothed 0..1 value kept on the robot; paused and charging robots are left out. `workload` returns null when there is nothing to say yet.
export const LOAD_WINDOW=60;
export const workload=h=>h.loop==='rest'||h.charging||h.load==null?null:h.load;
function stepHelper(s,h,dt){if(h.loop==='rest'){h.moving=false;return;}const x=h.x,z=h.z,n=h.carry.length,was=!!h.charging;stepHelperCore(s,h,dt);if(was||h.charging)return;
 const busy=h.moving||Math.hypot(h.x-x,h.z-z)>1e-4||h.carry.length!==n,l=h.load??.5;h.load=l+((busy?1:0)-l)*(1-Math.exp(-dt/LOAD_WINDOW));track(h,busy?1:0,dt);}
function stepHelperCore(s,h,dt){if(h.loop==='rest'){h.moving=false;return;}
 // Robots: the battery drains while they move; when low (and their hands are empty, or it is flat) they go and charge.
 if(h.robot){if(h.charging){if(move(h,DOCK,dt,.35)){h.batt=Math.min(h.battMax,h.batt+dt*h.battMax/CHARGE_TIME);if(h.batt>=h.battMax)h.charging=false;}return;}
  if(h.moving)h.batt=Math.max(0,h.batt-dt*drainMul(s));if((h.batt<=.15*h.battMax&&!h.carry.length)||h.batt<=0){h.charging=true;h.step=0;h.idle=0;h.station=null;return;}}
 const st=LOOPS[h.loop][h.step],[kind,id]=st.go.split(':');
 if(kind==='driveTake'){stepDriveTake(s,h,dt);return;}if(kind==='tills'||kind==='safe'){stepCash(s,h,kind,dt);return;}const t=target(s,h);
 h.wants=st.take??(kind==='field'?'potato':kind==='garden'?'lettuce':kind==='cows'?'beef':kind==='tables'?'tray':null);
 const roam=kind==='field'||kind==='garden'||kind==='cows',arrived=move(h,t,dt,roam?.2:.35);if(!arrived&&!roam)return;
 const before=h.carry.length;interact(s,h,dt);h.idle=h.carry.length===before?h.idle+dt:0;
 let done=false;if(st.until==='full')done=h.carry.length>=h.cap||(h.idle>2.5&&h.carry.length>0);
 else if(kind==='in')done=!h.carry.includes(STATIONS[id].in)||h.idle>2.5;else if(kind==='shelf')done=!h.carry.includes(id)||h.idle>2.5;
 else if(kind==='sink')done=!h.carry.includes('tray')||h.idle>2.5;
 else if(kind==='drive'){done=!h.carry.length||h.idle>2.5;if(done)for(const k of h.carry.splice(0))if(SHELVES[k]&&s.shelves[k]<shelfCap(s,k))s.shelves[k]++;}
 // Empty-handed and nothing coming (someone else took the goods): start the loop again instead of waiting forever.
 if(!done&&st.until==='full'&&!h.carry.length&&h.idle>4){h.step=0;h.idle=0;h.station=null;return;}
 // Waiting at an empty output while the other machine of the kind has goods: switch to it.
 if(!done&&kind==='out'&&h.idle>1.5){const alt=pickStation(s,id,'out');if(alt!==h.station&&s.stations[alt].out>0){h.station=alt;h.idle=0;}}
 if(done){h.step=(h.step+1)%LOOPS[h.loop].length;h.idle=0;h.station=null;if(h.step===0&&h.autoMode)h.loop=autoChain(s);}}
// Cash collector: takes the biggest cash pile by the tills and carries it, in bundles, to the safe.
const bundlesOf=v=>Array.from({length:Math.min(14,Math.ceil(v/20))},()=>'bundle');
function stepCash(s,h,kind,dt){h.wants=null;h.cashAmt??=0;
 if(kind==='tills'){const r=REGISTERS.map((R,i)=>i).filter(i=>s.piles[i]>0).sort((a,b)=>s.piles[b]-s.piles[a])[0];
  if(r==null){if(h.cashAmt>0){h.step=1;return;}move(h,[REGISTERS[0].cash[0]+.9,REGISTERS[0].cash[1]-.8],dt,.3);return;}
  if(!move(h,[REGISTERS[r].cash[0],REGISTERS[r].cash[1]-.6],dt,.35))return;h.cashAmt+=s.piles[r];s.piles[r]=0;h.carry=bundlesOf(h.cashAmt);
  if(h.cashAmt>=40||!REGISTERS.some((R,i)=>s.piles[i]>0))h.step=1;return;}
 if(!move(h,[SAFE[0]-1.3,SAFE[1]+.9],dt,.35))return;if(h.cashAmt>0){s.safe+=h.cashAmt;popup(s,`🔐 +${Math.round(h.cashAmt)} $`,SAFE[0],SAFE[1]);}h.cashAmt=0;h.carry=[];h.step=0;}
// Drive helper: fetch from the counter shelves what the cars in line are waiting for, then bring it to the drive pad.
function stepDriveTake(s,h,dt){h.wants=null;const k=PRODUCTS.find(k=>driveNeed(s,k)-count(h,k)>0&&s.shelves[k]>0);
 if(!k){h.moving=false;h.idle+=dt;if(h.carry.length&&h.idle>1){h.step=1;h.idle=0;}return;}
 if(!move(h,shelfZone(SHELVES[k].pos),dt,.35))return;h.cool-=dt;if(h.cool>0)return;
 if(h.carry.length<h.cap){s.shelves[k]--;h.carry.push(k);h.cool=.15;h.idle=0;}else{h.step=1;h.idle=0;}}
// ---- Conveyor belts: the industrial way to run a leg without robots. A belt runs one leg (source or machine output → machine input or
// shelf) by itself, through the same actions as a robot but without walking: it loads up to `cap` items, sends them, then waits for the next
// batch. Each level carries one more item and shortens the wait; no limit. Belts are bought in the 🏭 Usine panel.
export const BELT_LEGS=['meatRun','steakRun','burgerRun','friesRun','cupRun','sodaRun','milkRun','iceRun','chickenRun','nuggetRun','saladRun','beansRun','coffeeRun','butcherRun'];
export const BELT_BASE=250,BELT_GROWTH=1.55;
export const beltLevel=(s,leg)=>s.belts?.[leg]|0;
export const beltAvailable=(s,leg)=>{const m=MISSIONS.find(x=>x.id===leg);return BELT_LEGS.includes(leg)&&!!m&&(!m.needs||!!s.unlocked[m.needs]);};
export const beltPrice=(s,leg)=>Math.round(BELT_BASE*BELT_GROWTH**beltLevel(s,leg));
export const beltCap=L=>1+L,beltWait=L=>5/(1+.18*(L-1));
// Items per second a belt of level L moves (for the panel): one batch per wait, plus the handling of its items.
export const beltRate=L=>L>0?beltCap(L)/(beltWait(L)+beltCap(L)*.11*2):0;
export function buyBelt(s,leg){if(!beltAvailable(s,leg))return false;const p=beltPrice(s,leg);if(wallet(s)<p)return false;spend(s,p);s.belts??={};s.belts[leg]=beltLevel(s,leg)+1;return true;}
// Where a belt starts and ends (for the scene): the targets of its two steps.
export const beltItem=leg=>LOOPS[leg]?.[0]?.take??null;
export function beltEnds(s,leg){const a={x:0,z:0,loop:leg,step:0,station:null};const A=target(s,a);a.step=1;a.station=null;const B=target(s,a);return [A,B];}
function stepBelts(s,dt){if(!s.belts)return;s.beltBots??={};
 for(const leg of BELT_LEGS){const L=beltLevel(s,leg);if(!L||!beltAvailable(s,leg))continue;
  const a=s.beltBots[leg]??={x:0,z:0,heading:0,carry:[],cool:0,moving:false,idle:0,wants:null,loop:leg,step:0,station:null,wait:0,sent:0};a.cap=beltCap(L);a.speed=1e4;a.loop=leg;
  if(a.wait>0){a.wait-=dt;continue;}const was=a.step,n=a.carry.length;stepHelperCore(s,a,dt);if(a.carry.length<n&&a.step===1)a.sent+=n-a.carry.length;
  if(was===1&&a.step===0){a.wait=beltWait(L);a.idle=0;}}}
function move(a,[x,z],dt,stop=.1){const dx=x-a.x,dz=z-a.z,d=Math.hypot(dx,dz);if(d<=stop){a.moving=false;return true;}const step=Math.min(d,a.speed*dt);a.x+=dx/d*step;a.z+=dz/d*step;a.heading=Math.atan2(dx,dz);a.moving=true;return d-step<=stop;}

// Customers: some order at a self-service kiosk (card only) then wait at the pickup line; the others queue at the
// shortest open register and pay cash, or by card when that register has a payment terminal (2 % commission, but the
// money lands in the account at once instead of piling up by the till).
const queueSpot=(r,i)=>[REGISTERS[r].pos[0],REGISTERS[r].pos[1]+1.3+i*1.05];
const kioskSpot=(s,k,i)=>{const K=kioskAt(s,k);return [K[0],K[1]+.95+i*.95];};
const openRegisters=s=>REGISTERS.map((_,i)=>i).filter(i=>registerOpen(s,i));
const waiting=s=>s.customers.filter(c=>WAITING.includes(c.phase));
export const hasTerminal=(s,r)=>!!s.unlocked[r?'terminal2':'terminal1'];
const done=c=>PRODUCTS.every(k=>c.got[k]>=c.wants[k]);
const bill=(s,c)=>PRODUCTS.reduce((t,k)=>t+c.got[k]*price(s,k),0);
// What a customer will judge besides the wait: what it pays against the market, and what is missing on the shelves as it comes in.
function looks(s,wants){let paid=0,ref=0,kinds=0,miss=0;for(const k of PRODUCTS)if(wants[k]){paid+=wants[k]*price(s,k);ref+=wants[k]*market(s,k)*rivals(s,k);kinds++;if(!s.shelves[k])miss++;}return {dear:ref?Math.round(paid/ref*100)/100:1,miss:kinds?miss/kinds:0};}
function spawnCustomer(s){const burger=s.unlocked.burger&&Math.random()<.55?1+Math.floor(Math.random()*2):0,fries=burger&&Math.random()<.4?0:1+Math.floor(Math.random()*(burger?2:3)),soda=s.unlocked.soda&&Math.random()<.5?1+(Math.random()<.3?1:0):0,icecream=s.unlocked.dessert&&Math.random()<.35?1:0;
 const nuggets=s.unlocked.nuggets&&Math.random()<.3?1:0,salad=s.unlocked.salad&&Math.random()<.25?1:0,coffee=s.unlocked.coffee&&Math.random()<(hourOf(s)<11?.55:.1)?1:0;
 const wants={fries,burger,soda,icecream,nuggets,salad,coffee},units=shop(s,wants);s.today.came++;recordOrder(s,wants,k=>price(s,k));
 const c={id:s.nextId++,x:DOOR[0]-3+Math.random()*2,z:DOOR[1]+2,heading:Math.PI,wants,got:{fries:0,burger:0,soda:0,icecream:0,nuggets:0,salad:0,coffee:0},card:Math.random()<.55,wait:0,look:Math.floor(Math.random()*6),pick:0,moving:false,speed:2.6,order:0,...looks(s,wants)};
 // Too dear for this one: it reads the menu and walks away.
 if(!units){s.today.dear++;c.phase='leave';c.happy=false;c.dear=Math.max(c.dear,1.35);review(s,c,{lost:true,patience:PATIENCE});popup(s,'🏷️ Trop cher',c.x,c.z-1,'bad');s.customers.push(c);return;}
 const nk=kioskCount(s),kq=k=>s.customers.filter(x=>x.phase==='kiosk'&&x.kiosk===k).length;
 const k=nk?[...Array(nk).keys()].sort((a,b)=>kq(a)-kq(b))[0]:-1;
 if(k>=0&&kq(k)<KIOSK_QUEUE&&Math.random()<Math.min(.75,.3*nk)){c.phase='kiosk';c.kiosk=k;c.card=true;}
 else{const q=s.customers.filter(x=>x.phase==='queue');c.phase='queue';c.reg=openRegisters(s).sort((a,b)=>q.filter(x=>x.reg===a).length-q.filter(x=>x.reg===b).length)[0];}
 s.customers.push(c);}
// Money of a sale: by card straight to the account (minus the fee), in cash on the pile of the till.
function collect(s,amount,where,[x,z],tag=''){amount*=s.gov?.sale??1;s.today.revenue+=amount;
 if(where==='card'){const fee=amount*CARD_FEE;s.money+=amount-fee;s.fees+=fee;s.cardSales+=amount;popup(s,`💳 +${Math.round(amount-fee)} $${tag}`,x,z,'card');}
 else{s.piles[where]+=amount;s.cashSales+=amount;popup(s,`💵 +${Math.round(amount)} $${tag}`,x,z);}}
// A customer served in less than FAST_WAIT seconds leaves a tip of TIP on top of the bill.
export const FAST_WAIT=15,TIP=.1;
function pay(s,c,where,[x,z]){const fast=c.wait<FAST_WAIT,amount=bill(s,c)*(fast?1+TIP:1);s.served++;s.today.served++;if(fast)s.today.tips=(s.today.tips??0)+1;review(s,c,{patience:PATIENCE});c.phase='leave';c.happy=true;leftAfter(s,c);
 // Some customers eat on the terrace when a clean table is free; they leave a dirty tray behind.
 if(s.unlocked.terrace&&Math.random()<.45){const i=s.tables.findIndex(t=>!t.by&&!t.dirty);if(i>=0){s.tables[i].by=c.id;c.phase='eat';c.table=i;c.eat=EAT_TIME;}}
 collect(s,amount,where,[x,z],fast?' ⚡':'');}
// The first locker door nobody uses.
const freeDoor=s=>{const used=new Set(s.customers.map(c=>c.phase==='pickup'?c.lock:null));let i=0;while(used.has(i))i++;return i;};
export const orderReady=c=>done(c);
function stepCustomers(s,dt){const pos=[0,0],kpos=Array.from({length:kioskCount(s)},()=>0);let pi=0,li=0,gone=false,atPickup=0,atLock=0;const pickupHead=[],lockHead=[],K=lvl(s,'casiers'),H=armCount(s);for(const c of s.customers)if(c.phase==='pickup'){if(c.lock!=null)atLock++;else atPickup++;}
 for(const c of s.customers){
  if(c.phase==='queue'){const r=c.reg,R=REGISTERS[r],i=pos[r]++;move(c,queueSpot(r,i),dt,.05);c.wait+=dt;if(i===0&&!c.moving){c.heading=Math.PI;
    const player=near(s.player,R.serve,1.1)||s.guests.some(g=>near(g,R.serve,1.1));if(player||s.cashiers[r]){c.pick-=dt;if(c.pick<=0){for(const k of PRODUCTS)if(c.got[k]<c.wants[k]&&s.shelves[k]>0){s.shelves[k]--;c.got[k]++;c.pick=player?.25:.45/(1+.2*(s.cashiers[r].vit??0))/(s.gov?.spd??1);break;}}}
    if(done(c))pay(s,c,c.card&&hasTerminal(s,r)?'card':r,R.pos);}}
  else if(c.phase==='kiosk'){const k=c.kiosk,i=kpos[k]++;move(c,kioskSpot(s,k,i),dt,.05);c.wait+=dt;
   if(i===0&&!c.moving){c.heading=Math.PI;const lock=atLock<4*K&&atLock/K<=atPickup/(1+H);if(lock||atPickup<pickupCap(s)){c.order+=dt;if(c.order>=KIOSK_ORDER){c.phase='pickup';c.ordered=s.t;if(lock){c.lock=freeDoor(s);atLock++;}else atPickup++;}}}}
  else if(c.phase==='pickup'&&c.lock!=null){move(c,lockerSpot(s,li++),dt,.05);c.wait+=dt/2;lockHead.push(c);if(!c.moving)c.heading=Math.PI;if(done(c)&&!c.moving)pay(s,c,'card',[c.x,c.z-1]);}
  else if(c.phase==='pickup'){const spot=pickupSpot(Math.min(pi++,pickupCap(s)-1));move(c,spot,dt,.05);c.wait+=dt;if(!c.moving){c.heading=Math.PI;pickupHead.push(c);}}
  else if(c.phase==='eat'){const T=tableAt(s,c.table);if(move(c,[T[0],T[1]-.7],dt,.05)){c.heading=Math.PI;c.eat-=dt;if(c.eat<=0){s.tables[c.table].by=null;s.tables[c.table].dirty=true;c.phase='leave';}}}
  else{move(c,EXIT,dt,.2);if(Math.hypot(c.x-EXIT[0],c.z-EXIT[1])<.3)gone=true;}
  if(WAITING.includes(c.phase)&&c.wait>PATIENCE){const part=bill(s,c),where=c.phase==='queue'&&!(c.card&&hasTerminal(s,c.reg))?c.reg:'card';if(c.phase==='pickup'){if(c.lock!=null)atLock--;else atPickup--;}
   c.phase='leave';c.happy=part>0;s.lost++;s.today.lost++;review(s,c,{lost:true,patience:PATIENCE});leftAfter(s,c);
   if(part>0)collect(s,part,where,[c.x,c.z],' 😕');else popup(s,'😠 −★',c.x,c.z,'bad');}}
 // Pickup: every hand gives one item at a time, oldest order first, as soon as the shelves have the goods. The arms work first (last in the list),
 // then the hand of the counter; `s.arms[i]` keeps the timer of each and the customer it serves, which the scene shows.
 const busy=new Set(),give=(list,name,n,end)=>{const A=s[name]??=[];A.length=Math.min(A.length,n);for(let i=n-1;i>=0;i--){const a=A[i]??={t:0,id:null};a.t-=dt;if(a.t>0)continue;a.id=null;
  for(const c of list){if(busy.has(c)||c.phase!=='pickup')continue;const k=PRODUCTS.find(k=>c.got[k]<c.wants[k]&&s.shelves[k]>0);if(!k)continue;s.shelves[k]--;c.got[k]++;a.t=PICKUP_STEP;a.id=c.id;busy.add(c);end?.(c);break;}}};
 const old=(a,b)=>a.ordered-b.ordered;give(pickupHead.sort(old),'arms',1+H,c=>{if(done(c))pay(s,c,'card',[c.x,c.z-1.2]);});give(lockHead.sort(old),'fills',K);
 if(gone)s.customers=s.customers.filter(c=>!(c.phase==='leave'&&Math.hypot(c.x-EXIT[0],c.z-EXIT[1])<.3));}

// Machines with several baskets (the fryer): each basket takes one input and cooks it on its own for `baskets` times
// the machine time, so all baskets together make as much as one fast batch line. A cooked basket waits for room.
export const basketsOf=(s,id)=>{const st=s.stations[id],L=st.baskets??=[],n=STATIONS[id].baskets*units(s,id);while(L.length<n)L.push({on:false,t:0});return L;};
function stepBaskets(s,id,st,dt){const def=STATIONS[id],T=stationTime(s,id)*def.baskets*unitsUp(s,id),y=def.yield??1,open=stationOpen(s,id),cap=stationCaps(s,id).outCap;st.working=false;
 for(const [i,b] of basketsOf(s,id).entries()){if(st.broken&&Math.floor(i/def.baskets)===(st.broken.u??0))continue;if(!b.on&&open&&st.in>0){st.in--;b.on=true;b.t=0;}if(!b.on)continue;st.working=true;b.t=Math.min(T,b.t+dt);if(b.t>=T&&st.out+y<=cap){st.out+=y;b.on=false;b.t=0;}}
 st.timer=0;}
export const EAT_TIME=10,REPAIR=2.5,REPAIR_REACH=2.6,TECH_DELAY=90,TECH_FEE=60,BILL_DELAY=200,LATE_FEE=1.25;
// Supplier cost of each delivered item, billed the next morning.
const SUPPLY={meat:.5,cups:.15,milk:.4};
// Day clock: at closing time a popup; when the night ends the day report is kept and the morning bills arrive.
function stepDay(s,dt){const was=isOpen(s);s.clock+=dt;s.report=Math.max(0,s.report-dt/(s.pace||1));
 if(was&&!isOpen(s))popup(s,'🌙 Fermeture, plus de nouveaux clients',s.player.x,s.player.z,'info');
 if(s.clock>=DAY){s.clock-=DAY;openDay(s);if(restHours(s)>=3)for(const h of s.helpers)h.batt=h.battMax;bankNight(s);s.lastDay={day:s.day,...s.today};s.report=10;s.day++;s.today=newDay();issueBills(s);popup(s,`☀️ Jour ${s.day}`,s.player.x,s.player.z,'info');}
 for(const b of s.bills)if(!b.late&&s.t>b.due){b.late=true;b.amount=Math.round(b.amount*LATE_FEE);s.rep=Math.max(0,s.rep-.3);popup(s,`🧾 Retard : ${b.label} +25 %`,DESK[0],DESK[1],'bad');}}
export const machinesCount=s=>Object.keys(STATIONS).filter(id=>stationOpen(s,id)).reduce((n,id)=>n+units(s,id),0)+Math.round(Object.values(LINE).reduce((n,l)=>n+lvl(s,l),0)/2)+openRegisters(s).length+kioskCount(s);
// Prices of electricity and supplies follow the contracts negotiated by the HQ's purchasing department (`s.proc`, written by holding.js).
function issueBills(s){const L=s.lastDay,P=s.proc??{},list=[['Loyer',Math.round(15+.04*(L?.revenue??0)),null],['Électricité',Math.round(4*machinesCount(s)*openHours(s)/REF_HOURS*(P.energy??1)),'energy'],['Fournisseurs',Math.round(s.supply*(P.goods??1)),'goods']];s.supply=0;
 for(const [label,amount,cat] of list)if(amount>0)s.bills.push({id:s.nextId++,label,amount,cat,due:s.t+BILL_DELAY,late:false});}
export const billsDue=s=>s.bills.reduce((t,b)=>t+b.amount,0);
// Unforeseen events, once the restaurant runs: a machine breaks down, a delivery is late, or a hygiene inspection comes.
function stepEvents(s,dt){
 // A broken machine always has its alert: without it nobody, not even the technician, could repair it.
 if(!s.event&&!s.replica){const id=Object.keys(s.stations).find(id=>STATIONS[id]&&s.stations[id].broken);if(id)s.event=panne(id);}
 const ev=s.event;
 if(ev){if(ev.kind==='retard'){ev.t-=dt;if(ev.t<=0)s.event=null;}
  else if(ev.kind==='inspection'){ev.t-=dt;if(ev.t<=0){s.event=null;const ok=inspectionOk(s);s.rep=Math.max(0,Math.min(5,s.rep+(ok?.4:-.4)));if(ok)s.money+=80;popup(s,ok?'✅ Inspection réussie +80 $':'❌ Inspection ratée −★',s.player.x,s.player.z,ok?'info':'bad');}}
  else if(ev.kind==='panne'){const st=s.stations[ev.id];if(!st?.broken)s.event=null;
   // Nobody came: after TECH_DELAY seconds a technician repairs it and sends a bill.
   else if((st.broken.t=(st.broken.t??0)+dt)>=TECH_DELAY){delete st.broken;s.event=null;s.bills.push({id:s.nextId++,label:'Dépannage',amount:TECH_FEE,due:s.t+BILL_DELAY,late:false});popup(s,`🔧 Technicien : facture ${TECH_FEE} $`,STATIONS[ev.id].pos[0],STATIONS[ev.id].pos[1],'bad');}}
  return;}
 if(s.served<25||!isOpen(s))return;s.eventTimer-=dt;if(s.eventTimer>0||s.replica)return;s.eventTimer=100+Math.random()*80;
 const kinds=['panne','retard','inspection'],kind=kinds[Math.floor(Math.random()*3)];
 if(kind==='panne'){const ids=Object.keys(STATIONS).filter(id=>stationOpen(s,id)&&id!=='butcher');const id=ids[Math.floor(Math.random()*ids.length)];s.stations[id].broken={fix:0,u:Math.floor(Math.random()*units(s,id))};s.event=panne(id);}
 else if(kind==='retard'){const ks=Object.keys(SOURCES).filter(k=>sourceOpen(s,k));if(!ks.length){s.eventTimer=20;return;}const k=ks[Math.floor(Math.random()*ks.length)];s.sources[k].late=45;s.event={kind,k,t:45,label:`🚚 Livraison en retard : ${SOURCES[k].name}`};}
 else s.event={kind,t:40,label:'🧑‍⚕️ Inspection : sol, tables, machines, étagères et factures'};
 popup(s,s.event.label.split(' —')[0].split(' :')[0],s.player.x,s.player.z,'bad');}
const panne=id=>({kind:'panne',id,label:`🔧 Panne : ${STATIONS[id].name} — allez la réparer`});
export const inspectionOk=s=>cleanliness(s)>=CLEAN_OK&&!Object.values(s.stations).some(st=>st.broken)&&!s.tables.some(t=>t.dirty)&&!s.bills.some(b=>b.late)&&Object.keys(SHELVES).every(k=>!shelfOpen(s,k)||s.shelves[k]>0);
// Drive: cars come up the road, queue, and the first one takes its order from the pad (card payment, +10 % tip).
function stepDrive(s,dt){const D=s.drive;if(!s.unlocked.drive)return;
 D.timer-=dt;if(!s.replica&&isOpen(s)&&D.timer<=0&&D.cars.filter(c=>c.phase==='queue').length<DRIVE.maxCars){D.timer=(14+Math.random()*8)/Math.max(.2,traffic(s));
  const fries=1+Math.floor(Math.random()*2),burger=s.unlocked.burger&&Math.random()<.6?1+Math.floor(Math.random()*2):0,soda=s.unlocked.soda&&Math.random()<.6?1+Math.floor(Math.random()*2):0,icecream=s.unlocked.dessert&&Math.random()<.3?1:0;
  const wants={fries,burger,soda,icecream,nuggets:s.unlocked.nuggets&&Math.random()<.3?1:0,salad:s.unlocked.salad&&Math.random()<.2?1:0,coffee:s.unlocked.coffee&&Math.random()<(hourOf(s)<11?.5:.1)?1:0};s.today.came++;
  if(shop(s,wants))D.cars.push({id:s.nextId++,z:16,phase:'queue',...looks(s,wants),wants,got:{fries:0,burger:0,soda:0,icecream:0,nuggets:0,salad:0,coffee:0},wait:0,look:Math.floor(Math.random()*5),moving:false});}
 let i=0;D.pick-=dt;
 for(const c of D.cars){if(c.phase==='queue'){const tz=DRIVE.stop+i*DRIVE.gap,head=i===0;i++;const d=tz-c.z;c.moving=Math.abs(d)>.05;c.z+=Math.sign(d)*Math.min(Math.abs(d),5*dt);c.wait+=dt;
   if(head&&!c.moving&&D.pick<=0){const k=PRODUCTS.find(k=>c.got[k]<c.wants[k]&&D.pad.includes(k));if(k){D.pad.splice(D.pad.indexOf(k),1);c.got[k]++;D.pick=.3;}}
   if(done(c)){const amount=bill(s,c)*1.1*(s.gov?.sale??1),fee=amount*CARD_FEE;s.money+=amount-fee;s.fees+=fee;s.cardSales+=amount;s.served++;s.today.served++;s.today.revenue+=amount;review(s,c,{patience:DRIVE.patience,inside:false});c.phase='leave';popup(s,`🚗 +${Math.round(amount-fee)} $`,DRIVE.road,c.z,'card');}
   else if(c.wait>DRIVE.patience){const part=bill(s,c);c.phase='leave';s.lost++;s.today.lost++;review(s,c,{lost:true,patience:DRIVE.patience,inside:false});if(part>0)collect(s,part,'card',[DRIVE.road,c.z],' 😕');else popup(s,'🚗 😠 −★',DRIVE.road,c.z,'bad');}}
  else{c.moving=true;c.z-=7*dt;}}
 D.cars=D.cars.filter(c=>c.z>-26);}
// Pneumatic tubes: every few seconds the cash of each till is sucked into a capsule that flies to the safe.
export const TUBE_EVERY=3,TUBE_TIME=2.5;
function stepTubes(s,dt){let arrived=false;for(const c of s.capsules){c.t+=dt/TUBE_TIME;if(c.t>=1){s.safe+=c.amt;arrived=true;}}if(arrived)s.capsules=s.capsules.filter(c=>c.t<1);
 if(!s.unlocked.tubes)return;s.tubeTimer-=dt;if(s.tubeTimer>0)return;s.tubeTimer=TUBE_EVERY;
 REGISTERS.forEach((R,r)=>{if(s.piles[r]>=1){s.capsules.push({id:s.nextId++,r,amt:s.piles[r],t:0});s.piles[r]=0;}});}
// Night: the cash of the safe is taken to the business's account by the armoured van. (The bank, savings, loans and shares are the group's, kept at the HQ: see bank.js.)
function bankNight(s){if(s.unlocked.bank&&s.safe>=1){const v=Math.round(s.safe);s.money+=s.safe;s.safe=0;popup(s,`🚚 Fourgon : ${v} $ → compte`,SAFE[0],SAFE[1],'info');}}
// Network play. The host's game holds the other players in `s.guests`: same body and same hands as the player, each moved by the
// input its owner last sent. Guests are never saved. On a guest's machine the game is a replica (`s.replica`) of the host's:
// it runs between two snapshots to stay smooth, but rolls no dice (customers, cars and events only come from the host).
export const MAX_GUESTS=3;
const cleanName=n=>String(n??'').replace(/[^\p{L}\p{N} _-]/gu,'').trim().slice(0,12)||'Invité';
export const guestOf=(s,id)=>s.guests.find(g=>g.id===id);
export function addGuest(s,id,name){removeGuest(s,id);if(s.guests.length>=MAX_GUESTS)return null;const p=s.player,n=s.guests.length;
 const g={id:String(id),role:'player',guest:true,name:cleanName(name),look:n,x:-6.4+(n+1)*.9,z:-4.6,heading:0,carry:[],cap:p.cap,speed:p.speed,cool:0,moving:false,input:{x:0,z:0}};
 const used=new Set(s.guests.map(x=>x.look));for(let i=0;i<=MAX_GUESTS;i++)if(!used.has(i)){g.look=i;break;}
 s.guests.push(g);popup(s,`👋 ${g.name}`,g.x,g.z,'info');return g;}
export function removeGuest(s,id){const i=s.guests.findIndex(g=>g.id===id);if(i<0)return false;const g=s.guests[i];putBack(s,g.carry);s.guests.splice(i,1);popup(s,`👋 ${g.name} a quitté la partie`,g.x,g.z,'info');return true;}
// What a guest sends many times a second: its stick, and where it stands on its own screen (trusted, this is a game between friends:
// it keeps the guest's character exactly where its owner sees it, whatever the network delay).
const num=v=>typeof v==='number'&&Number.isFinite(v);
export function guestInput(s,id,m){const g=guestOf(s,id);if(!g||!m)return false;
 if(num(m.ix)&&num(m.iz)){g.input.x=Math.max(-1,Math.min(1,m.ix));g.input.z=Math.max(-1,Math.min(1,m.iz));}
 if(num(m.x)&&num(m.z)){g.x=Math.max(WORLD.minX,Math.min(WORLD.maxX,m.x));g.z=Math.max(WORLD.minZ,Math.min(WORLD.maxZ,m.z));}if(num(m.h))g.heading=m.h;return true;}
function walk(s,p,input,dt){const len=Math.hypot(input.x,input.z);
 if(len>.05){const k=Math.min(1,len);p.x=Math.max(WORLD.minX,Math.min(WORLD.maxX,p.x+input.x/len*k*p.speed*dt));p.z=Math.max(WORLD.minZ,Math.min(WORLD.maxZ,p.z+input.z/len*k*p.speed*dt));p.heading=Math.atan2(input.x,input.z);p.moving=true;}else p.moving=false;
 collide(p,obstacles(s));}
const STILL={x:0,z:0};
// Share of its time a kind of machine really worked lately (about a minute): near 1, one more machine helps.
const busy=(st,dt)=>{st.busy=(st.busy??0)+((st.working?1:0)-(st.busy??0))*(1-Math.exp(-dt/45));};
// `input` moves the player; left out, the player keeps the last one given (a replica moves the host's character that way).
export function stepArcade(s,dt,input){dt=Math.min(dt,.1);s.t+=dt;const p=s.player;if(input)p.input={x:input.x,z:input.z};
 const calm=dt/(s.pace||1);walk(s,p,p.input??STILL,calm);interact(s,p,dt);playerExtras(s,p,dt);
 for(const g of s.guests){g.cap=p.cap;g.speed=p.speed;walk(s,g,g.input,calm);interact(s,g,dt);playerExtras(s,g,dt);}
 for(const h of s.helpers)stepHelper(s,h,dt*(s.gov?.spd??1));
 stepBelts(s,dt);
 for(const pl of s.plots)if(!pl.ripe){pl.grow+=dt/growTime(s,pl);if(pl.grow>=1){pl.grow=1;pl.ripe=true;}}
 for(let i=0;i<cowCount(s);i++){const c=s.cows[i];if(!c.ready){c.grow+=dt/COW_TIME;if(c.grow>=1){c.grow=1;c.ready=true;}}}
 for(const [id,def] of Object.entries(STATIONS)){const st=s.stations[id],y=def.yield??1;if(st.broken&&units(s,id)===1){st.working=false;continue;}if(def.baskets){stepBaskets(s,id,st,dt);busy(st,dt);continue;}const cap=stationCaps(s,id).outCap;st.working=stationOpen(s,id)&&st.in>0&&st.out+y<=cap;busy(st,dt);
  // `turn`: which machine of the kind finishes the next product (they work in turn, each taking the full time). A very fast line makes several in one step.
  if(st.working){st.timer+=dt;const T=stationTime(s,id);if(st.timer>=T){const k=Math.max(1,Math.min(st.in,Math.floor((cap-st.out)/y),Math.floor(st.timer/T)));st.timer=k>1?st.timer-k*T:0;st.in-=k;st.out+=k*y;st.turn=((st.turn|0)+k)%units(s,id);}}else st.timer=0;}
 for(const k of Object.keys(SOURCES)){const src=s.sources[k];if(src.late>0){src.late-=dt;continue;}if(sourceOpen(s,k)&&src.n<sourceCap(s,k)){src.timer+=dt;if(src.timer>=sourceEvery(s,k)){src.timer=0;src.n++;s.supply+=SUPPLY[k];}}}
 stepDay(s,dt);stepManage(s,dt,move);stepEvents(s,dt);stepDrive(s,dt);stepTubes(s,dt);
 s.rush=Math.max(0,s.rush-dt);s.rushCool=Math.max(0,s.rushCool-dt);
 const room=MAX_QUEUE*openRegisters(s).length+(KIOSK_QUEUE+2)*kioskCount(s)+(s.unlocked.terrace?s.tables.length:0);
 s.spawnTimer-=dt;if(!s.replica&&isOpen(s)&&s.spawnTimer<=0&&waiting(s).length<room){spawnCustomer(s);s.spawnTimer=((s.unlocked.burger?3.2:4.5)+Math.random()*2)/Math.max(.05,traffic(s));}
 stepCustomers(s,dt);if(s.popups.length){let old=false;for(const pp of s.popups){pp.t+=calm;if(pp.t>=1.4)old=true;}if(old)s.popups=s.popups.filter(pp=>pp.t<1.4);}
 // Share of the opening time each shelf spent empty lately (about the last minute and a half): tells where a new hire is needed.
 if(isOpen(s))for(const k of PRODUCTS)if(shelfOpen(s,k))s.short[k]+=((s.shelves[k]===0?1:0)-s.short[k])*Math.min(1,dt/90);}

// Saves: schema 2 loads as is; a schema 1 save is rebuilt into a fresh schema 2 game with the same money, purchases,
// reputation and counters (helpers come back on their default missions).
export function loadArcade(json){const o=typeof json==='string'?JSON.parse(json):json;if(!o||!o.player||!Array.isArray(o.plots))throw Error('Sauvegarde illisible.');
 if(o.schema===SAVE_SCHEMA){o.popups=[];return fill(o);}
 if(o.schema!==1)throw Error('Sauvegarde illisible.');
 const s=createArcade();s.money=(o.money??0)+(Array.isArray(o.piles)?o.piles.reduce((a,b)=>a+b,0):o.pile??0);s.served=o.served??0;s.rep=o.rep??2.5;s.lost=o.lost??0;
 for(const id of [...STAFF_IDS,...UNLOCKS.map(u=>u.id)])if(o.unlocked?.[id]){s.unlocked[id]=true;applyUnlock(s,id);}
 foldAds(s);if(o.unlocked)for(const id of ['ads1','ads2','ads3'])if(o.unlocked[id]){s.ads.aff.l++;s.ads.aff.free++;s.ads.aff.eff++;}
 s.shelves.fries=Math.min(o.shelves?.fries??0,shelfCap(s,'fries'));s.shelves.burger=Math.min(o.shelves?.burger??0,shelfCap(s,'burger'));
 s.player.x=-6.4;s.player.z=-4.6;return s;}
export const carried=count;
