// LogiFront — a logistics and delivery company: orders are received, picked, packed and shipped on delivery rounds; customer service handles
// disputes and returns. Built on the shared production line (biz-line.js).
import {makeLine} from './biz-line.js';
export const KEY='flux-logi-v1';
export const LINE=makeLine({id:'logi',key:KEY,name:'LogiFront',icon:'🚚',tagline:'Logistique & livraison',bg:'#d8e2ea',upgradesTitle:'Mon entrepôt',
 orders:['commande','commandes',1],unit:['tournée','tournées',1],price:180,work:[8,10,8,12],demand0:8,complaint:.3,market:5e6,revCap:1e9,
 stages:[{id:'rec',label:'Réception',icon:'📥',mission:'Décharger les camions et ranger le stock',machine:'Quai de déchargement automatique'},
  {id:'pick',label:'Préparation',icon:'📦',mission:'Préparer les commandes',machine:'Robots de préparation'},
  {id:'pack',label:'Emballage',icon:'🏷️',mission:'Emballer et étiqueter',machine:'Ligne d’emballage'},
  {id:'ship',label:'Expédition',icon:'🚚',mission:'Charger et livrer les tournées',machine:'Tri automatique des tournées'}],
 care:{id:'care',label:'Service client',icon:'📞',mission:'Traiter les litiges et les retours',what:'Traite les litiges et les retours',machine:'Chatbot du service client'},
 levels:{mkt:{name:'Commerciaux et appels d’offres',icon:'📣',desc:'+12 % de commandes par niveau, un peu plus à chaque niveau',base:150,growth:1.5,fx:{demand:.12}},
  racks:{name:'Rayonnages',icon:'🏗️',desc:'Réception +12 % plus rapide par niveau',base:120,growth:1.5,fx:{speed:{rec:.12}}},
  wms:{name:'Logiciel d’entrepôt',icon:'🖥️',desc:'Préparation +12 % plus rapide, qualité +4 % par niveau',base:160,growth:1.5,fx:{speed:{pick:.12},quality:.04}},
  fleet:{name:'Flotte de camionnettes',icon:'🚐',desc:'Expédition +15 % plus rapide, prix +3 % par niveau',base:200,growth:1.55,fx:{speed:{ship:.15},price:.03}},
  scan:{name:'Scanners et contrôle qualité',icon:'🔍',desc:'Qualité +8 % par niveau : moins de litiges',base:140,growth:1.5,fx:{quality:.08}},
  eco:{name:'Emballages recyclés',icon:'♻️',desc:'Prix +5 %, qualité +3 % par niveau',base:130,growth:1.5,fx:{price:.05,quality:.03}}},
 modules:{express:{name:'Livraison express',icon:'⚡',price:900,desc:'Tournées +25 % plus chères, +10 % de commandes',fx:{price:.25,demand:.1}},
  cold:{name:'Chaîne du froid',icon:'🧊',price:1600,desc:'+30 % de commandes (produits frais)',fx:{demand:.3}},
  track:{name:'Suivi en temps réel',icon:'📍',price:700,desc:'Qualité +15 %, service client 30 % plus rapide',fx:{quality:.15,care:.3}}},
 partners:{market:{name:'Place de marché en ligne',icon:'🛒',setup:800,commission:.12,feeLabel:'12 % des recettes',desc:'+50 % de commandes',fx:{demand:.5}},
  temp:{name:'Agence d’intérim',icon:'🧑‍🔧',setup:500,fee:25,feeLabel:'25 $ par jour',desc:'Tous les postes 25 % plus rapides',fx:{speed:{all:.25}}},
  carrier:{name:'Transporteur partenaire',icon:'🚛',setup:1000,fee:40,feeLabel:'40 $ par jour',desc:'Expédition 60 % plus rapide',fx:{speed:{ship:.6}}}},
 events:[{name:'Black Friday',mult:2},{name:'Soldes',mult:1.6},{name:'Fêtes de fin d’année',mult:1.8},{name:'Rentrée',mult:1.3}],
 tiers:[[0,'Garage'],[100,'Entrepôt'],[2000,'Plateforme'],[50000,'Logisticien national']]});
export const GAME=LINE.GAME;
