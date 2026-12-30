import {room} from './room.js';
import {GAME} from './btp-engine.js';
import {btpDecor} from './btp-scene.js';
import {startBiz} from './biz-app.js';
// The page of BuildFront: the shared business page (biz-app.js) with this business's engine and its building yard.
room(import.meta.url,()=>startBiz(GAME,btpDecor));
