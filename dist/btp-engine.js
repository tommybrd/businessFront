// BuildFront — a building company: tenders are costed, the structure is built, then the finishing works, and the site is handed over;
// after-sales lifts the reservations and handles the guarantees. Built on biz-line.js.
import {makeLine} from './biz-line.js';
export const KEY='flux-btp-v1';
export const LINE=makeLine({id:'btp',key:KEY,name:'BuildFront',icon:'🏗️',tagline:'BTP',bg:'#efe3c8',upgradesTitle:'Mon entreprise du bâtiment',
 orders:['appel d’offres','appels d’offres'],unit:['chantier','chantiers'],price:600,work:[12,24,20,10],demand0:3,complaint:.5,market:2e6,revCap:1e9,
 stages:[{id:'quote',label:'Devis',icon:'✏️',mission:'Chiffrer les devis',machine:'Chiffrage assisté'},
  {id:'frame',label:'Gros œuvre',icon:'🧱',mission:'Monter les murs',machine:'Robot maçon'},
  {id:'finish',label:'Second œuvre',icon:'🪟',mission:'Poser menuiseries, électricité et plomberie',machine:'Robots de second œuvre'},
  {id:'hand',label:'Livraison',icon:'🔑',mission:'Réceptionner et livrer le chantier',machine:'Drone d’inspection'}],
 care:{id:'sav',label:'SAV et garanties',icon:'🛠️',mission:'Lever les réserves et traiter les garanties',what:'Lève les réserves et traite les garanties',machine:'Maintenance connectée'},
 levels:{mkt:{name:'Réponse aux appels d’offres',icon:'📣',desc:'+12 % d’appels d’offres par niveau, un peu plus à chaque niveau',base:180,growth:1.5,fx:{demand:.12}},
  crane:{name:'Grue',icon:'🏗️',desc:'Gros œuvre +15 % plus rapide par niveau',base:220,growth:1.55,fx:{speed:{frame:.15}}},
  tools:{name:'Outillage électroportatif',icon:'🔧',desc:'Second œuvre +15 % plus rapide par niveau',base:180,growth:1.5,fx:{speed:{finish:.15}}},
  bim:{name:'Maquette numérique',icon:'🖥️',desc:'Devis +20 % plus rapides, qualité +4 % par niveau',base:200,growth:1.5,fx:{speed:{quote:.2},quality:.04}},
  norms:{name:'Normes et certifications',icon:'📜',desc:'Qualité +8 %, prix +4 % par niveau',base:200,growth:1.55,fx:{quality:.08,price:.04}},
  prefab:{name:'Préfabrication',icon:'🧩',desc:'Gros et second œuvre +10 % plus rapides par niveau',base:240,growth:1.55,fx:{speed:{frame:.1,finish:.1}}}},
 modules:{reno:{name:'Rénovation énergétique',icon:'🏚️',price:1500,desc:'+30 % d’appels d’offres, prix +10 %',fx:{demand:.3,price:.1}},
  public:{name:'Marchés publics',icon:'🏛️',price:2200,desc:'+50 % d’appels d’offres',fx:{demand:.5}},
  design:{name:'Bureau d’études',icon:'📐',price:1300,desc:'Prix +20 %, qualité +10 %',fx:{price:.2,quality:.1}}},
 partners:{rent:{name:'Loueur d’engins',icon:'🚜',setup:800,fee:40,feeLabel:'40 $ par jour',desc:'Gros œuvre 40 % plus rapide',fx:{speed:{frame:.4}}},
  sub:{name:'Sous-traitant second œuvre',icon:'👷',setup:900,commission:.1,feeLabel:'10 % des recettes',desc:'Second œuvre 60 % plus rapide',fx:{speed:{finish:.6}}},
  promo:{name:'Promoteur immobilier',icon:'🏢',setup:1500,fee:0,feeLabel:'aucun',desc:'+70 % d’appels d’offres',fx:{demand:.7}}},
 events:[{name:'Plan de relance',mult:1.7},{name:'Beau temps',mult:1.3},{name:'Nouveau quartier',mult:1.8}],
 tiers:[[0,'Artisan'],[20,'PME du bâtiment'],[400,'Entreprise générale'],[10000,'Major du BTP']]});
export const GAME=LINE.GAME;
