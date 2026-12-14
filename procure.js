// The purchasing department of the HQ (pure rules, no DOM, no storage): which supplier each category of spending goes through, the
// negotiation level, and the price multiplier every business applies to its bills. holding.js keeps the state and pays the bills.
// Categories: goods (deliveries of BurgerFront and CampingFront), energy (electricity and water), services (daily partner fees of SaaSFront and TubeFront).
export const CATS={
 goods:{name:'Marchandises',icon:'📦',covers:['arcade','camping'],desc:'Livraisons de BurgerFront (viande, gobelets, lait…) et de CampingFront (fournisseurs, boulanger, éboueurs)'},
 energy:{name:'Énergie et eau',icon:'⚡',covers:['arcade','camping'],desc:'Électricité des machines et du camping, eau du camping'},
 services:{name:'Prestataires',icon:'🧑‍💻',covers:['saas','tube','logi','bakery','hotel','gym','btp'],desc:'Frais quotidiens des partenaires de SaaSFront, TubeFront, LogiFront, CaféFront, HotelFront, GymFront et BuildFront (cloud, intérim, monteur, blanchisserie…)'}};
// Suppliers of each category: the first is the default one (no contract). mult = share of the list price paid.
export const SUPPLIERS={
 goods:[{id:'local',name:'Marché local',mult:1,setup:0,note:'Prix catalogue, sans engagement'},{id:'wholesale',name:'Grossiste',mult:.88,setup:600,note:'−12 % sur toutes les livraisons'},{id:'central',name:'Centrale d’achat du groupe',mult:.8,setup:2500,note:'−20 %, et la remise de volume compte double'}],
 energy:[{id:'regulated',name:'Tarif réglementé',mult:1,setup:0,note:'Prix public'},{id:'pro',name:'Offre professionnelle',mult:.9,setup:500,note:'−10 % sur l’électricité et l’eau'},{id:'green',name:'Contrat vert longue durée',mult:.82,setup:1800,note:'−18 %, énergie renouvelable'}],
 services:[{id:'public',name:'Tarifs publics',mult:1,setup:0,note:'Chaque contrat négocié seul'},{id:'frame',name:'Contrat-cadre',mult:.85,setup:700,note:'−15 % sur les frais quotidiens'},{id:'group',name:'Accord groupe',mult:.75,setup:2200,note:'−25 %, et la remise de volume compte double'}]};
// Volume discount: a contract (not the default supplier) covering several businesses of the group buys more, so pays less: −3 % per business beyond the first (×2 for the group-wide suppliers).
export const VOLUME=.03,NEG_STEP=.97,FLOOR=.5;
// Negotiation: a level of the purchasing department, no limit; each level takes 3 % off every category (never under half the list price).
export const negCost=n=>Math.round(400*1.6**n/10)*10;
export const newBuy=()=>({sup:{goods:'local',energy:'regulated',services:'public'},neg:0,auto:{},reserve:0,saved:0,paid:0,spent:{}});
export function fixBuy(b){b=b&&typeof b==='object'?b:newBuy();const d=newBuy();b.sup={...d.sup,...(b.sup??{})};for(const c of Object.keys(CATS))if(!SUPPLIERS[c].some(x=>x.id===b.sup[c]))b.sup[c]=d.sup[c];
 b.neg=Math.max(0,b.neg|0);b.auto=b.auto&&typeof b.auto==='object'?b.auto:{};b.reserve=Math.max(0,+b.reserve||0);b.saved=+b.saved||0;b.paid=b.paid|0;b.spent=b.spent&&typeof b.spent==='object'?b.spent:{};return b;}
export const supplierOf=(b,c)=>SUPPLIERS[c].find(x=>x.id===b.sup[c])??SUPPLIERS[c][0];
// The multiplier of one category, given which businesses exist (`has(id)`).
export function multOf(b,c,has=()=>true){const s=supplierOf(b,c),n=CATS[c].covers.reduce((t,k)=>t+(+has(k)||0),0),big=s.id==='central'||s.id==='group';
 const vol=s.setup>0?Math.max(0,n-1)*VOLUME*(big?2:1):0;return Math.max(FLOOR,s.mult*(1-vol)*NEG_STEP**b.neg);}
export const mults=(b,has)=>Object.fromEntries(Object.keys(CATS).map(c=>[c,+multOf(b,c,has).toFixed(4)]));
// The categories a business pays bills in (its `proc` multipliers, as the engine reads them).
export const procFor=(b,id,has)=>{const m=mults(b,has),o={};for(const [c,C] of Object.entries(CATS))if(C.covers.includes(id))o[c]=m[c];return o;};
// Category of a bill, from its label (bills of old saves have no `cat`).
export function catOfBill(bl){if(bl?.cat)return bl.cat;const l=String(bl?.label??'');if(/Fournisseur/.test(l))return 'goods';if(/Électricité|Eau/.test(l))return 'energy';return null;}
// Signing with a supplier: pays its set-up fee (through `spend`), returns false when refused.
export function sign(b,c,id,spend){const s=SUPPLIERS[c]?.find(x=>x.id===id);if(!s||b.sup[c]===id)return false;if(s.setup>0&&!spend(s.setup))return false;b.sup[c]=id;return true;}
export function negotiate(b,spend){if(!spend(negCost(b.neg)))return false;b.neg++;return true;}
// Should this bill be paid by the automatic rule now? (late, or due within `lead` seconds of the business's clock)
export const dueSoon=(bl,t,lead=45)=>bl.late||bl.due-t<=lead;
