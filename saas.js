import {GAME} from './saas-engine.js';
import {saasDecor} from './saas-scene.js';
import {startBiz} from './biz-app.js';
// The page of SaaSFront: the shared desk-business page (biz-app.js) with this business's engine and furniture.
startBiz({...GAME,floor:'#e4ebf3',wall:'#f4f7fa'},saasDecor);
