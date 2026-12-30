import {CONFIG, PHASE, validDate} from './config.js';
export const emptySnapshot=()=>({schemaVersion:CONFIG.schemaVersion,wordProgress:{},dailyRecords:{},answerHistory:[]});
const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const uniqueStrings=a=>Array.isArray(a)&&a.every(v=>typeof v==='string')&&new Set(a).size===a.length;
export function validateSnapshot(s){
  if(!object(s)||s.schemaVersion!==CONFIG.schemaVersion||!object(s.wordProgress)||!object(s.dailyRecords)||!Array.isArray(s.answerHistory))throw Error('数据格式或版本不兼容');
  for(const [id,p] of Object.entries(s.wordProgress)){
    if(!object(p)||p.wordId!==id||![PHASE.CHOICE,PHASE.SPELL,PHASE.MASTERED].includes(p.phase)||!Number.isInteger(p.streak)||p.streak<0||p.streak>3||!Number.isInteger(p.reviewStep)||p.reviewStep!==p.streak||!Number.isInteger(p.wrongCount)||p.wrongCount<0||(p.phase===PHASE.MASTERED?p.dueDate!==null:!validDate(p.dueDate))||((p.phase===PHASE.SPELL||p.phase===PHASE.MASTERED)!==(p.streak===3)))throw Error('单词进度无效');
  }
  for(const [date,r] of Object.entries(s.dailyRecords)){
    if(!validDate(date)||!object(r)||r.date!==date||!uniqueStrings(r.assignedNewIds)||r.assignedNewIds.length>CONFIG.newWords||!uniqueStrings(r.answeredIds)||r.checkedIn!==(r.answeredIds.length>=CONFIG.checkInWords))throw Error('每日记录无效');
  }
  const ids=new Set();
  for(const r of s.answerHistory){if(!object(r)||typeof r.recordId!=='string'||ids.has(r.recordId)||typeof r.wordId!=='string'||!['CHOICE','SPELL'].includes(r.mode)||typeof r.correct!=='boolean'||typeof r.expectedAnswer!=='string'||!validDate(r.date)||typeof r.submittedAt!=='string')throw Error('答题历史无效');ids.add(r.recordId)}
  return s;
}
export class LocalStore{
 constructor(storage,key=CONFIG.storageKey){this.storage=storage;this.key=key}
 loadSnapshot(){const raw=this.storage.getItem(this.key);return raw===null?emptySnapshot():validateSnapshot(JSON.parse(raw))}
 saveSnapshot(snapshot){validateSnapshot(snapshot);this.storage.setItem(this.key,JSON.stringify(snapshot))}
}
