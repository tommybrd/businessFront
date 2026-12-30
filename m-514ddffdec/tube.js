import {room} from './room.js';
import {GAME} from './tube-engine.js';
import {tubeDecor} from './tube-scene.js';
import {startBiz} from './biz-app.js';
// The page of TubeFront: the shared desk-business page (biz-app.js) with this business's engine and furniture.
room(import.meta.url,()=>startBiz({...GAME,floor:'#f3e6e2',wall:'#fbf3f1'},tubeDecor));
