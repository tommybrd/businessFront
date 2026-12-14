import {GAME} from './logi-engine.js';
import {logiDecor} from './logi-scene.js';
import {startBiz} from './biz-app.js';
// The page of LogiFront: the shared desk-business page (biz-app.js) with this business's engine and furniture.
startBiz({...GAME,floor:'#e4e9ee',wall:'#f2f4f6'},logiDecor);
