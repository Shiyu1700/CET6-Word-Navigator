import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {VocabularyRepository} from '../src/vocabularyRepository.js';
import {AppController} from '../src/app.js';
import {CONFIG} from '../src/config.js';
import {emptySnapshot} from '../src/localStore.js';
import * as views from '../src/views.js';
const repo=new VocabularyRepository(JSON.parse(readFileSync(new URL('../data/vocabulary.json',import.meta.url))));
function harness(){
 const data=new Map(),nodes=new Map();
 globalThis.localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
 globalThis.document={getElementById:id=>{if(!nodes.has(id))nodes.set(id,{hidden:false,textContent:'',innerHTML:'',className:'',focus(){},showModal(){},close(){}});return nodes.get(id)},querySelectorAll:()=>[]};
 const app=new AppController(repo);app.init();return {app,data,nodes};
}
test('TC33 集成控制器：新词页面显示20和词库1500',()=>{const {app,nodes}=harness();assert.match(nodes.get('content').innerHTML,/1500 词/);assert.match(nodes.get('content').innerHTML,/20 个待学习/);app.start(app.plan().newIds,'新词学习');assert.match(nodes.get('content').innerHTML,/abandon/);assert.match(nodes.get('content').innerHTML,/提交答案.*<\/button>/)});
test('TC34 集成控制器：错误追加当前队尾并保存，退出后恢复到期',()=>{const {app,data}=harness();app.start(app.plan().newIds,'新词学习');const first=app.session.question.wordId;app.session.selection=app.session.question.options.find(x=>x!==repo.get(first).meaning);app.submit();assert.equal(app.session.queue.at(-1),first);assert.equal(app.session.feedback.correct,false);assert.equal(JSON.parse(data.get(CONFIG.storageKey)).wordProgress[first].wrongCount,1);app.navigate('home');assert.ok(app.plan().due.includes(first))});
test('TC35 集成控制器：同一反馈页不能重复提交',()=>{const {app}=harness();app.start(app.plan().newIds,'新词学习');app.session.selection=repo.get(app.session.question.wordId).meaning;app.submit();app.submit();assert.equal(app.snapshot.answerHistory.length,1);assert.equal(app.session.completed,1)});
test('TC36 集成控制器：保存失败保留原始快照和用户输入',()=>{const {app,nodes}=harness();app.start(app.plan().newIds,'新词学习');app.session.selection=repo.get(app.session.question.wordId).meaning;app.store.storage.setItem=()=>{throw Error('模拟写失败')};app.submit();assert.equal(app.snapshot.answerHistory.length,0);assert.equal(app.session.feedback,null);assert.match(nodes.get('notice').textContent,/本次进度未保存/)});
test('TC37 集成控制器：演示推进到拼写并归档，正常存储保持不变',()=>{const {app,data}=harness();const before=data.get(CONFIG.storageKey);app.toggleDemo();app.seedDemo();app.start(app.plan().due,'到期复习');assert.equal(app.session.question.mode,'SPELL');app.session.selection=' ABANDON ';app.submit();assert.equal(app.session.feedback.progress.phase,'MASTERED');app.toggleDemo();assert.equal(data.get(CONFIG.storageKey),before)});
test('TC38 集成控制器：无效JSON禁止正常学习、演示模式仍可用',()=>{const {app,data,nodes}=harness();data.set(CONFIG.storageKey,'{bad');app.load();app.refresh();assert.match(nodes.get('content').innerHTML,/本地记录读取失败/);assert.equal(data.get(CONFIG.storageKey),'{bad');app.toggleDemo();assert.match(nodes.get('content').innerHTML,/20 个待学习/)});
test('TC39 UI输出：词条内容HTML转义，避免脚本插入',()=>{const html=views.detailView({word:'<script>alert(1)</script>',meaning:'<&>',wordId:'"bad"'});assert.ok(!html.includes('<script>'));assert.match(html,/&lt;script&gt;/);assert.match(html,/暂无数据/)});
test('TC40 UI输出：无错词提示、已掌握筛选',()=>{assert.match(views.wrongView([],repo,'2026-12-30','all'),/暂无错词/);const items=[{wordId:'w0001',progress:{phase:'MASTERED',wrongCount:1}}];assert.match(views.wrongView(items,repo,'2026-12-30','all'),/已掌握/);assert.match(views.wrongView(items,repo,'2026-12-30','active'),/暂无错词/)});
test('TC41 UI输出：正确反馈与下一题、详情入口',()=>{const html=views.questionView({mode:'CHOICE',prompt:'abandon',options:['放弃','甲','乙','丙']},repo.words[0],'放弃',{correct:true,expectedAnswer:'放弃',progress:{phase:'CHOICE',dueDate:'2026-12-31'}},19,1,'新词学习');assert.match(html,/回答正确/);assert.match(html,/下一题/);assert.match(html,/查看词条/);assert.match(html,/2026-12-31/)});
test('TC42 UI输出：拼写空输入时提交按钮禁止',()=>{const html=views.questionView({mode:'SPELL',prompt:'放弃',options:[]},repo.words[0],'',null,0,0,'到期复习');assert.match(html,/拼写巩固/);assert.match(html,/id="spell-input"/);assert.match(html,/data-action="submit" disabled/);});
