import {room} from './room.js';
import {GAME} from './gym-engine.js';
import {gymDecor} from './gym-scene.js';
import {startBiz} from './biz-app.js';
// The page of GymFront: the shared business page (biz-app.js) with this business's engine and its gym floor.
room(import.meta.url,()=>startBiz(GAME,gymDecor));
