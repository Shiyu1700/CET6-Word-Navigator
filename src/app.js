import {CONFIG,PHASE,localDate,addDays,validDate} from './config.js';
import {VocabularyRepository} from './vocabularyRepository.js';
import {LocalStore,emptySnapshot} from './localStore.js';
import {TaskPlanner} from './taskPlanner.js';
import {QuestionService} from './questionService.js';
import {LearningEngine} from './learningEngine.js';
import {StatsService} from './stats.js';
import {SpeechAdapter} from './speechAdapter.js';
import * as V from './views.js';
const $=id=>document.getElementById(id);
export class AppController {
 constructor(repo){
  this.repo=repo;this.planner=new TaskPlanner(repo);this.questions=new QuestionService(repo);this.engine=new LearningEngine();this.stats=new StatsService();this.speech=new SpeechAdapter();
  this.store=new LocalStore(localStorage);this.demo=false;this.demoDate=localDate();this.view='home';this.filter='all';this.session=null;this.blocked=false;
 }
 date(){return this.demo?this.demoDate:localDate()}
 init(){this.load();this.refresh()}
 load(){
  try{this.snapshot=this.demo?emptySnapshot():this.store.loadSnapshot();this.blocked=false;$('notice').hidden=true;$('save-status').textContent=this.demo?'独立演示记录':'本地进度已载入'}
  catch(e){this.blocked=true;$('save-status').textContent='读取失败';this.notice('学习记录无法读取，原始数据未覆盖。请先备份浏览器站点数据，或使用独立演示模式。');this.snapshot=emptySnapshot()}
 }
 notice(msg){$('notice').textContent=msg;$('notice').hidden=!msg;$('notice').className='error'}
 commit(candidate){if(this.blocked)throw Error('数据读取异常，禁止覆盖原进度');if(!this.demo)this.store.saveSnapshot(candidate);this.snapshot=candidate;$('save-status').textContent=this.demo?'独立演示记录':'进度已保存'}
 plan(){const next=structuredClone(this.snapshot);const plan=this.planner.buildPlan(next,this.date());if(!this.blocked&&JSON.stringify(next.dailyRecords)!==JSON.stringify(this.snapshot.dailyRecords)){try{this.commit(next)}catch(e){this.notice('任务分配未保存：'+e.message)}}return plan}
 refresh(){
  $('date-label').textContent=this.date()+(this.demo?' · 模拟日期':' · 今日计划');
  $('demo-toggle').textContent=this.demo?'退出课堂演示模式':'进入课堂演示模式';
  $('demo-banner').hidden=!this.demo;
  if(this.demo){$('demo-banner').className='note';$('demo-banner').innerHTML='<strong>课堂演示模式 · 不写入真实学习数据</strong><div class="date-controls"><button class="plain" data-action="demo-next-day">前进 1 天</button><button class="plain" data-action="demo-seed">载入拼写示例</button><button class="plain" data-action="demo-reset">重置演示</button></div>'}
  const names={home:'学习首页',study:'单词学习',wrong:'错词本',stats:'学习统计'};
  $('page-title').textContent=names[this.view];
  document.querySelectorAll('[data-nav]').forEach(b=>b.classList.toggle('active',b.dataset.nav===this.view));
  if(this.blocked){$('content').innerHTML='<section class="panel empty"><h2>本地记录读取失败</h2><p>为保护原始数据，正常学习已暂停。可进入独立课堂演示模式。</p><button class="primary" data-action="toggle-demo">进入演示模式</button></section>';return}
  const p=this.plan(), s=this.stats.summary(this.snapshot,this.date(),p);
  if(this.view==='home')$('content').innerHTML=V.homeView(s,p,this.snapshot,this.date(),this.repo.words.length);
  else if(this.view==='wrong')$('content').innerHTML=V.wrongView(this.stats.wrongWords(this.snapshot),this.repo,this.date(),this.filter);
  else if(this.view==='stats')$('content').innerHTML=V.statsView(s,this.snapshot,this.date(),this.repo.words.length);
  else if(this.session?.question){const x=this.session;$('content').innerHTML=V.questionView(x.question,this.repo.get(x.question.wordId),x.selection,x.feedback,x.queue.length,x.completed,x.mode);if(x.question.mode==='SPELL'&&!x.feedback)$('spell-input')?.focus()}
  else if(this.session?.finished)$('content').innerHTML=V.finishedView(this.session.completed);
  else $('content').innerHTML=V.studyLanding(p);
 }
 navigate(page){this.session=null;this.view=page;this.notice('');this.refresh()}
 start(ids,mode){if(!ids.length)return;this.view='study';this.session={queue:[...new Set(ids)],mode,question:null,selection:'',feedback:null,completed:0,finished:false};this.next()}
 next(){
  const x=this.session;if(!x)return;
  let id;
  while(x.queue.length){const candidate=x.queue.shift(),p=this.snapshot.wordProgress[candidate];if(this.repo.get(candidate)&&p?.phase!==PHASE.MASTERED&&(!p||p.dueDate<=this.date())){id=candidate;break}}
  x.feedback=null;x.selection='';
  if(!id){x.question=null;x.finished=true}else{x.question=this.questions.createQuestion(id,this.snapshot.wordProgress[id]?.phase??PHASE.UNSEEN)}
  this.refresh();
 }
 submit(){
  const x=this.session;if(!x?.question||x.feedback||x.submitting||!x.selection.trim())return;
  x.submitting=true;
  try{
   const result=this.questions.checkAnswer(x.question,x.selection),candidate=structuredClone(this.snapshot),date=this.date();
   this.planner.buildPlan(candidate,date);
   const progress=this.engine.applyAnswer(candidate,x.question,result,date);
   this.commit(candidate);
   x.feedback={...result,progress};x.completed++;
   if(!result.correct&&!x.queue.includes(x.question.wordId))x.queue.push(x.question.wordId);
   this.notice('');
  }catch(e){this.notice('本次进度未保存：'+e.message)}
  finally{x.submitting=false;this.refresh()}
 }
 showDetail(id){const w=this.repo.get(id);if(!w)return;$('detail-content').innerHTML=V.detailView(w);$('detail-dialog').showModal()}
 async speak(id,detail=false){const w=this.repo.get(id);if(!w)return;try{await this.speech.speak(w.word);if(detail&&$('speech-status'))$('speech-status').textContent='发音已播放'}catch(e){if(detail&&$('speech-status'))$('speech-status').textContent=e.message;else this.notice(e.message)}}
 toggleDemo(){this.demo=!this.demo;this.demoDate=localDate();this.session=null;this.view='home';this.load();this.refresh()}
 seedDemo(){
  if(!this.demo)return;
  // 独立合成示例：用真实业务引擎生成三次选择正确及对应复习日期。
  const s=emptySnapshot(),id=this.repo.words[0].wordId,d=addDays(this.demoDate,-7);
  for(const date of [d,addDays(d,1),addDays(d,3)]){this.planner.buildPlan(s,date);const q=this.questions.createQuestion(id,PHASE.CHOICE);const result=this.questions.checkAnswer(q,this.repo.get(id).meaning);this.engine.applyAnswer(s,q,result,date,date+'T12:00:00')}
  this.snapshot=s;this.session=null;this.view='home';this.refresh();
 }
 handle(e){
  const btn=e.target.closest('button');if(!btn||btn.disabled)return;
  if(btn.dataset.nav){this.navigate(btn.dataset.nav);return}
  if(btn.id==='demo-toggle'){this.toggleDemo();return}
  if(btn.dataset.option!==undefined&&this.session&&!this.session.feedback){this.session.selection=this.session.question.options[Number(btn.dataset.option)];this.refresh();return}
  if(btn.dataset.detail){this.showDetail(btn.dataset.detail);return}
  if(btn.dataset.detailSpeak){this.speak(btn.dataset.detailSpeak,true);return}
  if(btn.dataset.retry){this.start([btn.dataset.retry],'错词复习');return}
  try{switch(btn.dataset.action){
   case 'start-new':this.start(this.plan().newIds,'新词学习');break;
   case 'start-due':this.start(this.plan().due,'到期复习');break;
   case 'submit':this.submit();break;
   case 'next':if(this.session?.feedback)this.next();break;
   case 'exit':this.navigate('home');break;
   case 'detail':this.showDetail(this.session.question.wordId);break;
   case 'speak':this.speak(this.session.question.wordId);break;
   case 'close-detail':$('detail-dialog').close();break;
   case 'filter-all':this.filter='all';this.refresh();break;
   case 'filter-active':this.filter='active';this.refresh();break;
   case 'toggle-demo':this.toggleDemo();break;
   case 'demo-seed':this.seedDemo();break;
   case 'demo-next-day':if(this.demo){this.demoDate=addDays(this.demoDate,1);this.navigate('home')}break;
   case 'demo-reset':if(this.demo){this.demoDate=localDate();this.snapshot=emptySnapshot();this.navigate('home')}break;
  }}catch(e){this.notice(e.message)}
 }
}
if(typeof document!=='undefined') (async()=>{try{
 const app=new AppController(await VocabularyRepository.load());app.init();
 document.addEventListener('click',e=>app.handle(e));
 document.addEventListener('input',e=>{if(e.target.id==='spell-input'&&app.session){app.session.selection=e.target.value;document.querySelector('[data-action="submit"]').disabled=!e.target.value.trim()}});
 document.addEventListener('keydown',e=>{if(e.target.id==='spell-input'&&e.key==='Enter'){e.preventDefault();app.submit()}});
 document.querySelector('.brand').addEventListener('click',e=>{e.preventDefault();app.navigate('home')});
 window.addEventListener('focus',()=>{if(!app.session)app.refresh()});
}catch(e){$('content').textContent='无法加载软件：'+e.message+'。请确认从本地 HTTP 服务打开页面。';$('save-status').textContent='加载失败'}})();
