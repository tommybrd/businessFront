// iPhone / iPad mini comfort shared by every MarketFront page: notch and home-bar margins on the sides, dynamic viewport height for the panels
// (100vh is taller than what Safari really shows), phone-sized touch targets, no double-tap zoom, and a compact layout for a phone held sideways.
const CSS=`
html{-webkit-text-size-adjust:100%;overscroll-behavior:none}body{overscroll-behavior:none;-webkit-touch-callout:none}
#dock button,#cobtn,#qgbtn,.panel button,#teampanel button,#copanel button{box-sizing:border-box}
:where(#dock)>button{border:0;border-radius:12px;background:#ffffffe8;padding:9px 13px;font:inherit;font-size:14px;font-weight:800;color:#26343f;cursor:pointer;box-shadow:0 3px 0 #0002;white-space:nowrap}
button,select,a,label,summary{touch-action:manipulation;-webkit-tap-highlight-color:transparent}
.panel,#teampanel,#copanel{overscroll-behavior:contain;-webkit-overflow-scrolling:touch}
.hud{right:max(12px,env(safe-area-inset-right))}.brand{left:max(12px,env(safe-area-inset-left))}
#reset{left:max(12px,env(safe-area-inset-left))}#dock{right:max(12px,env(safe-area-inset-right))}
.panel,#teampanel,#copanel{right:max(12px,env(safe-area-inset-right));max-height:calc(100dvh - 140px)}
@media(pointer:coarse){#dock button,#cobtn,#qgbtn,.panel button,#teampanel button,#copanel button{min-height:42px}.panel select,#teampanel select,#copanel select{min-height:42px;font-size:16px}input,textarea{font-size:16px}}
@media(pointer:coarse){#hint{bottom:max(76px,calc(env(safe-area-inset-bottom) + 76px))}#reset{bottom:max(64px,calc(env(safe-area-inset-bottom) + 64px))}}
@media(max-width:900px){.brand{display:none}#hint{bottom:max(76px,calc(env(safe-area-inset-bottom) + 76px))!important}#reset{bottom:max(64px,calc(env(safe-area-inset-bottom) + 64px))}}
@media(min-width:601px) and (max-width:900px){#dock{gap:5px}#dock>button,#dock>a{padding:9px 7px;font-size:13px}#dock.many>button span{display:none}}
@media(max-width:600px){
 /* Every button of the dock stays on screen: they share the width, the ones with a name take more. */
 #dock{gap:5px}#dock>button,#dock>a{flex:1 1 auto;min-width:0;padding:10px 2px;text-align:center;white-space:nowrap}
 .hud{left:max(6px,env(safe-area-inset-left));right:max(6px,env(safe-area-inset-right))}
 #dock{left:max(8px,env(safe-area-inset-left));right:max(8px,env(safe-area-inset-right));bottom:max(10px,env(safe-area-inset-bottom));justify-content:flex-end}
 #hint{bottom:max(84px,calc(env(safe-area-inset-bottom) + 84px))!important;left:50%!important;max-width:calc(100vw - 24px)!important;font-size:13.5px!important;padding:8px 12px!important}
 #reset{bottom:max(64px,calc(env(safe-area-inset-bottom) + 64px))}
 .panel,#teampanel,#copanel{left:max(8px,env(safe-area-inset-left));right:max(8px,env(safe-area-inset-right));width:auto!important;bottom:max(66px,calc(env(safe-area-inset-bottom) + 66px))!important;max-height:calc(100dvh - 190px)!important}
 #report{bottom:max(130px,calc(env(safe-area-inset-bottom) + 130px))}
}
@media(max-height:500px){
 .brand{display:none}.chip{font-size:15px!important;padding:4px 9px!important;border-radius:11px}.chip small{font-size:9px!important}
 .hud{top:max(6px,env(safe-area-inset-top))}
 #hint{bottom:max(54px,calc(env(safe-area-inset-bottom) + 54px))!important;font-size:12px!important;padding:5px 10px!important;max-width:min(calc(100vw - 24px),460px)!important}
 body.biz #hint{top:max(8px,env(safe-area-inset-top))!important;bottom:auto!important;left:max(8px,env(safe-area-inset-left))!important;transform:none!important;text-align:left!important;max-width:max(190px,calc(100vw - 500px))!important}
 #dock{bottom:max(8px,env(safe-area-inset-bottom))}#dock button,#cobtn,#qgbtn{padding:7px 11px!important;font-size:13px!important;min-height:0}
 #reset{bottom:max(8px,env(safe-area-inset-bottom))}
 .panel,#teampanel,#copanel{bottom:max(52px,calc(env(safe-area-inset-bottom) + 52px))!important;top:max(54px,calc(env(safe-area-inset-top) + 54px));max-height:none!important;width:min(380px,calc(100vw - 24px))}
 #report{bottom:max(56px,calc(env(safe-area-inset-bottom) + 56px));padding:8px 14px!important}#report h2{font-size:16px;margin:0 0 4px}
 #event{top:max(58px,calc(env(safe-area-inset-top) + 58px))!important;font-size:12.5px!important;padding:5px 10px!important}
}`;
const st=document.createElement('style');st.dataset.mobile='1';st.textContent=CSS;document.head.append(st);
