import {PHASE} from './config.js';
export class QuestionService{
 constructor(repository,random=Math.random){this.repository=repository;this.random=random}
 shuffle(array){const a=[...array];for(let i=a.length-1;i>0;i--){const j=Math.floor(this.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
 createQuestion(wordId,phase=PHASE.UNSEEN){
  const w=this.repository.get(wordId);if(!w)throw Error('词条不存在');
  if(phase===PHASE.MASTERED)throw Error('已掌握单词无需再训练');
  const base={wordId,recordId:globalThis.crypto?.randomUUID?.()??Math.random().toString(36)+Date.now(),mode:phase===PHASE.SPELL?'SPELL':'CHOICE'};
  if(base.mode==='SPELL')return {...base,prompt:w.meaning,options:[]};
  const meanings=[...new Set(this.repository.words.map(v=>v.meaning))].filter(m=>m!==w.meaning);
  if(meanings.length<3)throw Error('词库中可用的干扰释义不足');
  return {...base,prompt:w.word,options:this.shuffle([w.meaning,...this.shuffle(meanings).slice(0,3)])}
 }
 checkAnswer(question,input){
  const w=this.repository.get(question.wordId);if(!w)throw Error('词条不存在');
  if(typeof input!=='string'||!input.trim())throw Error('请先填写或选择答案');
  if(question.mode==='CHOICE'){
   if(!question.options.includes(input))throw Error('选项无效');
   return {correct:input===w.meaning,expectedAnswer:w.meaning}
  }
  const norm=s=>s.trim().toLowerCase();
  return {correct:[w.word,...(w.acceptedSpellings??[])].some(s=>norm(s)===norm(input)),expectedAnswer:w.word}
 }
}
