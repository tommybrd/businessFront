import {GAME} from './btp-engine.js';
import {btpDecor} from './btp-scene.js';
import {startBiz} from './biz-app.js';
// The page of BuildFront: the shared desk-business page (biz-app.js) with this business's engine and furniture.
startBiz({...GAME,floor:'#efe7d6',wall:'#f8f3ea'},btpDecor);
