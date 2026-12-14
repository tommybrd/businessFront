// GymFront — a gym: visitors are shown around, signed up and given a training plan; members then pay every month (a day of play) and leave
// when the floor is badly kept or nobody advises them. Built on biz-line.js (subscription mode).
import {makeLine} from './biz-line.js';
export const KEY='flux-gym-v1';
export const LINE=makeLine({id:'gym',key:KEY,name:'GymFront',icon:'🏋️',tagline:'Salle de sport',bg:'#d6ecdf',upgradesTitle:'Ma salle',
 orders:['visiteur','visiteurs'],unit:['adhérent','adhérents'],recurring:{fee:10,churn:.06},price:0,work:[6,5,8],demand0:6,complaint:.5,market:5e6,revCap:1e9,
 stages:[{id:'tour',label:'Accueil',icon:'👋',mission:'Faire visiter la salle',machine:'Visite virtuelle'},
  {id:'sign',label:'Inscription',icon:'📝',mission:'Inscrire les nouveaux adhérents',machine:'Inscription en ligne'},
  {id:'plan',label:'Bilan',icon:'🏋️',mission:'Faire le bilan et le programme',machine:'Bilan connecté'}],
 care:{id:'floor',label:'Plateau et vestiaires',icon:'🧽',mission:'Conseiller les adhérents et entretenir le plateau',what:'Conseille les adhérents et entretient le plateau',machine:'Coach virtuel et robot de nettoyage'},
 levels:{mkt:{name:'Publicité et parrainage',icon:'📣',desc:'+12 % de visiteurs par niveau, un peu plus à chaque niveau',base:150,growth:1.5,fx:{demand:.12}},
  weights:{name:'Appareils de musculation',icon:'🏋️',desc:'Qualité +8 %, départs −4 % par niveau',base:160,growth:1.5,fx:{quality:.08,churn:.04}},
  cardio:{name:'Plateau cardio',icon:'🚴',desc:'Qualité +6 %, +4 % de visiteurs par niveau',base:150,growth:1.5,fx:{quality:.06,demand:.04}},
  classes:{name:'Cours collectifs',icon:'🧘',desc:'Départs −8 %, abonnement +3 % par niveau',base:170,growth:1.55,fx:{churn:.08,price:.03}},
  app:{name:'Application de suivi',icon:'📱',desc:'Départs −5 %, inscription +15 % plus rapide par niveau',base:140,growth:1.5,fx:{churn:.05,speed:{sign:.15}}},
  lockers:{name:'Vestiaires',icon:'🚿',desc:'Qualité +5 %, entretien +10 % plus rapide par niveau',base:120,growth:1.5,fx:{quality:.05,care:.1}}},
 modules:{h24:{name:'Ouverture 24 h/24',icon:'🕛',price:1500,desc:'+30 % de visiteurs',fx:{demand:.3}},
  coach:{name:'Coaching privé',icon:'🧑‍🏫',price:1200,desc:'Abonnement moyen +25 %',fx:{price:.25}},
  pool:{name:'Piscine',icon:'🏊',price:2500,desc:'Abonnement +20 %, qualité +10 %, départs −10 %',fx:{price:.2,quality:.1,churn:.1}}},
 partners:{corp:{name:'Partenariat entreprises',icon:'🏢',setup:900,fee:0,feeLabel:'abonnement 10 % moins cher',desc:'+50 % de visiteurs',fx:{demand:.5,price:-.1}},
  pass:{name:'Pass multi-salles',icon:'🎫',setup:700,commission:.15,feeLabel:'15 % des recettes',desc:'+50 % de visiteurs',fx:{demand:.5}},
  nutri:{name:'Nutritionniste',icon:'🥗',setup:600,fee:25,feeLabel:'25 $ par jour',desc:'Départs −25 %',fx:{churn:.25}}},
 events:[{name:'Résolutions du Nouvel An',mult:2},{name:'Avant l’été',mult:1.6},{name:'Rentrée',mult:1.4}],
 tiers:[[0,'Salle de quartier'],[200,'Club'],[3000,'Club premium'],[60000,'Réseau de salles']]});
export const GAME=LINE.GAME;
