// « 💡 Idée »: what the player sends from the game becomes an issue of the GitHub repository, with a recap of the game of the moment.
// Pure rules, no DOM: the recap, the text of the issue, the prefilled link, and the sending with its waiting list (ideas-ui.js draws the form).
//  - Without a key, GitHub opens with the issue already filled in; the player validates it there.
//  - With a key (a GitHub token of the owner, limited to the issues of this repository), the issue leaves without quitting the game. The key is
//    typed by the player, kept in this browser only, sent to api.github.com only, and never written in an issue: every text goes through `clean`.
export const REPO='tommybrd/businessFront',API=`https://api.github.com/repos/${REPO}/issues`,LIST=`https://github.com/${REPO}/issues`;
export const KEYS={key:'marketfront-ideas-key-v1',queue:'marketfront-ideas-queue-v1',draft:'marketfront-ideas-draft-v1',plain:'marketfront-ideas-plain-v1'};
export const TYPES={idee:{i:'💡',n:'Idée',label:'idée',ex:'Ex. : pouvoir vendre des glaces l’été'},bug:{i:'🐞',n:'Bug',label:'bug',ex:'Ex. : le four 3 ne s’arrête plus'},reglage:{i:'🎚️',n:'Réglage',label:'réglage',ex:'Ex. : cette machine coûte trop cher'}};
export const KEY_URL=`https://github.com/settings/personal-access-tokens/new?name=BusinessFront+idees&description=Envoyer+des+issues+depuis+le+jeu&target_name=${REPO.split('/')[0]}&expires_in=365&issues=write`;
export const MAX_TEXT=6000,MAX_BODY=60000,MAX_LINK=7400;
// Only the narrow kind of key is accepted: a classic one would open every repository of the account.
export const goodKey=k=>/^github_pat_[A-Za-z0-9_]{40,255}$/.test(String(k??'').trim());
export const clean=t=>String(t??'').replace(/\b(?:github_pat_|gh[pousr]_)[A-Za-z0-9_]{8,}/g,'[clé retirée]');
// Nobody is called by an @ written in a game.
const calm=t=>clean(t).replace(/@(?=[A-Za-z0-9])/g,'@\u200b'),cell=t=>calm(t).replace(/\s+/g,' ').replace(/</g,'&lt;').replace(/\|/g,'\\|').trim();
const cutTo=(t,n)=>t.length>n?t.slice(0,n-1).replace(/[\ud800-\udbff]$/,'')+'…':t;

// The recap: rows [name, value], the most useful first. `c` is what ideas-ui.js read on the page and in the game; what is missing is left out.
const list=(a,n=99)=>(Array.isArray(a)?a:[]).filter(Boolean).slice(0,n).join(' ; ');
export function recapOf(c={}){const s=c.state??{},R=[],put=(k,v)=>{v=cutTo(clean(v??'').replace(/\s+/g,' ').trim(),700);if(v)R.push([k,v]);};
 put('Jeu',[c.place,s.day!=null?`jour ${s.day}`:'',c.scale].filter(Boolean).join(', '));
 put('Compteurs',list(c.hud));put('Message affiché',c.hint);
 put('Écran',[c.panels?.length?`ouvert : ${c.panels.join(', ')}`:'aucun panneau ouvert',c.zoom!=null?`zoom ${Math.round(c.zoom*100)} %`:'',c.speed].filter(Boolean).join(', '));
 put('Erreurs',c.errors?.length?list(c.errors,5):'aucune');
 put('Derniers gestes',list(c.acts,12));
 if(c.diag){put('Diagnostic',list([c.diag.headline,...(c.diag.rows??[]).filter(r=>r&&r.status!=='ok').map(r=>`${r.label} : ${r.value}`)],10));}
 const L=Object.entries(s.levels??{}).filter(([,v])=>Number.isFinite(v)&&v>0);put('Niveaux',L.length?L.map(([k,v])=>`${k} ${v}`).join(', '):'');
 const H=Array.isArray(s.helpers)?s.helpers:[],W=(c.loads??[]).filter(Number.isFinite);put('Équipe',H.length?`${H.length} robot${H.length>1?'s':''}${W.length?`, charge de ${Math.round(Math.min(...W)*100)} à ${Math.round(Math.max(...W)*100)} %`:''}`:'');
 put('Comex',(s.gov?.cx??[]).map(l=>l[1]).join(', '));put('Entreprises',list(c.group,20));
 put('Clavier',c.keys);put('Appareil',c.device);put('Version',c.version);return R;}

// The state of the business, cut short: enough to replay a problem, without the names of the people who play together.
const HIDE=/^(guests|players|popups|name|names|nom|pseudo|who|room|code|key|token|log|hist)$/i;
export function digest(v,depth=0){if(typeof v==='number')return Number.isFinite(v)?Math.round(v*100)/100:String(v);if(typeof v==='string')return cutTo(clean(v),60);if(v==null||typeof v==='boolean')return v??null;if(typeof v!=='object')return undefined;
 if(Array.isArray(v)){if(depth>=3)return `[${v.length}]`;const a=v.slice(0,depth?4:8).map(x=>digest(x,depth+1));if(v.length>a.length)a.push(`… ${v.length} en tout`);return a;}
 const ks=Object.keys(v).filter(k=>!HIDE.test(k));if(depth>=4)return `{${ks.length}}`;const o={};for(const k of ks.slice(0,80)){const x=digest(v[k],depth+1);if(x!==undefined)o[k]=x;}return o;}
export function stateText(s,max=18000){if(!s||typeof s!=='object')return '';let t=JSON.stringify(digest(s));return cutTo(t.replace(/`/g,'ʼ'),max);}

export function titleOf(place,text){const t=clean(text).trim().split('\n')[0].replace(/\s+/g,' ').trim(),short=t.length>72?t.slice(0,71).replace(/\s\S*$/,'')+'…':t;return `${place} : ${short||'sans titre'}`;}
const table=R=>'| | |\n|---|---|\n'+R.map(([a,b])=>`| ${cell(a)} | ${cell(b)} |`).join('\n');
export function bodyOf({type,text,recap=[],state=''}){const T=TYPES[type]??TYPES.idee;
 return cutTo(`${calm(text).trim().slice(0,MAX_TEXT)}\n\n**Type :** ${T.i} ${T.n}\n\n<details><summary>📎 Récap de debug</summary>\n\n${table(recap)}\n\n</details>`+(state?`\n\n<details><summary>État technique</summary>\n\n\`\`\`json\n${clean(state)}\n\`\`\`\n\n</details>`:''),MAX_BODY);}
// `tag`: the name of the trade, for the label (a business may have been renamed by the player).
export const issueOf=({place,tag,type,text,recap,state})=>({title:titleOf(place,text),body:bodyOf({type,text,recap,state}),labels:[(TYPES[type]??TYPES.idee).label,tag].filter(Boolean)});
// The prefilled page of GitHub. A link has a limited length: the recap loses its last rows first, then the text its end (`cut` tells it).
// No label in it: GitHub answers « not found » to whoever may not set them.
export function linkOf({place,type,text,recap=[]}){const make=(t,R)=>`https://github.com/${REPO}/issues/new?`+new URLSearchParams({title:titleOf(place,t),body:bodyOf({type,text:t,recap:R})});
 let R=[...recap],t=clean(text).trim(),url=make(t,R);while(url.length>MAX_LINK&&R.length){R.pop();url=make(t,R);}while(url.length>MAX_LINK&&t.length>40){t=cutTo(t,Math.floor(t.length*.85));url=make(t,R);}
 return {url,cut:R.length<recap.length||t.length<clean(text).trim().length};}

// ---- Sending. What is written is put in the waiting list first, so that a lost connection or a closed page loses nothing. ----
export const readQueue=st=>{try{const q=JSON.parse(st.getItem(KEYS.queue));return Array.isArray(q)?q.filter(x=>x&&x.id&&x.issue?.title):[];}catch{return [];}};
const writeQueue=(st,q)=>{try{if(q.length)st.setItem(KEYS.queue,JSON.stringify(q.slice(-20)));else st.removeItem(KEYS.queue);return true;}catch{return false;}};
export function enqueue(st,issue,id=`${Date.now()}-${Math.random().toString(36).slice(2,8)}`){return writeQueue(st,[...readQueue(st),{id,issue}])?id:null;}
export const drop=(st,id)=>writeQueue(st,readQueue(st).filter(x=>x.id!==id));
// One attempt. {ok,n,url} · {wait} the network or GitHub is not answering, try later · {bad} the key does not work · {no} the issue is refused.
export async function post(issue,key,f=fetch){let r;try{r=await f(API,{method:'POST',headers:{Accept:'application/vnd.github+json','Content-Type':'application/json',Authorization:`Bearer ${key}`,'X-GitHub-Api-Version':'2022-11-28'},body:JSON.stringify(issue),referrerPolicy:'no-referrer'});}catch{return {wait:true};}
 if(r.status===201){const j=await r.json().catch(()=>({}));return {ok:true,n:j.number??null,url:/^https:\/\/github\.com\//.test(j.html_url??'')?j.html_url:LIST};}
 if(r.status===429||r.status===410||r.status>=500||(r.status===403&&(r.headers?.get?.('retry-after')||r.headers?.get?.('x-ratelimit-remaining')==='0')))return {wait:true};
 return [401,403,404].includes(r.status)?{bad:true,status:r.status}:{no:true,status:r.status};}
// Sends the waiting list, oldest first, and stops at the first obstacle; a refused message leaves the list, it would block the others. Returns the result of each one: {id: result}.
export async function flush(st,key,f=fetch){const out={};if(!key)return out;for(const {id,issue} of readQueue(st)){if(!readQueue(st).some(x=>x.id===id))continue;const r=out[id]=await post(issue,key,f);if(r.ok||r.no)drop(st,id);else break;}return out;}
