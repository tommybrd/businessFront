import {GAME} from './bakery-engine.js';
import {bakeryDecor} from './bakery-scene.js';
import {startBiz} from './biz-app.js';
// The page of CaféFront: the shared desk-business page (biz-app.js) with this business's engine and furniture.
startBiz({...GAME,floor:'#f1e6d6',wall:'#fbf5ec'},bakeryDecor);
