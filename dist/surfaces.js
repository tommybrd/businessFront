// What floors, walls and yards are made of: tiles with joints, parquet, concrete, sports rubber, carpet, brick, plaster. The pattern is computed
// from the place in the world, so it has the right size on any plane or box, needs no picture to load, and stays sharp at every zoom.
import * as THREE from 'three';
const NOISE=`float sH(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float sN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(sH(i),sH(i+vec2(1.,0.)),f.x),mix(sH(i+vec2(0.,1.)),sH(i+1.),f.x),f.y);}
float sF(vec2 p){return sN(p)*.5+sN(p*2.3+7.)*.3+sN(p*5.1+3.)*.2;}
float sL(vec2 q,float w){vec2 f=abs(fract(q)-.5),a=fwidth(q)+1e-4;vec2 e=smoothstep(.5-w-a,.5-w+a*.4,f);return max(e.x,e.y)/(1.+3.*max(a.x,a.y));}`;
// Each one changes `c` (the colour) and `r` (how rough it is) at the point `q` of the surface, in game units; `h` is the height above the floor.
const CODE={
 tile:`vec2 k=q/1.1;float n=sH(floor(k)),v=sF(q*1.7+n*9.);c*=.93+.09*n+.07*v;float j=sL(k,.012);c*=1.-.3*j;r=mix(r*(.42+.25*v),.95,j);`,
 marble:`vec2 k=q/1.6;float n=sH(floor(k)),v=sF(q*.9+n*17.),w=smoothstep(.05,0.,abs(sF(q*1.1+vec2(n*31.,v))-.5));c*=.94+.07*n;c=mix(c,c*vec3(.72,.74,.78),w*.55);float j=sL(k,.008);c*=1.-.28*j;r=mix(.2+.1*v,.9,j);`,
 wood:`float row=floor(q.y/.3),o=sH(vec2(row,3.))*2.6;vec2 k=vec2((q.x+o)/2.6,q.y/.3);float n=sH(floor(k)),g=sN(vec2(q.x*1.5+n*40.,q.y*26.))*.6+sN(vec2(q.x*4.,q.y*70.))*.4;c*=.8+.24*n+.2*(g-.5);float j=sL(k,.02);c*=1.-.35*j;r=.42+.2*g;`,
 concrete:`float v=sF(q*.55),f=sN(q*14.);c*=.86+.2*v+.05*f;float j=sL(q/4.,.0035);c*=1.-.3*j;r=.62+.25*v;`,
 rubber:`float s=sH(floor(q*26.)),t=sH(floor(q*26.)+9.);c*=.93+.1*sF(q*.8);if(s>.9)c=mix(c,vec3(.75,.8,.84)*(.4+.6*t),.5/(1.+8.*fwidth(q.x)*4.));float j=sL(q/2.,.004);c*=1.-.3*j;r=.86;`,
 carpet:`float f=sN(q*34.)*.5+sN(q*vec2(9.,60.))*.5;c*=.88+.2*f;vec2 k=q/1.3;c*=.97+.05*step(.5,fract((floor(k.x)+floor(k.y))*.5+.25));r=1.;`,
 brick:`vec2 k=vec2(q.x/.62,h/.21);k.x+=.5*mod(floor(k.y),2.);float n=sH(floor(k)),v=sN(q*vec2(9.,9.)+h*7.);c*=.8+.24*n+.1*v;vec2 f=abs(fract(k)-.5),a=fwidth(k)+1e-4;float j=max(smoothstep(.47-a.x,.485,f.x),smoothstep(.42-a.y,.46,f.y));c=mix(c,vec3(dot(c,vec3(.34)))*1.12,j*.65);r=.93;`,
 plaster:`c*=.95+.07*sF(vec2(q.x,h)*1.6);if(h<.95){float g=sN(vec2(q.x*7.,h*1.2));c*=mix(vec3(.62,.6,.6),vec3(.68,.65,.64),g);float p=abs(fract(q.x/.7)-.5);c*=1.-.22*smoothstep(.475,.49,p);}else if(h<1.03)c*=1.06;r=.88;`,
 paint:`c*=.95+.07*sF(vec2(q.x,h)*1.4);c*=mix(.86,1.,smoothstep(0.,1.1,h));r=.9;`,
 water:`float a=sN(q*2.1),b=sN(q*3.7+a*2.),w=smoothstep(.09,0.,abs(a-b));c*=.82+.3*sF(q*.35);c+=w*vec3(.1,.13,.14);r=.14;`,
 asphalt:`float s=sH(floor(q*30.)),v=sF(q*.5);c*=.84+.2*v;c+=(s-.5)*.05/(1.+6.*fwidth(q.x)*4.);r=.95;`,
 path:`float v=sF(q*.9),s=sN(q*13.);c*=.84+.2*v+.08*s;r=1.;`,
 yard:`float v=sF(q*.22),f=sN(q*9.);c*=.84+.24*v+.08*f;r=1.;`};
// Turns a standard material into one of these. A wall is read along its length whatever its direction; a floor from above.
export function surface(m,kind){const code=CODE[kind];if(!code)return m;m.onBeforeCompile=s=>{
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 sP;').replace('#include <project_vertex>','#include <project_vertex>\n#ifdef USE_BATCHING\nsP=(modelMatrix*batchingMatrix*vec4(transformed,1.)).xyz;\n#else\nsP=(modelMatrix*vec4(transformed,1.)).xyz;\n#endif');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 sP;\n'+NOISE).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
{vec3 nn=normalize(cross(dFdx(sP),dFdy(sP)));vec3 an=abs(nn);float h=sP.y,r=roughnessFactor;vec2 q=an.y>.6?sP.xz:an.x>an.z?sP.zy:sP.xy;vec3 c=diffuseColor.rgb;${kind==='brick'||kind==='plaster'||kind==='paint'?'if(an.y<=.6)':''}{${code}}diffuseColor.rgb=c;roughnessFactor=clamp(r,.05,1.);}`);};
 m.customProgramCacheKey=()=>'s-'+kind;return m;}
export const ground=(color,kind,o={})=>surface(new THREE.MeshStandardMaterial({color,roughness:.8,...o}),kind);
// The floor and the walls of each business, and what surrounds it.
export const ROOMS={saas:['wood','#b98a5e','brick','#b5694c'],tube:['concrete','#a9a6a2','paint','#5d6673'],bakery:['tile','#d9c2a0','plaster','#efe2cc'],hotel:['carpet','#7c5f6d','plaster','#e6d9c6'],arcade:['tile','#c4b08e','brick','#a85a41'],camping:['yard','#7d9659','plaster','#e2dccb'],gym:['rubber','#59626a','brick','#a9aaa8'],logi:['yard','#93aa6c'],btp:['yard','#97a672']},HALL={...ROOMS,logi:['concrete','#a3a7a8','paint','#8d9aa3'],btp:['concrete','#a8957a','brick','#b98a55']};
// The ground around a room: a paved yard under and around it, so that the building stands somewhere instead of floating on a colour.
export function apron(scene,x,z,w,d,bg){const k=new THREE.Color(bg).lerp(new THREE.Color('#7f868a'),.72),yard=new THREE.Mesh(new THREE.PlaneGeometry(260,260),ground(k,'concrete'));yard.rotation.x=-Math.PI/2;yard.position.set(x,-.16,z);yard.receiveShadow=true;
 const slab=new THREE.Mesh(new THREE.BoxGeometry(w+1.4,.14,d+1.4),ground('#b9b7b1','concrete'));slab.position.set(x,-.09,z);slab.receiveShadow=true;scene.add(yard,slab);return {yard,slab};}
// A place to stand on: a bright rim painted on the floor and a light tint inside, so that the floor still shows.
export function ring(color,glow=.4){const m=new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:glow,roughness:.6,transparent:true,depthWrite:false});m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 rP;').replace('#include <begin_vertex>','#include <begin_vertex>\nrP=position.xz;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 rP;').replace('#include <color_fragment>','#include <color_fragment>\n{float d=length(rP),a=fwidth(d);diffuseColor.a*=mix(.2+.16*d*d,.95,smoothstep(.87-a,.87+a,d));}');};m.customProgramCacheKey=()=>'ring';return m;}
