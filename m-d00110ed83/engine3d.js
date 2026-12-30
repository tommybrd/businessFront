// The one 3D engine of the game: every room draws with the same one, on the same canvas, so that the shaders are compiled once and the
// graphics card never holds two engines. A room gives back what it had on the card when it is left (memory.js).
import * as THREE from 'three';
import {smoothCanvas} from './render.js';
import {always,keepCanvas,watch} from './room.js';
let R=null,smooth=false;const usable=()=>!!R&&smooth===smoothCanvas()&&!R.getContext().isContextLost();
keepCanvas(()=>{if(usable())return R.domElement;if(R){R.forceContextLoss();R=null;}return null;});
export function engineOn(canvas,clear){if(!usable()||R.domElement!==canvas)always(()=>{smooth=smoothCanvas();R=new THREE.WebGLRenderer({canvas,antialias:smooth});watch(canvas);});
 R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;R.outputColorSpace=THREE.SRGBColorSpace;R.setClearColor(clear);return R;}
