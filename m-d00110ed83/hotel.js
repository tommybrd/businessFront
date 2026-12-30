import {room} from './room.js';
import {GAME} from './hotel-engine.js';
import {hotelDecor} from './hotel-scene.js';
import {startBiz} from './biz-app.js';
// The page of HotelFront: the shared business page (biz-app.js) with this business's engine and its own building.
room(import.meta.url,()=>startBiz(GAME,hotelDecor));
