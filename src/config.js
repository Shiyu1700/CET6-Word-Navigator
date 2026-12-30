export const CONFIG = Object.freeze({newWords:20,checkInWords:20,intervals:[1,2,4],schemaVersion:1,storageKey:'word-voyage-v1'});
export const PHASE = Object.freeze({UNSEEN:'UNSEEN',CHOICE:'CHOICE',SPELL:'SPELL',MASTERED:'MASTERED'});
export function localDate(d=new Date()){return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
export function addDays(s,n){const [y,m,d]=s.split('-').map(Number);const t=new Date(y,m-1,d,12);t.setDate(t.getDate()+n);return localDate(t)}
export function validDate(s){return typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&addDays(s,0)===s}
