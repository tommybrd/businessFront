// Physical queues for the desk businesses (SaaSFront, TubeFront): every unit of work waiting is ONE visible object (a folder, a ticket, a bug card…),
// piled on the desk, then in more and more piles on the floor beside it, so the heap really grows and shrinks with the work. Items that get processed
// fly to the next stage, a counter sits in front of the desk, and sparks rise while a worker is on the station. All the items of a pile are one
// InstancedMesh (hundreds of folders cost a single draw call). Nothing here decides anything: it only reads the state it is given.
// Big backlogs stay readable: at most `max` objects are drawn; past that one object stands for q units (q = ceil(count/max)) and the counter says so.
// cfg: {id,x,y,z,w,h,d,color,max,count(S)→number,icon,sub,out:[x,y,z]|fn(S),title?(S)→[title,sub],staffed?(S),
//       nd?(piles on the desk, 3) hd?(items per desk pile, 12) hf?(per floor pile, 20) cc?(floor columns, 4) dir?(-1|1 side of the overflow) axis?('x'|'z') fy?(floor height)}
// events: [{get(S)→counter,from:[x,y,z],to:[x,y,z]|fn(S),color,w,h,d}] — an item flies each time the counter goes up.
export function createStacks(a,cfgs0,events=[]){const {THREE,box,sign}=a,live=new THREE.Group();a.scene.add(live);
 const cfgs=cfgs0.map(c=>{const o={nd:3,hd:12,hf:20,cc:4,dir:-1,axis:'x',fy:0,...c,w:c.w*1.55,h:c.h*1.6,d:c.d*1.55};return o;});
 const DONE='#3fbf6a',fly=[],dummy=new THREE.Object3D(),col=new THREE.Color(),geo=new THREE.BoxGeometry(1,1,1);
 // Where the i-th item lives: first the piles on the desk, then the piles on the floor beside it.
 function pos(c,i,out=[0,0,0]){const sp=Math.max(c.w,c.d)+.1,deskN=c.nd*c.hd,jx=((i*37)%7-3)*.012,jz=((i*53)%5-2)*.012;
  if(i<deskN){const s=Math.floor(i/c.hd),k=i%c.hd,o=(s-(c.nd-1)/2)*sp;out[0]=c.x+(c.axis==='z'?0:o)+jx;out[1]=c.y+k*c.h*1.12+c.h/2;out[2]=c.z+(c.axis==='z'?o:0)+jz;}
  else{const j=i-deskN,s=Math.floor(j/c.hf),k=j%c.hf,cx=s%c.cc,row=Math.floor(s/c.cc);out[0]=c.x+c.dir*(2.1+cx*sp)+jx;out[1]=c.fy+k*c.h*1.12+c.h/2;out[2]=c.z+(row-1)*sp-.2+jz;}
  return out;}
 const stacks=cfgs.map(c=>{const mat=new THREE.MeshStandardMaterial({color:'#ffffff',roughness:.85}),im=new THREE.InstancedMesh(geo,mat,c.max);im.count=0;im.frustumCulled=false;live.add(im);
  const base=new THREE.Color(c.color);for(let i=0;i<c.max;i++){col.copy(base).multiplyScalar(.86+((i*37)%11)/11*.26);im.setColorAt(i,col);}im.instanceColor.needsUpdate=true;
  const lab=sign(1.9,.5,256);lab.position.set(c.x+(c.lx??0),c.y+(c.ly??.15),c.z+(c.lz??1.15));live.add(lab);
  const sp=[0,1,2].map(()=>{const m=box(live,.07,.07,.07,0,0,0,'#fff4b0',false);m.visible=false;return m;});
  return {c,im,n:0,age:new Map(),lab,sp,p:[0,0,0]};});
 const put=(st,i,s=1)=>{const c=st.c;pos(c,i,st.p);dummy.position.set(st.p[0],st.p[1]+(s-1)*c.h*.5,st.p[2]);dummy.rotation.set(0,((i*53)%9-4)*.045,0);dummy.scale.set(c.w*s,c.h*s,c.d*s);dummy.updateMatrix();st.im.setMatrixAt(i,dummy.matrix);};
 const resolve=(v,S)=>typeof v==='function'?v(S):v;
 const launch=(from,to,c,t0=0,w=.5,h=.06,d=.4)=>{const m=box(live,w,h,d,from[0],from[1],from[2],c,false);m.visible=false;fly.push({m,t:-t0,dur:.75,a:from,b:to,s:[w,h,d]});};
 const prev=events.map(()=>null);let last=0;
 function update(S,t){const dt=Math.min(.1,Math.max(0,t-last));last=t;
  for(const st of stacks){const c=st.c,v=Math.max(0,c.count(S)),q=Math.max(1,Math.ceil(v/c.max)),n=Math.min(c.max,Math.ceil(v/q-1e-6));
   if(n<st.n){const out=resolve(c.out,S);if(out)for(let k=0;k<Math.min(3,st.n-n);k++){const p=pos(c,st.n-1-k,[0,0,0]);launch(p,out,DONE,k*.14,c.w,c.h,c.d);}}
   let dirty=n!==st.n;if(n>st.n)for(let i=st.n;i<n;i++)st.age.set(i,0);
   for(const i of [...st.age.keys()])if(i>=n)st.age.delete(i);
   if(dirty){for(let i=0;i<n;i++)put(st,i);}
   for(const [i,ag] of st.age){const g=ag+dt;if(g>=.35){st.age.delete(i);put(st,i);dirty=true;}else{st.age.set(i,g);put(st,i,1+.9*(1-g/.35));dirty=true;}}
   st.n=n;st.im.count=n;if(dirty)st.im.instanceMatrix.needsUpdate=true;
   const fr=Math.min(1,v/c.max),fmt=x=>Math.ceil(x-1e-6).toLocaleString('fr-FR'),tt=c.title?.(S)??[`${c.icon} ${fmt(v)}`,(c.sub??'')+(q>1?` · 1 pile = ${q}`:'')];st.lab.userData.set(tt[0],tt[1],{bg:fr>=.75?'#e8483aee':fr>=.5?'#f2a33aee':'#26343fdd'});st.lab.visible=n>0||!!c.title;
   const on=c.staffed?.(S);st.sp.forEach((m,k)=>{m.visible=!!on&&n>0;if(on){const u=(t*1.1+k/3)%1;m.position.set(c.x+(k-1)*.22,c.y+.15+u*.9,c.z+Math.sin(u*9+k)*.12);m.scale.setScalar(.07*(1.6-1.2*u));}});}
  events.forEach((e,i)=>{const v=e.get(S);if(prev[i]!=null&&v>prev[i])launch(e.from,resolve(e.to,S),e.color,0,e.w,e.h,e.d);prev[i]=v;});
  for(let k=fly.length-1;k>=0;k--){const f=fly[k];f.t+=dt;if(f.t<0)continue;const u=Math.min(1,f.t/f.dur);f.m.visible=true;f.m.position.set(f.a[0]+(f.b[0]-f.a[0])*u,f.a[1]+(f.b[1]-f.a[1])*u+Math.sin(Math.PI*u)*1.1,f.a[2]+(f.b[2]-f.a[2])*u);f.m.rotation.y=u*6;{const q=1-.55*u*u;f.m.scale.set(f.s[0]*q,f.s[1]*q,f.s[2]*q);}
   if(u>=1){live.remove(f.m);fly.splice(k,1);}}}
 return {update,group:live,pos:(id,i)=>{const st=stacks.find(s=>s.c.id===id);return st?pos(st.c,i,[0,0,0]):null;},count:id=>stacks.find(s=>s.c.id===id)?.n??0};}
