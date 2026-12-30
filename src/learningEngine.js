import {CONFIG,PHASE,addDays} from './config.js';
import {CheckInService} from './checkIn.js';
export class LearningEngine{
 constructor(checkIn=new CheckInService()){this.checkIn=checkIn}
 applyAnswer(snapshot,question,result,date,submittedAt=new Date().toISOString()){
  if(snapshot.answerHistory.some(r=>r.recordId===question.recordId))throw Error('本题已经提交');
  const id=question.wordId;
  const p=snapshot.wordProgress[id]??{wordId:id,phase:PHASE.CHOICE,streak:0,reviewStep:0,dueDate:date,wrongCount:0};
  if(p.phase===PHASE.MASTERED||(p.phase===PHASE.SPELL)!==(question.mode==='SPELL'))throw Error('题目状态已变化，请重新开始');
  if(p.dueDate>date)throw Error('尚未到期，请按计划复习');
  if(!result.correct){p.phase=PHASE.CHOICE;p.streak=0;p.reviewStep=0;p.dueDate=date;p.wrongCount++}
  else if(question.mode==='SPELL'){p.phase=PHASE.MASTERED;p.dueDate=null}
  else {p.streak++;p.reviewStep=p.streak;p.phase=p.streak===3?PHASE.SPELL:PHASE.CHOICE;p.dueDate=addDays(date,CONFIG.intervals[p.streak-1])}
  snapshot.wordProgress[id]=p;
  snapshot.answerHistory.push({recordId:question.recordId,wordId:id,mode:question.mode,correct:result.correct,expectedAnswer:result.expectedAnswer,date,submittedAt});
  this.checkIn.recordWord(snapshot,id,date);
  return p;
 }
}
