// CaféFront — a café-bakery: dough, oven, shop window and coffee, till; the dining room must be kept clean. Built on biz-line.js.
import {makeLine} from './biz-line.js';
export const KEY='flux-bakery-v1';
export const LINE=makeLine({id:'bakery',key:KEY,name:'CaféFront',icon:'🥐',tagline:'Café-boulangerie',bg:'#f3e3cf',upgradesTitle:'Ma boulangerie',
 orders:['client','clients'],unit:['panier','paniers'],price:22,work:[4,6,3,3],demand0:25,complaint:.2,market:3e7,revCap:1e9,
 stages:[{id:'dough',label:'Pétrin',icon:'🌾',mission:'Pétrir la pâte',machine:'Pétrin automatique'},
  {id:'oven',label:'Four',icon:'🔥',mission:'Cuire pains et viennoiseries',machine:'Four à chariot rotatif'},
  {id:'shelf',label:'Vitrine',icon:'🥐',mission:'Garnir la vitrine et préparer les cafés',machine:'Machine à café automatique'},
  {id:'till',label:'Caisse',icon:'💳',mission:'Servir et encaisser',machine:'Caisses en libre-service'}],
 care:{id:'room',label:'Salle et terrasse',icon:'🧹',mission:'Nettoyer la salle et débarrasser',what:'Nettoie la salle et débarrasse les tables',machine:'Robot de nettoyage'},
 levels:{mkt:{name:'Réseaux sociaux et vitrine',icon:'📣',desc:'+12 % de clients par niveau, un peu plus à chaque niveau',base:120,growth:1.5,fx:{demand:.12}},
  oven:{name:'Fours à sole',icon:'🔥',desc:'Cuisson +15 % plus rapide, qualité +4 % par niveau',base:150,growth:1.5,fx:{speed:{oven:.15},quality:.04}},
  flour:{name:'Farines de meule',icon:'🌾',desc:'Qualité +8 %, prix +3 % par niveau',base:120,growth:1.5,fx:{quality:.08,price:.03}},
  coffee:{name:'Machine à espresso',icon:'☕',desc:'Panier moyen +6 %, qualité +4 % par niveau',base:140,growth:1.5,fx:{price:.06,quality:.04}},
  pastry:{name:'Recettes de pâtisserie',icon:'🎂',desc:'Panier moyen +5 %, qualité +5 % par niveau',base:160,growth:1.55,fx:{price:.05,quality:.05}},
  terrace:{name:'Terrasse',icon:'☀️',desc:'+6 % de clients, vitrine +10 % plus rapide par niveau',base:180,growth:1.55,fx:{demand:.06,speed:{shelf:.1}}}},
 modules:{lunch:{name:'Formule déjeuner',icon:'🥪',price:900,desc:'Panier moyen +20 %, +15 % de clients',fx:{price:.2,demand:.15}},
  deliver:{name:'Livraison à domicile',icon:'🛵',price:1300,desc:'+35 % de clients',fx:{demand:.35}},
  brunch:{name:'Brunch du dimanche',icon:'🍳',price:1700,desc:'Panier moyen +15 %, qualité +10 %',fx:{price:.15,quality:.1}}},
 partners:{apps:{name:'Plateforme de livraison',icon:'📱',setup:600,commission:.25,feeLabel:'25 % des recettes',desc:'+60 % de clients',fx:{demand:.6}},
  miller:{name:'Meunier local',icon:'🌾',setup:700,fee:20,feeLabel:'20 $ par jour',desc:'Qualité +20 %',fx:{quality:.2}},
  offices:{name:'Contrat traiteur entreprises',icon:'🏢',setup:1200,fee:0,feeLabel:'aucun',desc:'+40 % de clients (plateaux-repas)',fx:{demand:.4}}},
 events:[{name:'Galette des rois',mult:1.6},{name:'Fête du pain',mult:1.4},{name:'Marché de Noël',mult:1.7},{name:'Rentrée',mult:1.3}],
 tiers:[[0,'Fournil'],[300,'Boulangerie'],[6000,'Maison réputée'],[150000,'Chaîne de cafés']]});
export const GAME=LINE.GAME;
