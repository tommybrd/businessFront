// Robots that have almost nothing to do. Each one is paid every month (finance.js), so a team that is too large sinks a small business without a
// sign. The engines note how busy a robot is over the last minutes (`h.use`, slower than the gauge of the panel); this says who can leave.
import {robotYear} from './finance.js';
export const SLOW=400,IDLE=.12;
export const track=(h,busy,dt)=>{const u=h.use??.5;h.use=u+(busy-u)*(1-Math.exp(-dt/SLOW));};
const useOf=h=>h.use??.5;
// The least busy first, as long as those who stay can take over their work. A robot at rest was put there by the player: it is left alone.
export function idleOf(s){const T=(s?.helpers??[]).filter(h=>h&&h.loop!=='rest'),out=[];let n=T.length,sum=T.reduce((t,h)=>t+useOf(h),0);
 for(const h of [...T].sort((a,b)=>useOf(a)-useOf(b))){if(useOf(h)>=IDLE||n<=1||sum>.7*(n-1))break;const last=!T.some(x=>x!==h&&!out.includes(x)&&(x.loop===h.loop||x.autoMode||x.auto>=2));if(last)continue;out.push(h);n--;}return out;}
export const idleCost=(s,kind,L=idleOf(s))=>L.reduce((t,h)=>t+robotYear(kind,h.paid),0);
export function dismiss(s,fire){let n=0;for(const id of idleOf(s).map(h=>h.id))if(fire(id))n++;return n;}
