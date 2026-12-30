import {CONFIG,addDays} from './config.js';
import {dailyRecord} from './taskPlanner.js';
export class CheckInService{
 recordWord(snapshot,id,date){
  const r=dailyRecord(snapshot,date);
  if(!r.answeredIds.includes(id))r.answeredIds.push(id);
  r.checkedIn=r.answeredIds.length>=CONFIG.checkInWords;
  return r;
 }
 streak(snapshot,date){
  let d=snapshot.dailyRecords[date]?.checkedIn?date:addDays(date,-1),count=0;
  while(snapshot.dailyRecords[d]?.checkedIn){count++;d=addDays(d,-1)}
  return count;
 }
}
