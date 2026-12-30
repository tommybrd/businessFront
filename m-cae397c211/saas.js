import {room} from './room.js';
import {GAME} from './saas-engine.js';
import {PANELS,act,tap,card} from './saas-view.js';
import {saasDecor} from './saas-scene.js';
import {startBiz} from './biz-app.js';
// The page of SaaSFront: the shared desk-business page (biz-app.js) with this business's engine, its automation panel and furniture.
room(import.meta.url,()=>startBiz({...GAME,floor:'#e4ebf3',wall:'#f4f7fa',span:21,panels:PANELS,act,tap,card},saasDecor));
