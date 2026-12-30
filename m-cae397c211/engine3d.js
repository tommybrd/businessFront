// The one 3D engine of the game: every room draws with the same one, on the same canvas, so that the shaders are compiled once and the
// graphics card never holds two engines. A room gives back what it had on the card when it is left (memory.js).
import * as THREE from 'three';
import {always,keepCanvas,watch} from './room.js';
let R=null;const usable=()=>!!R&&!R.getContext().isContextLost();
keepCanvas(()=>{if(usable())return R.domElement;if(R){R.forceContextLoss();R=null;}return null;});
export function engineOn(canvas,clear){if(!usable()||R.domElement!==canvas)always(()=>{R=new THREE.WebGLRenderer({canvas,antialias:false});watch(canvas);});
 R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;R.outputColorSpace=THREE.SRGBColorSpace;R.setClearColor(clear);return R;}
