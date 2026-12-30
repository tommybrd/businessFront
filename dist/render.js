// The picture shared by the HQ and every game: the world straight to the screen, then the labels on top. No effect is added to it: contact
// shadows, smoothing, glow and reflections took most of the graphics card's time, for a game that has to stay simple and fluid.
// Drawing only: nothing here decides anything.
import {rate,LIVE} from './pace.js';
import {createStage} from './stage.js';
// Takes over `renderer.render` for the main scene.
export function stageOn(renderer,main){const plain=renderer.render.bind(renderer),stage=main.userData.stage=createStage(main);let was='',skipped=0,turn=0;
 // A picture identical to the one on screen is not drawn at all: nothing moved, same view, no label rewritten.
 const same=camera=>{let k=camera.position.toArray().join()+camera.quaternion.toArray().join()+camera.top+camera.left+camera.zoom+'|'+renderer.domElement.width+'x'+renderer.domElement.height;let n=0;for(const s of [stage.main,stage.labels])for(const o of s.children){const m=o.material;if(o.isLight)n+=o.intensity;else if(m&&!o.isBatchedMesh)n+=(m.map?.version??0)+(m.opacity??0)*7+(m.emissiveIntensity??0)*3+(m.color?m.color.r+m.color.g*2+m.color.b*3:0)+(o.instanceMatrix?.version??0)+(o.instanceColor?.version??0)+(o.count??0)*.01+m.version;}k+='|'+n;const r=k===was;was=k;return r;};
 renderer.render=(scene,camera)=>{if(scene!==main||!camera.isOrthographicCamera)return plain(scene,camera);if(document.hidden)return;const moved=stage.sync();if(same(camera)&&!moved){skipped++;return;}
  const map=renderer.shadowMap,every=map.autoUpdate,clear=renderer.autoClear;if(rate()>=LIVE&&turn++%2)map.autoUpdate=false;
  try{plain(stage.main,camera);map.autoUpdate=renderer.autoClear=false;plain(stage.labels,camera);}finally{map.autoUpdate=every;renderer.autoClear=clear;}};
 renderer.userData={...(renderer.userData??{}),stage:()=>stage.stats,skipped:()=>skipped};}
