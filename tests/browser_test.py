"""可重复的 Chromium 端到端测试（需要 Python Playwright 与 Chromium）。
用临时浏览器上下文测试，不读取用户真实数据。"""
from pathlib import Path
import json, time, threading, functools, shutil, platform
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
server=ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Quiet,directory=str(ROOT)))
threading.Thread(target=server.serve_forever,daemon=True).start()
URL=f"http://127.0.0.1:{server.server_port}/"
(ROOT/'test-results').mkdir(exist_ok=True)
results=[]
measures={}
def check(id,fn):
    t=time.perf_counter()
    try:
        fn()
        results.append({"case":id,"result":"PASS","ms":round((time.perf_counter()-t)*1000,1)})
        print(id,"PASS",flush=True)
    except Exception as e:
        results.append({"case":id,"result":"FAIL","error":str(e)})
        print(id,"FAIL",e,flush=True)
        raise
def expect_text(locator,text):
    assert text in locator.inner_text(), (locator.inner_text(),text)
def get_snapshot(page):
    return page.evaluate("JSON.parse(localStorage.getItem('word-voyage-v1'))")
words=json.loads((ROOT/'data/vocabulary.json').read_text())
with sync_playwright() as p:
    chromium_path=p.chromium.executable_path if Path(p.chromium.executable_path).exists() else (shutil.which('chromium') or shutil.which('google-chrome'))
    browser=p.chromium.launch(executable_path=chromium_path,headless=True,args=['--no-sandbox'])
    context=browser.new_context(viewport={"width":1440,"height":900})
    page=context.new_page()
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    def load():
        start=time.perf_counter();page.goto(URL);page.get_by_role('heading',name='开启今天的单词航程').wait_for();measures['initial_ms']=round((time.perf_counter()-start)*1000,1)
        expect_text(page.locator('#content'),'1500 词')
        assert len(get_snapshot(page)['wordProgress'])==0
    check('E2E01 首页初始化与1500条词库加载',load)
    page.screenshot(path=str(ROOT/'test-results'/'首页.png'),full_page=True)
    def new_correct():
        page.get_by_role('button',name='开始新词学习').click();page.get_by_role('button',name='提交答案').wait_for()
        assert page.get_by_role('button',name='提交答案').is_disabled()
        page.get_by_role('button',name='放弃',exact=False).click()
        start=time.perf_counter();page.get_by_role('button',name='提交答案').click();page.get_by_text('回答正确！').wait_for();measures['feedback_ms']=round((time.perf_counter()-start)*1000,1)
        assert len(get_snapshot(page)['answerHistory'])==1
    check('E2E02 新词选择正确及保存',new_correct)
    page.screenshot(path=str(ROOT/'test-results'/'答题反馈.png'),full_page=True)
    def detail():
        page.get_by_role('button',name='查看词条').click()
        expect_text(page.locator('dialog'),'They abandoned the old plan.')
        page.get_by_role('button',name='关闭',exact=True).click()
    check('E2E03 单词详情例句展示',detail)
    def wrong():
        page.get_by_role('button',name='下一题').click()
        q=page.locator('.prompt').inner_text()
        assert q==words[1]['word']
        # select an option different from target translation
        options=page.locator('.option')
        for n in range(options.count()):
            if words[1]['meaning'] not in options.nth(n).inner_text():
                options.nth(n).click();break
        page.get_by_role('button',name='提交答案').click()
        expect_text(page.locator('.feedback'),'回答错误')
        snap=get_snapshot(page);assert snap['wordProgress']['w0002']['wrongCount']==1
        expect_text(page.locator('.session-top'),'当前待练 19')
        page.get_by_role('button',name='退出学习').click()
    check('E2E04 答错重入队尾、退出保存',wrong)
    def wrongbook():
        start=time.perf_counter();page.get_by_role('button',name='错词本').click();page.get_by_text('abbreviate',exact=True).wait_for();measures['nav_ms']=round((time.perf_counter()-start)*1000,1)
        page.get_by_role('button',name='未掌握',exact=True).click()
        page.get_by_role('button',name='再练').click()
        expect_text(page.locator('.prompt'),'abbreviate')
        page.get_by_role('button',name='退出学习').click()
    check('E2E05 错词本筛选与再练',wrongbook)
    def reload():
        snap=get_snapshot(page);page.reload();page.get_by_role('heading',name='学习首页').wait_for()
        page.get_by_role('button',name='学习统计').click()
        expect_text(page.locator('#content'),'50%')
        assert get_snapshot(page)==snap
    check('E2E06 刷新恢复和统计一致',reload)
    page.screenshot(path=str(ROOT/'test-results'/'统计.png'),full_page=True)
    def demo():
        before=get_snapshot(page)
        page.get_by_role('button',name='进入课堂演示模式').click()
        page.get_by_role('button',name='载入拼写示例').click()
        page.get_by_role('button',name='开始到期复习').click()
        expect_text(page.locator('.qmode'),'拼写巩固')
        page.locator('#spell-input').fill(' ABANDON ')
        page.get_by_role('button',name='提交答案').click()
        expect_text(page.locator('.feedback'),'已掌握')
        page.screenshot(path=str(ROOT/'test-results'/'拼写巩固.png'),full_page=True)
        page.get_by_role('button',name='退出课堂演示模式').click()
        assert get_snapshot(page)==before
    check('E2E07 独立演示、拼写晋级与正常记录隔离',demo)
    def corrupted():
        other=browser.new_context()
        tab=other.new_page()
        tab.goto(URL);tab.get_by_role('heading',name='开启今天的单词航程').wait_for()
        tab.evaluate("localStorage.setItem('word-voyage-v1','{bad')")
        tab.reload();tab.get_by_role('heading',name='本地记录读取失败').wait_for()
        assert tab.evaluate("localStorage.getItem('word-voyage-v1')")=='{bad'
        other.close()
    check('E2E08 损坏数据出现明确提示且原值保留',corrupted)
    def mobile():
        phone=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
        tab=phone.new_page();tab.goto(URL);tab.get_by_role('heading',name='开启今天的单词航程').wait_for()
        assert tab.evaluate('document.documentElement.scrollWidth<=innerWidth')
        tab.get_by_role('button',name='开始新词学习').click()
        assert tab.locator('.option').count()==4
        assert tab.evaluate('document.documentElement.scrollWidth<=innerWidth')
        tab.screenshot(path=str(ROOT/'test-results'/'移动端.png'),full_page=True)
        phone.close()
    check('E2E09 390px移动视口布局与四选一',mobile)
    def write_failure():
        other=browser.new_context();tab=other.new_page()
        tab.goto(URL);tab.get_by_role('heading',name='开启今天的单词航程').wait_for()
        tab.evaluate("Storage.prototype.setItem=function(){throw Error('simulated quota failure')}")
        tab.get_by_role('button',name='开始新词学习').click();tab.locator('.option').first.click();tab.get_by_role('button',name='提交答案').click()
        expect_text(tab.locator('#notice'),'本次进度未保存')
        assert len(get_snapshot(tab)['answerHistory'])==0
        other.close()
    check('E2E10 模拟磁盘配额不足，明确提示且不计进度',write_failure)
    check('E2E11 主浏览器流程无未捕获脚本异常',lambda: (_ for _ in ()).throw(AssertionError(errors)) if errors else None)
    env={"browser":browser.version,"os":platform.platform(),"viewport":"1440×900 / 390×844","python":platform.python_version()}
    browser.close()
server.shutdown()
assert measures['initial_ms']<3000 and measures['feedback_ms']<1000 and measures['nav_ms']<500
report={"environment":env,"cases":results,"timing":measures}
(ROOT/'tests'/'browser-test-results.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
print(json.dumps(report,ensure_ascii=False,indent=2))
