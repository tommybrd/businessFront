// The panels of the HQ are rebuilt whenever a figure changes, several times a minute when businesses earn money. Rebuilding closes an open
// list and loses a press that has begun: `holdDraw(panel)` returns a function telling whether the player is in the middle of a choice.
export function holdDraw(panel){let down=false;
 panel.addEventListener('pointerdown',()=>{down=true;});for(const e of ['pointerup','pointercancel','blur'])addEventListener(e,()=>{down=false;});
 // A list left without choosing keeps the focus: touching anything else ends the choice, and the figures move again.
 addEventListener('pointerdown',e=>{const a=document.activeElement;if(a?.tagName==='SELECT'&&panel.contains(a)&&e.target!==a)a.blur();},true);
 return ()=>down||(document.activeElement?.tagName==='SELECT'&&panel.contains(document.activeElement));}
