import {CONFIG,PHASE} from './config.js';
export function dailyRecord(snapshot,date){
 return snapshot.dailyRecords[date]??(snapshot.dailyRecords[date]={date,assignedNewIds:[],answeredIds:[],checkedIn:false});
}
export class TaskPlanner{
 constructor(repository){this.repository=repository}
 buildPlan(snapshot,date){
  const existed=Object.hasOwn(snapshot.dailyRecords,date);
  const record=dailyRecord(snapshot,date);
  if(!existed||!record.assignedNewIds.length){
   record.assignedNewIds=this.repository.words.filter(w=>!snapshot.wordProgress[w.wordId]).slice(0,CONFIG.newWords).map(w=>w.wordId);
  }
  const due=Object.values(snapshot.wordProgress).filter(p=>p.phase!==PHASE.MASTERED&&p.dueDate<=date&&this.repository.get(p.wordId)).sort((a,b)=>a.dueDate.localeCompare(b.dueDate)||a.wordId.localeCompare(b.wordId)).map(p=>p.wordId);
  return {due,newIds:record.assignedNewIds.filter(id=>!snapshot.wordProgress[id]&&this.repository.get(id)),assigned:record.assignedNewIds.length};
 }
}
