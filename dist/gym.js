import {GAME} from './gym-engine.js';
import {gymDecor} from './gym-scene.js';
import {startBiz} from './biz-app.js';
// The page of GymFront: the shared desk-business page (biz-app.js) with this business's engine and furniture.
startBiz({...GAME,floor:'#e2efe6',wall:'#f3f8f4'},gymDecor);
