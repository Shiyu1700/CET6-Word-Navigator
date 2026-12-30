# 六级词航 Word Voyage

面向大学英语六级备考的离线词汇学习课程项目。HTML、CSS 和原生 JavaScript ES Modules；无需注册、后端或数据库。

## 启动
- 推荐：在 Windows 中双击 `start_windows.bat`（需已安装 Python 3），自动打开浏览器。保持命令行窗口开启。
- 通用：在本目录运行 `python start.py`；或者 `python -m http.server 8000 --bind 127.0.0.1` 后用 Chrome/Edge 打开 `http://127.0.0.1:8000/`。
- 无 Python 的现场备用方案：双击 `六级词航_单文件演示版.html`。文件协议下浏览器存储支持因浏览器而异；真实学习推荐 HTTP 版本，演示模式无需保存。
- 不要直接双击 index.html，它需要 ES Modules 的 HTTP 加载环境。
- 项目无运行时第三方依赖，不需要 npm install。端口变化会改变浏览器站点存储隔离范围，请固定使用相同地址和端口。

## 功能
- 1500 个去重的参考词条（日常及学术词汇，非官方高频统计词表）。
- 每日最多 20 个新词；到期复习不限数量；按本地自然日计算。
- 选择连续正确三次安排 1、2、4 天复习；之后拼写；正确归档，错误清零并重新入队。
- 当天有效答了 20 个不同词自动打卡，重复词不增加去重计数；错词本和统计由学习记录计算。
- 每次有效答题后写入一个 localStorage 快照；解析损坏或写入失败有提示。
- 可选浏览器合成发音；没有音标/例句的数据明确显示暂无数据。前20词含例句与音标。

## 现场演示
点击左下角“进入课堂演示模式”即可独立使用虚拟日期、清空演示数据或加载拼写示例；不写入真实进度。演示示例由业务状态机生成，并非真实用户记录。退出模式恢复正常学习数据。

## 代码结构
```
index.html                     结构
styles.css                     布局和视觉
src/app.js                     AppController，协调交互与提交
src/views.js                   UI 视图与 HTML 输出
src/config.js                  常量、日期函数
src/vocabularyRepository.js    词库读取与索引
src/taskPlanner.js             新词和全部到期任务
src/questionService.js         生成题目、客观判题
src/learningEngine.js          状态转换与答题历史
src/checkIn.js                 日去重、连签
src/stats.js                   统计及错词派生
src/localStore.js              快照校验和存储
src/speechAdapter.js           可选语音
data/vocabulary.json           独立词库
tests/                         自动化测试和原始日志
```

## 验证
Node.js 24 环境：执行 `node --test tests/*.test.js`，无需新装依赖。执行 `node tests/benchmark.mjs` 重测本地业务逻辑耗时。
浏览器端到端脚本：需要可运行 Chromium 和 Python Playwright，运行 `python tests/browser_test.py`。本次交付环境没有可执行的 Chromium 二进制，浏览器脚本未完成；控制器集成及视图输出采用 Node 模拟测试，不能替代真实浏览器验收。
`python build_standalone.py` 可由模块和 JSON 重新生成单文件。

## 已知边界
词库未经过整库语言专家复核；非官方词频。部分词条缺少音标、例句。错词本中未到期的词保留计划，到期后可再练；避免同日提前晋级。本地记录不跨浏览器、路径或端口同步；清理浏览器数据可能清除进度。单标签页使用；多标签并发写入不在本期保证范围。真实 Windows/Edge/Chrome、发音音色和易用性试用需现场验收。
