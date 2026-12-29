// The picture shared by the HQ and every game: contact shadows, filmic light and colours, and labels that stay sharp on top.
// The scene is drawn into an off-screen image with its depth; a second pass finds the corners where light hardly gets in (ambient occlusion);
// a last pass puts it all together. Labels (sprites drawn over everything) are left out of it and added at the end, untouched.
// Drawing only: nothing here decides anything. On a machine that cannot follow, the picture gets simpler by itself (`level`).
import * as THREE from 'three';
import {rate,LIVE} from './pace.js';
import {createStage} from './stage.js';
const KEY='marketfront-image-v1',VS='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const AO=`varying vec2 v;uniform sampler2D tDepth;uniform vec4 uView;uniform vec2 uZ,uPx;uniform float uN;
vec3 at(vec2 p){return vec3((p-.5)*uView.xy,-(uZ.x+texture2D(tDepth,p).x*(uZ.y-uZ.x)));}
void main(){float d=texture2D(tDepth,v).x;if(d>=1.){gl_FragColor=vec4(1.);return;}vec3 P=at(v);
 vec3 l=P-at(v-vec2(uPx.x,0.)),r=at(v+vec2(uPx.x,0.))-P,b=P-at(v-vec2(0.,uPx.y)),t=at(v+vec2(0.,uPx.y))-P;
 vec3 N=normalize(cross(abs(l.z)<abs(r.z)?l:r,abs(b.z)<abs(t.z)?b:t));
 float a=6.2831853*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),near=0.,wide=0.;
 for(float i=0.;i<uN;i++){float k=(i+.5)/uN,q=a+i*2.399963;vec2 o=vec2(cos(q),sin(q))*sqrt(k);
  {vec3 D=at(v+o*.34/uView.xy)-P;float e=dot(D,D),f=max(0.,1.-e/.1156);near+=f*max(0.,dot(D,N)-.012)/(sqrt(e)+.02);}
  {vec3 D=at(v+o*1.5/uView.xy)-P;float e=dot(D,D),f=max(0.,1.-e/2.25);wide+=f*max(0.,dot(D,N)-.03)/(sqrt(e)+.05);}}
 gl_FragColor=vec4(clamp(1.-1.5*near/uN,0.,1.)*clamp(1.-1.7*wide/uN,0.,1.),0.,0.,1.);}`;
const OUT=`varying vec2 v;uniform sampler2D tColor,tAo,tDepth;uniform vec2 uPx,uZ;uniform float uAo,uGlow;
float ao(){float d=texture2D(tDepth,v).x,s=0.,w=0.;for(float x=-1.5;x<2.;x++)for(float y=-1.5;y<2.;y++){vec2 p=v+vec2(x,y)*uPx;float k=1./(1.+40.*abs(texture2D(tDepth,p).x-d)*(uZ.y-uZ.x));s+=k*texture2D(tAo,p).r;w+=k;}return s/w;}
vec3 soft(float l,vec2 r){return .25*(textureLod(tColor,v+r*uPx,l).rgb+textureLod(tColor,v-r*uPx,l).rgb+textureLod(tColor,v+vec2(r.x,-r.y)*uPx,l).rgb+textureLod(tColor,v+vec2(-r.x,r.y)*uPx,l).rgb);}
void main(){vec3 c=texture2D(tColor,v).rgb;
 if(uAo>.5){float a=ao();c*=mix(vec3(.2,.19,.24),vec3(1.),a);}
 if(uGlow>.5){vec3 g=soft(3.,vec2(4.))*.45+soft(4.,vec2(9.))*.33+soft(5.,vec2(18.))*.22;c+=max(vec3(0.),g-.82)*.55;}
 // Highlights roll off instead of burning, colours calm down a little, shadows lean to blue and light to amber.
 float m=max(c.r,max(c.g,c.b));if(m>.72){float n=1.-.28*.28/(m-.72+.28);c*=n/m;}
 float y=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(y),c,.82);c*=mix(vec3(.93,.97,1.07),vec3(1.015,1.,.97),smoothstep(.02,.6,y));
 c=pow(max(c,0.),vec3(1.09))*1.05;vec2 q=v-.5;c*=1.-.34*smoothstep(.18,.62,dot(q,q)*1.25);
 c=mix(c*12.92,1.055*pow(max(c,vec3(.0031308)),vec3(1./2.4))-.055,step(vec3(.0031308),c));
 c+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;gl_FragColor=vec4(c,1.);}`;
const LEVELS=[{ms:0,n:0,glow:0},{ms:2,n:8,glow:0},{ms:4,n:14,glow:1}];
// Takes over `renderer.render` for the main scene. `small`: a phone starts one level lower.
export function cinema(renderer,main){if(!renderer.capabilities?.isWebGL2||!renderer.extensions.has('EXT_color_buffer_float'))return;
 const small=matchMedia('(max-width:700px),(pointer:coarse)').matches,plain=renderer.render.bind(renderer),quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2)),flat=new THREE.Scene(),eye=new THREE.OrthographicCamera(-1,1,1,-1,0,1);quad.frustumCulled=false;flat.add(quad);
 let level=small?1:2;try{const v=localStorage.getItem(KEY);if(v!=null)level=Math.max(0,Math.min(level,+v||0));}catch{}
 const size=new THREE.Vector2(),px=new THREE.Vector2(),px2=new THREE.Vector2(),view=new THREE.Vector4(),zz=new THREE.Vector2();let turn=0,shot=null,ao=null,frame=0,last=0,slow=0,seen=0;
 const mAo=new THREE.ShaderMaterial({vertexShader:VS,fragmentShader:AO,depthTest:false,depthWrite:false,uniforms:{tDepth:{value:null},uView:{value:view},uZ:{value:zz},uPx:{value:px2},uN:{value:12}}});
 const mOut=new THREE.ShaderMaterial({vertexShader:VS,fragmentShader:OUT,depthTest:false,depthWrite:false,uniforms:{tColor:{value:null},tAo:{value:null},tDepth:{value:null},uPx:{value:px},uZ:{value:zz},uAo:{value:1},uGlow:{value:1}}});mOut.toneMapped=false;
 const free=()=>{shot?.depthTexture?.dispose();shot?.dispose();ao?.dispose();shot=ao=null;};
 function targets(){const L=LEVELS[level];renderer.getDrawingBufferSize(size);const w=Math.max(1,size.x),h=Math.max(1,size.y);if(shot&&shot.width===w&&shot.height===h)return L;free();
  shot=new THREE.WebGLRenderTarget(w,h,{type:THREE.HalfFloatType,samples:L.ms,generateMipmaps:!!L.glow,minFilter:L.glow?THREE.LinearMipmapLinearFilter:THREE.LinearFilter,depthTexture:new THREE.DepthTexture(w,h,THREE.UnsignedIntType)});
  const k=Math.min(1,1.25/renderer.getPixelRatio());ao=new THREE.WebGLRenderTarget(Math.max(1,Math.round(w*k)),Math.max(1,Math.round(h*k)),{type:THREE.UnsignedByteType,depthBuffer:false});return L;}
 // A machine that needs more than about 1/28 s per picture for a while gets a simpler one, and keeps it next time.
 function pace(){const now=performance.now(),d=now-last;last=now;if(document.hidden||d>120||d<=0||rate()<LIVE)return;seen++;slow+=((d>36?1:0)-slow)*.02;if(seen>150&&slow>.7&&level>0){level--;seen=0;slow=0;free();try{localStorage.setItem(KEY,String(level));}catch{}}}
 // What the scene describes, grouped (stage.js): the world on one side, the labels drawn on top on the other.
 const stage=main.userData.stage=createStage(main);let was='',skipped=0;
 // A picture identical to the one on screen is not drawn at all: nothing moved, same view, no label rewritten.
 const same=camera=>{let k=camera.position.toArray().join()+camera.quaternion.toArray().join()+camera.top+camera.left+camera.zoom+level+'|'+renderer.domElement.width+'x'+renderer.domElement.height;let n=0;for(const s of [stage.main,stage.labels])for(const o of s.children){const m=o.material;if(o.isLight)n+=o.intensity;else if(m&&!o.isBatchedMesh)n+=(m.map?.version??0)+(m.opacity??0)*7+(m.emissiveIntensity??0)*3+(m.color?m.color.r+m.color.g*2+m.color.b*3:0)+(o.instanceMatrix?.version??0)+(o.instanceColor?.version??0)+(o.count??0)*.01+m.version;}k+='|'+n;const r=k===was;was=k;return r;};
 renderer.render=(scene,camera)=>{if(scene!==main||!camera.isOrthographicCamera)return plain(scene,camera);if(document.hidden)return;pace();const map=renderer.shadowMap,every=map.autoUpdate;const moved=stage.sync();if(same(camera)&&!moved){skipped++;return;}
  if(rate()>=LIVE&&turn++%2)map.autoUpdate=false;const world=stage.main,over=()=>{const clear=renderer.autoClear;renderer.autoClear=false;plain(stage.labels,camera);renderer.autoClear=clear;};try{if(level===0){plain(world,camera);return over();}
  const L=targets();renderer.setRenderTarget(shot);plain(world,camera);
  px.set(1/shot.width,1/shot.height);px2.set(1/ao.width,1/ao.height);view.set((camera.right-camera.left)/camera.zoom,(camera.top-camera.bottom)/camera.zoom,0,0);zz.set(camera.near,camera.far);
  mAo.uniforms.tDepth.value=mOut.uniforms.tDepth.value=shot.depthTexture;mAo.uniforms.uN.value=L.n;quad.material=mAo;renderer.setRenderTarget(ao);plain(flat,eye);
  mOut.uniforms.tColor.value=shot.texture;mOut.uniforms.tAo.value=ao.texture;mOut.uniforms.uGlow.value=L.glow;quad.material=mOut;renderer.setRenderTarget(null);plain(flat,eye);
  map.autoUpdate=false;over();}finally{map.autoUpdate=every;}};
 renderer.userData={...(renderer.userData??{}),image:()=>level,stage:()=>stage.stats,skipped:()=>skipped};return free;}
// The scene is smoothed in its own image: a second smoothing of the canvas would only cost memory, except for the plainest picture.
export const smoothCanvas=()=>{try{return localStorage.getItem(KEY)==='0';}catch{return false;}};
