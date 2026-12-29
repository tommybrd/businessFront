// BusinessFront — the businesses of the group are instances of a kind: the group may own several campings or several burger restaurants.
// An instance id is the kind for the first one ('camping') and the kind followed by a number for the next ones ('camping2', 'camping3'…).
// Its save is the kind's key for the first one (old saves keep working) and that key with '-2', '-3'… for the next ones. A game page plays
// the instance named in its address (camping.html?i=camping2), the first one without it. No dependency: used by the HQ, the games and Node.
export const BASE={arcade:'flux-arcade-v1',camping:'flux-camping-v1',saas:'flux-saas-v1',tube:'flux-tube-v1',logi:'flux-logi-v1',bakery:'flux-bakery-v1',hotel:'flux-hotel-v1',gym:'flux-gym-v1',btp:'flux-btp-v1'};
export const KINDS=Object.keys(BASE);
export const INFO={arcade:{name:'BurgerFront',icon:'🍔'},camping:{name:'CampingFront',icon:'🌴'},saas:{name:'SaaSFront',icon:'💻'},tube:{name:'TubeFront',icon:'🎬'},logi:{name:'LogiFront',icon:'🚚'},bakery:{name:'CaféFront',icon:'🥐'},hotel:{name:'HotelFront',icon:'🏨'},gym:{name:'GymFront',icon:'🏋️'},btp:{name:'BuildFront',icon:'🏗️'}};
const HQKEY='marketfront-hq-v1';
export const kindOf=id=>{const m=/^([a-z]+)(\d*)$/.exec(typeof id==='string'?id:'');return m&&BASE[m[1]]&&(m[2]===''||+m[2]>=2)?m[1]:null;};
export const numOf=id=>{const m=/(\d+)$/.exec(id??'');return m?+m[1]:1;};
export const validId=id=>!!kindOf(id);
export const idOf=(kind,n=1)=>n>1?kind+n:kind;
export const keyOf=id=>{const k=kindOf(id);if(!k)return null;const n=numOf(id);return n>1?`${BASE[k]}-${n}`:BASE[k];};
// Once regional, a trade is run from the page of its network: its doors lead there, and its first business is the pilot shop.
export const netHref=kind=>kind==='arcade'?'./reseau.html':`./reseau.html?k=${kind}`;
export function netPage(kind){try{return BASE[kind]&&JSON.parse(localStorage.getItem('marketfront-holding'))?.exp?.c?.[kind]?.scope>0?netHref(kind):null;}catch{return null;}}
export const pageOf=(href,id)=>!id||id===kindOf(id)?href:`${href}?i=${encodeURIComponent(id)}`;
export const hrefOf=(href,id)=>netPage(kindOf(id))??pageOf(href,id);
// The instance a game page plays: `?i=` when it names an instance of this kind, the first one otherwise.
export function pageId(kind){try{const i=new URLSearchParams(location.search).get('i');if(i&&kindOf(i)===kind)return i;}catch{}return kind;}
const hqRecord=()=>{try{const o=JSON.parse(localStorage.getItem(HQKEY));return o&&typeof o==='object'?o:null;}catch{return null;}};
// Every instance the group may have: the first one of each kind, and every instance the HQ founded.
export function knownIds(){const f=hqRecord()?.founded;return [...new Set([...KINDS,...(f&&typeof f==='object'?Object.keys(f).filter(validId):[])])];}
// The name shown for an instance: the one it was given (a competitor bought keeps its name), else the kind's name and its number.
export function labelOf(id,names=hqRecord()?.names){const k=kindOf(id);if(!k)return String(id);return names?.[id]??(numOf(id)>1?`${INFO[k].name} ${numOf(id)}`:INFO[k].name);}
export const iconOf=id=>INFO[kindOf(id)]?.icon??'🏢';
