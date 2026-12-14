// HotelFront — a hotel: bookings, check-in, housekeeping, check-out and billing; the concierge answers requests and online reviews.
// Built on biz-line.js.
import {makeLine} from './biz-line.js';
export const KEY='flux-hotel-v1';
export const LINE=makeLine({id:'hotel',key:KEY,name:'HotelFront',icon:'🏨',tagline:'Hôtel',bg:'#e6dcef',upgradesTitle:'Mon hôtel',
 orders:['réservation','réservations',1],unit:['séjour','séjours'],price:110,work:[6,8,14,6],demand0:5,complaint:.3,market:5e6,revCap:1e9,
 stages:[{id:'book',label:'Réservations',icon:'📅',mission:'Confirmer les réservations',machine:'Moteur de réservation'},
  {id:'desk',label:'Accueil',icon:'🛎️',mission:'Accueillir et enregistrer les clients',machine:'Bornes d’enregistrement'},
  {id:'clean',label:'Ménage',icon:'🧹',mission:'Préparer et nettoyer les chambres',machine:'Robots de ménage'},
  {id:'out',label:'Départs',icon:'💳',mission:'Facturer les départs',machine:'Départ express automatique'}],
 care:{id:'concierge',label:'Conciergerie',icon:'⭐',mission:'Répondre aux demandes et aux avis',what:'Répond aux demandes des clients et aux avis en ligne',machine:'Assistant virtuel'},
 levels:{mkt:{name:'Visibilité en ligne',icon:'📣',desc:'+12 % de réservations par niveau, un peu plus à chaque niveau',base:150,growth:1.5,fx:{demand:.12}},
  beds:{name:'Literie',icon:'🛏️',desc:'Qualité +8 %, prix +4 % par niveau',base:150,growth:1.5,fx:{quality:.08,price:.04}},
  rooms:{name:'Rénovation des chambres',icon:'🏨',desc:'Prix de la nuit +8 %, qualité +4 % par niveau',base:220,growth:1.55,fx:{price:.08,quality:.04}},
  pms:{name:'Logiciel hôtelier',icon:'🖥️',desc:'Réservations et accueil +15 % plus rapides par niveau',base:160,growth:1.5,fx:{speed:{book:.15,desk:.15}}},
  laundry:{name:'Lingerie',icon:'🧺',desc:'Ménage +15 % plus rapide par niveau',base:150,growth:1.5,fx:{speed:{clean:.15}}},
  breakfast:{name:'Petit-déjeuner',icon:'🥐',desc:'Prix +5 %, qualité +5 % par niveau',base:140,growth:1.5,fx:{price:.05,quality:.05}}},
 modules:{spa:{name:'Spa',icon:'💆',price:1800,desc:'Prix +25 %, qualité +10 %',fx:{price:.25,quality:.1}},
  resto:{name:'Restaurant',icon:'🍽️',price:1500,desc:'Prix +20 %, +10 % de réservations',fx:{price:.2,demand:.1}},
  seminar:{name:'Salles de séminaire',icon:'💼',price:1200,desc:'+30 % de réservations (clientèle d’affaires)',fx:{demand:.3}}},
 partners:{ota:{name:'Plateformes de réservation',icon:'🌐',setup:700,commission:.17,feeLabel:'17 % des recettes',desc:'+60 % de réservations',fx:{demand:.6}},
  tour:{name:'Tour-opérateur',icon:'🚌',setup:1000,commission:.1,feeLabel:'10 % des recettes',desc:'+50 % de réservations (groupes)',fx:{demand:.5}},
  wash:{name:'Blanchisserie industrielle',icon:'🧺',setup:600,fee:30,feeLabel:'30 $ par jour',desc:'Ménage 50 % plus rapide',fx:{speed:{clean:.5}}}},
 events:[{name:'Festival',mult:1.7},{name:'Salon professionnel',mult:1.5},{name:'Vacances scolaires',mult:1.6},{name:'Grand concert',mult:1.8}],
 tiers:[[0,'Chambres d’hôtes'],[150,'Hôtel ★★'],[3000,'Hôtel ★★★★'],[80000,'Groupe hôtelier']]});
export const GAME=LINE.GAME;
