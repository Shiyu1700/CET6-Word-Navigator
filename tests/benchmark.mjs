import {performance} from 'node:perf_hooks';
import {readFileSync,writeFileSync} from 'node:fs';
import {VocabularyRepository} from '../src/vocabularyRepository.js';
import {TaskPlanner} from '../src/taskPlanner.js';
import {QuestionService} from '../src/questionService.js';
import {LearningEngine} from '../src/learningEngine.js';
import {emptySnapshot,LocalStore} from '../src/localStore.js';
import {StatsService} from '../src/stats.js';
import {platform,release,arch} from 'node:os';
const source=new URL('../data/vocabulary.json',import.meta.url),read=[],plan=[],answer=[],save=[];
for(let i=0;i<50;i++){
 let start=performance.now();const repo=new VocabularyRepository(JSON.parse(readFileSync(source)));read.push(performance.now()-start);
 const s=emptySnapshot(),planner=new TaskPlanner(repo),q=new QuestionService(repo),engine=new LearningEngine();
 start=performance.now();planner.buildPlan(s,'2026-12-30');new StatsService().summary(s,'2026-12-30',planner.buildPlan(s,'2026-12-30'));plan.push(performance.now()-start);
 start=performance.now();const question=q.createQuestion(repo.words[i].wordId);engine.applyAnswer(s,question,q.checkAnswer(question,repo.words[i].meaning),'2026-12-30');answer.push(performance.now()-start);
 start=performance.now();new LocalStore({setItem(){}}).saveSnapshot(s);save.push(performance.now()-start);
}
const stats=a=>({mean_ms:+(a.reduce((x,y)=>x+y)/a.length).toFixed(3),p90_ms:+[...a].sort((x,y)=>x-y)[Math.ceil(.9*a.length)-1].toFixed(3),max_ms:+Math.max(...a).toFixed(3)});
const result={environment:{os:platform(),release:release(),arch:arch(),node:process.version},iterations:50,wordCount:1500,metrics:{read_parse_validate:stats(read),plan_and_stats:stats(plan),question_and_answer:stats(answer),snapshot_validate_serialize:stats(save)},scope:'Node.js 本地业务逻辑；不包括浏览器 DOM、网络、真实 localStorage 或音频。'};
writeFileSync(new URL('./benchmark-results.json',import.meta.url),JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));
