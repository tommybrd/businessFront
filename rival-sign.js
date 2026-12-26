// What the page of an attacked business shows of the attack (`s.riv`, written by holding.js from rivals.js): one line and one line below. No DOM.
export const usd2=v=>v.toLocaleString('fr-FR',{minimumFractionDigits:v%1?2:0,maximumFractionDigits:2})+' $';
const TONE={red:'#b3261e',amber:'#a35f0e'};
// price: the attacker's price of the product, when the attack is a price cut on one product. Returns null when nobody attacks.
export function rivalSign(v,price=null,name=''){if(!v?.n)return null;const t=price!=null?`${name} à ${usd2(price)}`:v.t;
 return {title:`⚔️ ${v.n}${price!=null?' : ':' '}${t}`,sub:v.on?`${v.ok?'vous répondez':'des clients partent'} · encore ${v.left}`:`dans ${v.left}${v.ok?' · réponse prête':''}`,bg:v.on&&!v.ok?TONE.red:TONE.amber};}
