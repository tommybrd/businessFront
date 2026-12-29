import {GAME} from './bakery-engine.js';
import {bakeryDecor} from './bakery-scene.js';
import {startBiz} from './biz-app.js';
// The page of CaféFront: the shared business page (biz-app.js) with this business's engine and its shop.
startBiz(GAME,bakeryDecor);
