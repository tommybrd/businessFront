import {GAME} from './hotel-engine.js';
import {hotelDecor} from './hotel-scene.js';
import {startBiz} from './biz-app.js';
// The page of HotelFront: the shared desk-business page (biz-app.js) with this business's engine and furniture.
startBiz({...GAME,floor:'#ece4f2',wall:'#f8f4fb'},hotelDecor);
