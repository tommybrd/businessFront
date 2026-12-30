import {room} from './room.js';
import {GAME} from './bakery-engine.js';
import {bakeryDecor} from './bakery-scene.js';
import {startBiz} from './biz-app.js';
// The page of CaféFront: the shared business page (biz-app.js) with this business's engine and its shop.
room(import.meta.url,()=>startBiz(GAME,bakeryDecor));
