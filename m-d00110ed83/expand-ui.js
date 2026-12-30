// « 🌍 Implantations » inside each business: how it grows beyond its home market, with its own money (hq-expand.js). Once it is regional, the button
// gives way to « 🌍 Réseau » (companies.js): the sites are then run from their own page.
import {mountExpand} from './hq-expand.js';
import {networked} from './holding.js';
import {visit} from './room.js';
import {kindOf,netHref} from './instances.js';
export function mountBizExpand({after,id,read,onOpen}){const kind=kindOf(id);if(networked(kind))return null;const dock=after.parentElement,el=(t,p)=>Object.assign(document.createElement(t),p);
 const phone=matchMedia('(max-width:1100px)'),b=el('button',{id:'expbtn',type:'button',title:'Ouvrir d’autres sites, avec la caisse de l’entreprise'});b.setAttribute('aria-label','Implantations');const label=()=>{b.textContent='🌍'+(phone.matches?'':' Implantations');};label();phone.addEventListener?.('change',label);after.after(b);
 const p=el('section',{id:'exppanel',className:'panel',hidden:true}),hd=el('header'),x=el('button',{type:'button',textContent:'✕'}),body=el('div');p.setAttribute('aria-label','Implantations');x.setAttribute('aria-label','Fermer');hd.append(el('b',{textContent:'🌍 Implantations'}),x);p.append(hd,body);document.body.append(p);
 // The first step opens the page of the network at once.
 const ui=mountExpand({panel:p,body,kind,onEnter:()=>{visit(netHref(kind));return true;}});x.onclick=()=>ui.close();dock.addEventListener('click',e=>{if(!b.contains(e.target))ui.close();});
 b.addEventListener('click',()=>{if(ui.isOpen)return ui.close();for(const o of document.querySelectorAll('.panel,#teampanel,#copanel'))o.hidden=true;onOpen?.();ui.open();});
 setInterval(()=>{b.hidden=!!read().replica;if(ui.isOpen&&!document.hidden)ui.draw();},1000);return ui;}
