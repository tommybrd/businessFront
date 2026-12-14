// Amounts and counts for the screen, readable at any size: in full under 10 000, then in thousands (k), millions (M) and billions (Md).
// 12 345 → « 12,3 k », 4 560 000 → « 4,56 M », 2 100 000 000 → « 2,1 Md ». Used by every game and the HQ (no DOM, no storage).
const nf=(v,d)=>v.toLocaleString('fr-FR',{maximumFractionDigits:d,minimumFractionDigits:0});
const UNITS=[[1e3,'k'],[1e6,'M'],[1e9,'Md']];
const digits=x=>x<10?2:x<100?1:0,round=(x,d)=>Math.round(x*10**d)/10**d;
export function short(v){if(!Number.isFinite(v))return '—';const a=Math.abs(v),sg=v<0?'−':'';if(a<1e4)return sg+nf(Math.round(a),0);
 let i=UNITS.length-1;while(i>0&&a<UNITS[i][0])i--;let x=a/UNITS[i][0];if(round(x,digits(x))>=1000&&i<UNITS.length-1){i++;x=a/UNITS[i][0];}
 return `${sg}${nf(round(x,digits(x)),digits(x))} ${UNITS[i][1]}`;}
export const money=v=>Number.isFinite(v)?short(v)+' $':'—';
export const num=short;
