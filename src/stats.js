import {PHASE} from './config.js';
import {CheckInService} from './checkIn.js';
export class StatsService{
 summary(snapshot,date,plan){
  const records=snapshot.answerHistory;
  const daily=snapshot.dailyRecords[date];
  const first=new Map();
  for(const r of records)if(!first.has(r.wordId))first.set(r.wordId,r.date);
  return {learned:Object.keys(snapshot.wordProgress).length,mastered:Object.values(snapshot.wordProgress).filter(p=>p.phase===PHASE.MASTERED).length,newToday:[...first.values()].filter(d=>d===date).length,due:plan.due.length,remainingNew:plan.newIds.length,answered:daily?.answeredIds.length??0,checkedIn:daily?.checkedIn??false,streak:new CheckInService().streak(snapshot,date),totalAnswers:records.length,accuracy:records.length?Math.round(records.filter(r=>r.correct).length/records.length*100):null}
 }
 wrongWords(snapshot){const ids=new Map();for(const r of snapshot.answerHistory)if(!r.correct)ids.set(r.wordId,r.submittedAt);return [...ids].reverse().sort((a,b)=>b[1].localeCompare(a[1])).map(([wordId,lastWrong])=>({wordId,lastWrong,progress:snapshot.wordProgress[wordId]}))}
}
