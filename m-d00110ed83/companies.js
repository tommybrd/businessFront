// The businesses of the group: one line each (`cost` is what founding it from the HQ costs, 0 for the first business). Each business is
// its own page with its own save. The games only have a « 🏛️ QG » button: going from one business to another is done at the HQ
// (its doors, or « 🎯 Piloter » → « Entreprises »).
import {kindOf,netPage} from './instances.js';
import {warm} from './room.js';
export const COMPANIES=[
 {id:'arcade',name:'BurgerFront',icon:'🍔',kind:'Restaurant-ferme',href:'./arcade.html',key:'flux-arcade-v1',cost:0,floor:'#f0a43a',intro:'Cultivez, grillez, servez : un restaurant de burgers sans fin.'},
 {id:'camping',name:'CampingFront',icon:'🌴',kind:'Camping du Paradis ★★★',href:'./camping.html',key:'flux-camping-v1',cost:500,floor:'#7dae58',day:'Épisode',intro:'Soleil, ragots et karaoké : dirigez un camping de vacances, façon sitcom.'},
 {id:'saas',name:'SaaSFront',icon:'💻',kind:'Logiciel SaaS',href:'./saas.html',key:'flux-saas-v1',cost:900,floor:'#9fc2e8',intro:'Codez, corrigez, supportez : faites grossir une start-up de logiciel par abonnement.'},
 {id:'tube',name:'TubeFront',icon:'🎬',kind:'Chaîne YouTube',href:'./tube.html',key:'flux-tube-v1',cost:700,floor:'#e8a8a0',intro:'Idées, tournage, montage, publication : devenez youtubeur et grimpez en abonnés.'},
 {id:'logi',name:'LogiFront',icon:'🚚',kind:'Logistique & livraison',href:'./logi.html',key:'flux-logi-v1',cost:800,floor:'#a9bccb',intro:'Une carte, onze villes, des délais : conduisez, composez vos tournées et choisissez vos véhicules.'},
 {id:'bakery',name:'CaféFront',icon:'🥐',kind:'Café-boulangerie',href:'./bakery.html',key:'flux-bakery-v1',cost:400,floor:'#e9c99a',intro:'Planifiez vos fournées heure par heure : ni vitrine vide, ni pain rassis, ni four qui brûle.'},
 {id:'hotel',name:'HotelFront',icon:'🏨',kind:'Hôtel',href:'./hotel.html',key:'flux-hotel-v1',cost:1000,floor:'#cdb8e0',intro:'Construisez votre hôtel chambre par chambre, fixez les tarifs et soignez chaque clientèle : les avis décident du reste.'},
 {id:'gym',name:'GymFront',icon:'🏋️',kind:'Salle de sport',href:'./gym.html',key:'flux-gym-v1',cost:900,floor:'#9fd8b4',intro:'Placez vos machines, regroupez-les par zone et tenez l’heure de pointe pour garder vos membres.'},
 {id:'btp',name:'BuildFront',icon:'🏗️',kind:'BTP',href:'./btp.html',key:'flux-btp-v1',cost:1200,floor:'#e0c48c',intro:'Gagnez des appels d’offres et bâtissez étage par étage, avec la météo et les délais contre vous.'}];
const CSS=`#qgbtn{border:0;border-radius:12px;background:#ffffffe8;padding:9px 13px;font:inherit;font-size:14px;font-weight:800;color:#26343f;cursor:pointer;box-shadow:0 3px 0 #0002;text-decoration:none;display:inline-block}
@media(max-width:600px){#qgbtn{padding:10px 10px;white-space:nowrap}}`;
// The way back to the HQ, first button of the dock (from the pilot shop of a network: back to the network).
export function mountCompanies(currentId,dock){
 const st=document.createElement('style');st.textContent=CSS;document.head.append(st);
 const qg=document.createElement('a');qg.id='qgbtn';qg.href='./hq.html?from='+currentId;qg.title='Retourner au QG du groupe';qg.setAttribute('aria-label','Retour au QG');qg.textContent=matchMedia('(max-width:600px)').matches?'🏛️':'🏛️ QG';
 const net=netPage(kindOf(currentId));if(net){qg.href=net;qg.title='Retourner au réseau : cette entreprise est votre site pilote';qg.setAttribute('aria-label','Retour au réseau');qg.textContent=matchMedia('(max-width:600px)').matches?'🌍':'🌍 Réseau';}dock.prepend(qg);warm([qg.href]);}
