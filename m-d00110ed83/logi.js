import {room} from './room.js';
import {GAME} from './logi-engine.js';
import {logiDecor} from './logi-scene.js';
import {startBiz} from './biz-app.js';
// The page of LogiFront: the shared business page (biz-app.js) with this business's engine and its map.
room(import.meta.url,()=>startBiz(GAME,logiDecor));
