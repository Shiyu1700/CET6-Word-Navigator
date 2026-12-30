"""将相同源码和词库打包为可双击打开的单文件演示版。"""
from pathlib import Path
import re
root=Path(__file__).resolve().parent
html=(root/'index.html').read_text()
css=(root/'styles.css').read_text()
files=['config','vocabularyRepository','localStore','taskPlanner','questionService','checkIn','learningEngine','stats','speechAdapter','views','app']
js=['const EMBEDDED_WORDS = '+(root/'data/vocabulary.json').read_text()+';']
for name in files:
    code=(root/'src'/f'{name}.js').read_text()
    code=re.sub(r'^import .*?;\s*$', '', code, flags=re.M)
    code=re.sub(r'\bexport\s+(?=(?:class|function|const)\b)', '', code)
    if name=='vocabularyRepository':
        code=code.replace("const res=await fetch('./data/vocabulary.json');if(!res.ok)throw Error('无法读取词库');return new VocabularyRepository(await res.json())","return new VocabularyRepository(EMBEDDED_WORDS)")
    if name=='views':
        code += '\nconst V={homeView,questionView,studyLanding,finishedView,wrongView,statsView,detailView};'
    if name=='app':
        code=code.replace('this.store=new LocalStore(localStorage);','let storage;try{storage=window.localStorage}catch(e){storage={getItem(){throw e},setItem(){throw e}}}this.store=new LocalStore(storage);')
    js.append(code)
html=html.replace('<link rel="stylesheet" href="styles.css">','<style>'+css+'</style>')
html=html.replace('<script type="module" src="src/app.js"></script>','<script>\n'+ '\n'.join(js).replace('</script','<\\/script')+'\n</script>')
(root/'六级词航_单文件演示版.html').write_text(html)
