// What makes the network of each trade its own (rules in network.js): its words, the names of its sites, what its pilot site can hand on (PROG)
// and what its sites ask for (PB). Keys are unique across trades, so that a save needs nothing else to be read. Pure data, no DOM.
import {TRADE} from './expand.js';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,Number.isFinite(v)?v:a));
export const up=(s,n)=>{s.e=clamp(s.e+n,20,100);},obey=(s,n)=>{s.c=clamp(s.c+n,0,100);};
// ---- Words. The gender and the first letter of the name of a site decide its articles ----
const MORE={saas:{boss:'chef d’équipe',state:'Forme',reno:'🧹 Remettre à niveau',works:'Remise à niveau'},tube:{boss:'rédacteur en chef',state:'Forme',reno:'🎨 Refaire le décor',works:'Nouveau décor'},logi:{state:'État',reno:'🔨 Remettre à neuf',works:'Remise à neuf'},btp:{state:'État',reno:'🔨 Remettre à neuf',works:'Remise à neuf'}};
export function words(kind){const {one,many,fem}=TRADE[kind],v=/^[aeéhiou]/i.test(one),f=!!fem;return {one,many,fem:f,e:f?'e':'',le:v?'l’'+one:(f?'la ':'le ')+one,ce:(f?'cette ':v?'cet ':'ce ')+one,un:(f?'une ':'un ')+one,du:v?'de l’'+one:(f?'de la ':'du ')+one,de:v?'d’'+one:'de '+one,tous:f?'Toutes les '+many:'Tous les '+many,aucun:f?'Aucune '+one:'Aucun '+one,boss:'directeur',state:'État',reno:'🔨 Rénover',works:'Rénovation',...MORE[kind]};}
export const cap=t=>t[0].toUpperCase()+t.slice(1);
// ---- The names of the sites of the three regional markets ----
const P=(...L)=>({r1:L[0].split('|'),r2:L[1].split('|'),r3:L[2].split('|')});
export const PLACES={
 arcade:P('Grand Carré|Les Arcades|La Rocade|Parc des Halles|Porte Sud|Le Triangle|Les Allées|Belle Étoile|Le Square|Cap Loisirs|Les Moulins|L’Esplanade','Gare Centrale|Quai 9|Aire du Lac|Le Terminus|Hall Nord|Aire des Pins|Voie Express|Correspondance|Aire du Viaduc|Le Buffet|Quai Sud|Péage Ouest','Grande Roue|Le Manège|Les Cascades|Le Bowling|La Patinoire|Ciné Plaza|Parc Aventure|Les Toboggans|Laser Park|La Ménagerie|Le Kiosque|Le Karting'),
 camping:P('Les Dunes|La Crique|Les Tamaris|Plage Nord|Le Phare|Les Embruns|La Pinède|Le Sémaphore','Le Belvédère|Les Mélèzes|La Cascade|Le Col|Les Marmottes|Le Torrent|L’Alpage|Les Sommets','L’Étang|Les Saules|Le Moulin|La Rivière|Les Peupliers|Le Vallon|Les Cigognes|La Clairière'),
 saas:P('Équipe Caisse|Équipe Vitrine|Équipe Stock|Équipe Fidélité|Équipe Rayons|Équipe Étiquettes|Équipe Marché|Équipe Comptoir','Équipe Devis|Équipe Chantier|Équipe Atelier|Équipe Factures|Équipe Tournées|Équipe Outils|Équipe Planning|Équipe Dépannage','Équipe Dossiers|Équipe Agenda|Équipe Honoraires|Équipe Archives|Équipe Cabinet|Équipe Signature|Équipe Clientèle|Équipe Conseil'),
 tube:P('Hors-jeu|La Tribune|Troisième Mi-temps|Le Banc de touche|Maillot jaune|Coup franc|Le Vestiaire bleu|Ligne droite','La Cocotte|Feu doux|Le Garde-manger|À table|La Louche|Sel et poivre|Le Terroir|Dimanche midi','Le Pont-levis|Sentiers|La Vieille Tour|Dimanche dehors|Les Remparts|Petits détours|La Chapelle|Au grand air'),
 logi:P('Quai Est|Terminal 3|Bassin Nord|La Grue|Quai des Docks|L’Écluse|Môle Sud|Le Brise-lames','Le Tunnel|Col Blanc|La Vallée|Le Lacet|Pont des Gorges|Le Refuge|Haute Route|Les Virages','Le Silo|La Grande Plaine|Les Sillons|La Coopérative|Les Blés|Le Hangar|La Moisson|Quatre Chemins'),
 bakery:P('Le Carreau|Allée des Primeurs|La Halle|Le Petit Marché|L’Étal|Place aux Fleurs|La Criée|Le Pavillon','Quai 2|Le Départ|Hall Sud|Voie 7|La Consigne|Le Premier Train|L’Horloge|Les Pas perdus','Tour A|L’Atrium|Le Patio|Les Bureaux|La Passerelle|Le Forum|L’Open space|La Terrasse'),
 hotel:P('Le Rivage|Baie Bleue|La Jetée|Les Voiles|Le Ponton|La Corniche|Les Galets|Le Cap','Le Grand Pic|Les Cimes|Le Téléphérique|La Combe|Les Flocons|Le Mazot|La Poudreuse|Le Glacier','Le Pressoir|Les Cépages|Le Chai|La Vendange|Les Coteaux|La Tonnelle|Le Millésime|Le Cellier'),
 gym:P('Le Grand Parking|La Galerie|Porte Nord|Les Enseignes|Le Rond-point|La Zone|Les Halles|Le Drive','Bibliothèque|L’Amphi|Cité U|Le Restau U|Bâtiment C|La Pelouse|Le Gymnase|Résidence Est','Tour B|Le Parvis|Le Siège|Les Badges|L’Ascenseur|La Cantine|Étage 12|L’Accueil'),
 btp:P('Les Pavillons|Le Lotissement|Les Jardinets|La Clôture|Les Tuiles|L’Impasse|Le Clos neuf|La Charpente','La Cour|Le Préau|La Mairie|Le Collège|La Cantine|La Médiathèque|Le Gymnase|La Crèche','La Grange|Le Hangar|La Bergerie|Le Silo|L’Étable|La Serre|Le Pressoir|La Remise')};
// ---- What can be rolled out: `lv` reads the level reached in the pilot site ----
const L=k=>s=>s?.levels?.[k],Q=k=>s=>s?.equip?.[k];
const prog=(kind,k,i,n,d,lv,from=n)=>[k,{kind,i,n,d,lv,from}];
export const PROG=Object.fromEntries([
 prog('arcade','borne','🖥️','Bornes de commande','Moins d’attente au comptoir',L('kiosk'),'Borne'),prog('arcade','retrait','🥡','Comptoir retrait','Les commandes à emporter ne bloquent plus la salle',L('retrait')),prog('arcade','cuisine','🍳','Cuisine rapide','Plus de burgers servis aux heures pleines',L('cuisine')),prog('arcade','prix','⭐','Recettes premium','Un panier moyen plus élevé',L('prix')),
 prog('camping','bloc','🧻','Sanitaires automatiques','Toujours propres, même complets',Q('sanit')),prog('camping','tri','🚛','Collecte automatique des déchets','Des allées nettes sans équipe de ramassage',Q('clean')),prog('camping','epic','🛒','Réassort automatique de l’épicerie','Les rayons ne se vident plus le week-end',Q('shop')),prog('camping','bassin','🧪','Station de traitement de la piscine','Le bassin reste ouvert toute la saison',Q('pool')),
 prog('saas','qualif','🔎','CRM avec scoring','Chaque équipe appelle les bons prospects',L('crm')),prog('saas','demo','💬','Chatbot commercial','Des démos jour et nuit',L('bot')),prog('saas','aide','🛟','Aide en ligne et chatbot','Moins de tickets, donc plus de clients par équipe',L('helpdesk')),prog('saas','essai','🆓','Essai gratuit en libre-service','Des clients gagnés sans commercial',L('trial')),
 prog('tube','camera','📷','Caméra','Une image digne des grandes chaînes',L('cam')),prog('tube','titre','🖼️','Titres et miniatures','Plus de clics sur chaque vidéo',L('seo')),prog('tube','montage','🎞️','Rendu et montage automatiques','Une vidéo de plus par semaine',L('mEdit')),prog('tube','modere','🛡️','Modération automatique','Des commentaires tenus, un public qui reste',L('mMod')),
 prog('logi','trieuse','🔀','Trieuse automatique','Les colis repartent dans l’heure',L('sort')),prog('logi','quai','🚪','Quais de chargement','Moins de camions qui attendent',L('dock')),prog('logi','drone','🛸','Drones','Les petits colis pressés partent seuls',L('drones')),prog('logi','propre','🔋','Énergie propre','Moins de carburant sur chaque tournée',L('eco')),
 prog('bakery','borneb','📲','Bornes de commande','La file du matin avance toute seule',L('kiosk')),prog('bakery','cafe','🫖','Machine à café automatique','Un café servi avec chaque croissant',L('barista')),prog('bakery','petrin','🥣','Silo et pétrin','La pâte est prête avant l’ouverture',L('knead')),prog('bakery','farine','🌾','Farine et beurre d’exception','Des prix plus élevés acceptés',L('recipe')),
 prog('hotel','cle','📱','Clé sur téléphone','Plus de file à l’arrivée',L('key')),prog('hotel','menage','🧹','Ménage autonome','Des chambres prêtes plus tôt',L('cleaners')),prog('hotel','table','🍳','Restaurant','Chaque séjour rapporte un repas',L('resto')),prog('hotel','luxe','✨','Standing','Des tarifs plus élevés acceptés',L('stand')),
 prog('gym','porte','🚪','Tourniquets','On entre sans passer par l’accueil',L('gate')),prog('gym','machine','📟','Machines connectées','Des séances plus courtes, plus de monde servi',L('smart')),prog('gym','brume','🫧','Désinfection automatique','Des machines toujours propres',L('mist')),prog('gym','shake','🥤','Bar à protéines','Une vente de plus à chaque visite',L('bar')),
 prog('btp','pelle','🚜','Pelleteuse autonome','Les terrains sont prêts plus vite',L('digger')),prog('btp','grue','🏗️','Grue automatique','La structure monte sans attendre',L('crane')),prog('btp','outil','🛠️','Outillage','Tout le monde travaille plus vite',L('tools')),prog('btp','casque','🦺','Sécurité','Moins d’accidents et de reprises',L('safe'))]);
export const PKOF=Object.fromEntries(Object.keys(TRADE).map(k=>[k,Object.keys(PROG).filter(p=>PROG[p].kind===k)]));
// ---- What a site asks for. x: what it sells meanwhile; o: the answers [what, why, cost against a new site, effect, best]; a negative cost is
// money received. `kind`: the only trade concerned (every trade when absent); crowd: a queue is drawn in front of the site ----
const own=(kind,i,t,x,o,more={})=>({kind,k:'own',i,t,x,o,bad:s=>up(s,-13),...more}),worn={when:s=>s.e<62,bad:s=>up(s,-16)},fr=(kind,i,t,o)=>({kind,k:'fr',i,t,x:.94,bad:s=>obey(s,-20),o:[[o[0],o[1],.015,s=>obey(s,30),1],['Rappeler le contrat','Gratuit, à moitié suivi',0,s=>obey(s,8)]]});
const A=(t,d,c=.02,n=4)=>[t,d,c,s=>up(s,n),1],B=(t,d,n=-9)=>[t,d,0,s=>up(s,n)],C=(t,d,c=.05,n=24)=>[t,d,c,s=>up(s,n)],deal=(kind,i,t,yes,why,no,keep)=>own(kind,i,t,1,[[yes,why,-.022,s=>up(s,-7),1],[no,keep,0,()=>{}]],{quiet:1,bad:()=>{}});
export const tradePB=managerOf=>({
 // BurgerFront
 panne:{...own('arcade','🔧','Une friteuse est en panne',.78,[A('Réparer','Repart tout de suite'),C('Remplacer','Matériel neuf, moins de pannes ensuite',.05,25),B('Bricoler','Gratuit, mais le restaurant s’abîme',-10)]),t2:'Une série de friteuses tombe en panne',bad:s=>up(s,-14)},
 file:{...own('arcade','⏳','Trop d’attente le midi',.86,[A('Renforcer l’équipe du midi','La file disparaît',.018,0),B('Raccourcir la carte','Gratuit, mais des habitués s’en vont',-8)],{crowd:1}),t2:'Trop d’attente le midi dans tout le secteur',bad:s=>up(s,-10)},
 hyg:{...own('arcade','🧽','Un contrôle d’hygiène s’est mal passé',.8,[A('Tout remettre au propre','Le restaurant repart sain',.03,22),B('Fermer deux jours','Gratuit, juste le minimum',5)],worn),t2:'Plusieurs contrôles d’hygiène se sont mal passés'},
 fete:{...deal('arcade','🎪','Un festival s’installe à côté','Ouvrir tard le soir','Belle recette, équipe et matériel fatigués','Ne rien changer','Le restaurant reste en forme'),t2:'Un été de festivals s’annonce dans le secteur'},
 carte:fr('arcade','🍕','Ce franchisé vend des pizzas',['Envoyer un formateur','Il revient à votre carte']),
 // CampingFront
 orage:own('camping','🌩️','Un orage a couché des arbres sur les allées',.76,[A('Dégager et réparer','Les vacanciers se réinstallent',.024),C('Dégager et replanter','Des emplacements plus beaux et mieux abrités'),B('Fermer les allées touchées','Gratuit, mais le camping s’abîme',-10)]),
 moust:own('camping','🦟','Les moustiques chassent les vacanciers',.86,[A('Traiter les abords','Les soirées reprennent',.016,0),B('Prêter des bracelets','Gratuit, mais des familles écourtent leur séjour',-8)]),
 bruit:own('camping','📢','Les voisins se plaignent du bruit la nuit',.93,[A('Embaucher un gardien de nuit','Tout le monde dort',.018,3),B('Couper la musique à 21 h','Gratuit, mais l’ambiance retombe',-7)]),
 algue:own('camping','🏊','La piscine est fermée après un contrôle',.8,[A('La remettre aux normes','Elle rouvre saine',.03,22),B('Vider et attendre','Gratuit, juste le minimum',5)],worn),
 colo:deal('camping','🎒','Une colonie veut réserver tout un mois','Accueillir la colonie','Belle recette, emplacements et équipe fatigués','Garder les places aux familles','Le camping reste en forme'),
 toile:fr('camping','⛺','Ce franchisé loue des tentes abîmées',['Envoyer un inspecteur et du matériel','Les tentes sont changées']),
 // SaaSFront
 coupure:own('saas','🔥','Le service est coupé chez ses clients',.76,[A('Mobiliser tout le monde','Le service revient tout de suite',.024),C('Réécrire la partie fragile','La panne ne reviendra pas'),B('Redémarrer et espérer','Gratuit, mais le problème reste',-10)]),
 depcli:own('saas','📉','Son plus gros client menace de partir',.88,[A('Lui dédier un expert','Il renouvelle son contrat',.02,2),B('Lui faire une remise','Gratuit tout de suite, mais l’équipe travaille à perte',-8)]),
 debauche:own('saas','🧲','Un concurrent débauche deux développeurs',.9,[A('Aligner les salaires','Ils restent',.02,0),B('Répartir leur travail','Gratuit, mais l’équipe s’épuise',-9)]),
 faille:own('saas','🔐','Un audit de sécurité s’est mal passé',.8,[A('Corriger toutes les failles','Vos clients sont rassurés',.03,22),B('Corriger la plus grave','Gratuit, juste le minimum',5)],worn),
 mesure:deal('saas','🧩','Un client paierait cher une fonction sur mesure','La développer','Belle facture, équipe fatiguée','Rester sur le produit commun','L’équipe garde le rythme'),
 promesse:fr('saas','🗣️','Ce franchisé promet des fonctions qui n’existent pas',['Former ses vendeurs','Il vend ce que vous faites']),
 // TubeFront
 droits:own('tube','©️','Une vidéo est bloquée pour droits d’auteur',.8,[A('Acheter les droits','La vidéo revient en ligne',.022),C('Composer vos propres musiques','Plus aucun blocage ensuite'),B('Retirer la vidéo','Gratuit, mais les vues sont perdues',-9)]),
 polem:own('tube','😡','Une blague a déclenché une polémique',.84,[A('Tourner une vraie réponse','Le public passe à autre chose',.016,3),B('Laisser retomber','Gratuit, mais des abonnés partent',-10)]),
 algo:own('tube','📉','Les recommandations boudent la chaîne',.87,[A('Tester de nouveaux formats','Les vues repartent',.02,4),B('Publier deux fois plus','Gratuit, mais l’équipe s’épuise',-9)]),
 materiel:own('tube','🎥','La caméra lâche en plein tournage',.8,[A('Rééquiper le plateau','Les tournages reprennent',.03,22),B('Filmer au téléphone','Gratuit, juste le minimum',5)],worn),
 marque:deal('tube','🤝','Une marque veut quatre vidéos d’un coup','Signer','Beau cachet, équipe et public fatigués','Refuser','La chaîne garde son ton'),
 bacle:fr('tube','✂️','Ce franchisé publie des vidéos bâclées',['Lui prêter un monteur','La qualité revient']),
 // LogiFront
 camion:own('logi','🚛','Trois camions sont en panne',.78,[A('Réparer','Ils repartent tout de suite'),C('Les remplacer','Une flotte neuve, moins de pannes ensuite'),B('Allonger les tournées','Gratuit, mais les autres camions s’usent',-10)]),
 debord:own('logi','📦','Les quais débordent de colis',.84,[A('Ouvrir une équipe de nuit','Tout repart en deux jours',.018,0),B('Refuser des colis','Gratuit, mais des clients s’en vont',-8)]),
 route:own('logi','⛔','La route principale est coupée',.86,[A('Louer un entrepôt de l’autre côté','Les livraisons reprennent',.02,2),B('Faire le détour','Gratuit, mais tout le monde rentre tard',-9)]),
 freins:own('logi','🛑','Un contrôle des véhicules s’est mal passé',.8,[A('Tout réviser','La flotte repart saine',.03,22),B('Changer les freins','Gratuit, juste le minimum',5)],worn),
 palette:deal('logi','🏭','Un industriel veut expédier deux mille palettes','Tout prendre','Belle facture, flotte et équipe fatiguées','Refuser','Les tournées restent à l’heure'),
 tard:fr('logi','🕙','Ce franchisé livre toujours en retard',['Refaire ses tournées avec lui','Il tient vos délais']),
 // CaféFront
 four:own('bakery','🔥','Le four est en panne',.76,[A('Réparer','Il chauffe dès demain'),C('Le remplacer','Un four neuf, moins de pannes ensuite'),B('Cuire dans la boutique voisine','Gratuit, mais tout arrive tiède',-10)]),
 matin:own('bakery','⏳','Plus un croissant après 9 heures',.86,[A('Embaucher pour la nuit','La vitrine tient jusqu’à midi',.016,0),B('Limiter à deux par client','Gratuit, mais des habitués s’en vont',-8)],{crowd:1}),
 humide:own('bakery','🌾','La farine livrée est humide',.9,[A('Racheter de la farine','Le pain retrouve son goût',.014,2),B('Faire avec','Gratuit, mais les clients le sentent',-10)]),
 hygb:own('bakery','🧽','Un contrôle d’hygiène s’est mal passé',.8,[A('Tout remettre au propre','La boutique repart saine',.03,22),B('Fermer deux jours','Gratuit, juste le minimum',5)],worn),
 pain:deal('bakery','🎉','Une fête du pain s’installe devant la porte','Tenir un stand','Belle recette, équipe fatiguée','Rester en boutique','La boutique reste en forme'),
 surgele:fr('bakery','🧊','Ce franchisé vend des croissants surgelés',['Envoyer un boulanger','Il se remet à pétrir']),
 // HotelFront
 chaude:own('hotel','🚿','Plus d’eau chaude dans les étages',.76,[A('Réparer la chaudière','Les douches reviennent ce soir'),C('Changer la chaudière','Plus de coupure ensuite'),B('Offrir l’accès au spa voisin','Gratuit, mais l’hôtel s’abîme',-10)]),
 surres:own('hotel','🛎️','Trop de réservations pour le week-end',.9,[A('Reloger les clients ailleurs','Ils vous en remercient',.016,2),B('Demander de revenir plus tard','Gratuit, mais les avis baissent',-10)],{crowd:1}),
 avis:own('hotel','⭐','Une série de mauvais avis fait fuir',.85,[A('Répondre et offrir une nuit','La note remonte',.018,4),B('Attendre qu’ils s’oublient','Gratuit, mais lent',-8)]),
 literie:own('hotel','🛏️','Un contrôle de la literie s’est mal passé',.8,[A('Changer toute la literie','Les chambres repartent saines',.03,22),B('Fermer les pires chambres','Gratuit, juste le minimum',5)],worn),
 mariage:deal('hotel','💒','Un mariage veut réserver tout l’hôtel','Accueillir le mariage','Belle recette, chambres et équipe fatiguées','Garder vos habitués','L’hôtel reste en forme'),
 etoile:fr('hotel','🌟','Ce franchisé affiche une étoile de trop',['Envoyer un auditeur','Il se met au niveau']),
 // GymFront
 tapis:own('gym','🏃','La moitié des tapis de course est en panne',.8,[A('Réparer','Ils tournent dès demain'),C('Les remplacer','Des machines neuves, moins de pannes ensuite'),B('Déplacer les autres machines','Gratuit, mais la salle s’abîme',-10)]),
 pointe:own('gym','⏳','Trop de monde à 18 heures',.86,[A('Agrandir la zone des poids','Chacun trouve sa place',.02,2),B('Limiter les séances à 45 minutes','Gratuit, mais des membres s’en vont',-9)],{crowd:1}),
 clim:own('gym','🥵','La climatisation ne suit plus',.88,[A('Changer le moteur','On respire de nouveau',.018,4),B('Ouvrir les portes','Gratuit, mais les machines rouillent',-9)]),
 vestiaire:own('gym','🧼','Des membres se plaignent des vestiaires',.8,[A('Refaire les vestiaires','La salle repart saine',.03,22),B('Nettoyer deux fois par jour','Gratuit, juste le minimum',5)],worn),
 tournoi:deal('gym','🏆','Un club veut organiser son tournoi ici','Louer la salle','Belle recette, machines fatiguées','Garder la salle aux membres','La salle reste en forme'),
 casse:fr('gym','💸','Ce franchisé brade les abonnements',['Revoir ses tarifs avec lui','Il revient à vos prix']),
 // BuildFront
 grueh:own('btp','🏗️','La grue est à l’arrêt',.78,[A('Réparer','Le chantier repart'),C('La remplacer','Un engin neuf, moins de pannes ensuite'),B('Tout monter à la main','Gratuit, mais l’équipe s’épuise',-10)]),
 beton:own('btp','🧱','Le béton arrive toujours trop tard',.87,[A('Changer de fournisseur','Les coulages reprennent',.016,2),B('Attendre les camions','Gratuit, mais les délais glissent',-9)]),
 malfacon:own('btp','📏','Un mur est à reprendre',.85,[A('Le démolir et le refaire','Le client est rassuré',.024,5),B('Cacher le défaut','Gratuit, mais cela se saura',-13)]),
 inspect:own('btp','🦺','L’inspection de la sécurité s’est mal passée',.8,[A('Mettre tout aux normes','Les chantiers repartent sains',.03,22),B('Corriger le plus urgent','Gratuit, juste le minimum',5)],worn),
 urgence:deal('btp','🚨','Une école demande une réparation urgente','Travailler le week-end','Belle facture, équipe fatiguée','Décliner','L’agence garde son rythme'),
 cache:fr('btp','🙈','Ce franchisé sous-traite sans le dire',['Visiter ses chantiers','Il reprend la main']),
 // Every trade
 depart:{k:'own',i:'🚪',t:s=>`${managerOf(s)} veut partir`,x:.96,when:s=>s.d>0,bad:s=>{s.d=0;},o:[['Augmenter','Vous gardez son expérience',.025,()=>{},1],['Promouvoir l’adjoint','Gratuit, mais moins d’expérience',0,s=>{s.d=Math.max(1,s.d>>1);s.p=(s.p+53)%160;}]]},
 redev:{k:'fr',i:'🧾',t:'Une redevance n’est pas payée',x:1,bad:s=>obey(s,-12),o:[['Accorder un délai','Il vous en saura gré',0,s=>obey(s,10),1],['Réclamer une pénalité','Vous encaissez, il se braque',-.012,s=>obey(s,-22)]]},
 vente:{k:'fr',i:'🔑',t:'Ce franchisé veut vendre',x:.92,bad:s=>obey(s,-25),o:[[s=>`Reprendre ${words(s.t).le}`,'Tout est à vous ensuite',.36,'take'],['Trouver un autre franchisé','Il repart sur de bonnes bases',.02,s=>{s.c=85;s.p=(s.p+53)%160;},1],['Le laisser choisir son acheteur','Gratuit, mais le nouveau connaît mal la marque',0,s=>{s.c=45;s.p=(s.p+53)%160;}]]}});
