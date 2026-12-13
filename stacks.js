// Physical queues for the desk businesses (SaaSFront, TubeFront): every station gets a pile on its desk that grows with the work waiting
// (folders, tickets, bugs, tapes, comments…), items that fly to the next stage when someone works through them, a counter above the pile,
// and sparks while a worker is on the station. Nothing here decides anything: it only reads the state it is given.
// cfg: {id,x,y,z,w,h,d,color,cols?,max,count(S)→number,icon,label,sub?,out:[x,y,z]|fn(S), title?(S)→[title,sub]}
// events: [{get(S)→counter,from:[x,y,z],to:[x,y,z]|fn(S),color,w,h,d}] — an item flies each time the counter goes up.
export function createStacks(a,cfgs,events=[]){const {THREE,box,sign}=a,live=new THREE.Group();a.scene.add(live);
 cfgs=cfgs.map(c=>({...c,w:c.w*1.55,h:c.h*1.6,d:c.d*1.55}));
 const DONE='#3fbf6a',fly=[];
 const stacks=cfgs.map(c=>{const items=[];for(let i=0;i<c.max;i++){const m=box(live,c.w,c.h,c.d,0,0,0,c.color,false);m.visible=false;items.push(m);}
  const lab=sign(1.9,.5,256);lab.position.set(c.x+(c.lx??0),c.y+(c.ly??.15),c.z+(c.lz??1.15));live.add(lab);
  const tray=box(live,(c.cols>1?c.w*2.2:c.w)+.14,.03,(c.cols>2?c.d*2.2:c.d)+.14,c.x,c.y-.015,c.z,'#cfd8dd',false);
  const sp=[0,1,2].map(()=>{const m=box(live,.07,.07,.07,0,0,0,'#fff4b0',false);m.visible=false;return m;});
  return {c,items,age:items.map(()=>9),n:0,lab,sp,tray,last:''};});
 const place=(c,m,i)=>{const cols=c.cols||1,layer=Math.floor(i/cols),k=i%cols,jx=((i*37)%7-3)*.012,jz=((i*53)%5-2)*.012;
  m.position.set(c.x+(cols>1?(k%2-.5)*(c.w+.05):0)+jx,c.y+layer*c.h*1.12+c.h/2,c.z+(cols>2?(Math.floor(k/2)-.5)*(c.d+.05):0)+jz);m.rotation.y=((i*53)%9-4)*.045;};
 const resolve=(v,S)=>typeof v==='function'?v(S):v;
 const launch=(from,to,c,t0=0,w=.5,h=.06,d=.4)=>{const m=box(live,w,h,d,from[0],from[1],from[2],c,false);m.visible=false;fly.push({m,t:-t0,dur:.75,a:from,b:to,s:[w,h,d]});};
 const prev=events.map(()=>null);let last=0;
 function update(S,t){const dt=Math.min(.1,Math.max(0,t-last));last=t;
  stacks.forEach(st=>{const c=st.c,v=Math.max(0,c.count(S)),n=Math.min(c.max,Math.ceil(v-1e-6));
   if(n<st.n){const out=resolve(c.out,S);for(let k=0;k<Math.min(3,st.n-n);k++){const i=st.n-1-k,p=st.items[i].position;if(out)launch([p.x,p.y,p.z],out,DONE,k*.14,c.w,c.h,c.d);}}
   if(n>st.n)for(let i=st.n;i<n;i++)st.age[i]=0;
   st.n=n;st.items.forEach((m,i)=>{const vis=i<n;if(m.visible!==vis)m.visible=vis;if(!vis)return;place(c,m,i);st.age[i]+=dt;const s=1+.9*Math.max(0,1-st.age[i]/.35);m.scale.set(c.w*s,c.h*s,c.d*s);m.position.y+=(s-1)*.25;});
   const fr=n/c.max,tt=c.title?.(S)??[`${c.icon} ${Math.ceil(v-1e-6)}`,c.sub??c.label];st.lab.userData.set(tt[0],tt[1],{bg:fr>=.75?'#e8483aee':fr>=.5?'#f2a33aee':'#26343fdd'});st.lab.visible=n>0||!!c.title;
   const on=c.staffed?.(S);st.sp.forEach((m,k)=>{m.visible=!!on&&n>0;if(on){const u=(t*1.1+k/3)%1;m.position.set(c.x+(k-1)*.22,c.y+.15+u*.9,c.z+Math.sin(u*9+k)*.12);m.scale.setScalar(.07*(1.6-1.2*u));}});});
  events.forEach((e,i)=>{const v=e.get(S);if(prev[i]!=null&&v>prev[i])launch(e.from,resolve(e.to,S),e.color,0,e.w,e.h,e.d);prev[i]=v;});
  for(let k=fly.length-1;k>=0;k--){const f=fly[k];f.t+=dt;if(f.t<0)continue;const u=Math.min(1,f.t/f.dur);f.m.visible=true;f.m.position.set(f.a[0]+(f.b[0]-f.a[0])*u,f.a[1]+(f.b[1]-f.a[1])*u+Math.sin(Math.PI*u)*1.1,f.a[2]+(f.b[2]-f.a[2])*u);f.m.rotation.y=u*6;{const k=1-.55*u*u;f.m.scale.set(f.s[0]*k,f.s[1]*k,f.s[2]*k);}
   if(u>=1){live.remove(f.m);fly.splice(k,1);}}}
 return {update,group:live};}
