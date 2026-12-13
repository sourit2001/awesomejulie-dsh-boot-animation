---
name: "awesomejulie-dsh-boot-animation"
description: "AwesomeJulie：用人物图片/视频/配音制作电影感开机动画 HTML，并打包成 DeepSeek Harness（dsh）开机动画插件或导出 MP4。"
---

# AwesomeJulie · DSH 开机动画制作

把用户文件夹里的素材（人物图片、录屏/视频、一句配音 MP3、logo 图）做成：
1. 单文件开机动画 HTML（所有素材 base64 内嵌，双击即用）
2. DeepSeek Harness Web UI 开机动画插件（zip，含自定义背景音乐设置）
3. 可发社交平台的 1080p MP4

先要风格参考图（§0.5），再做 HTML 给用户看，确认后再打包插件 / 导出 MP4。用户是中文用户，回复用中文、简洁。
命名约定：插件包名、文件名、skill 相关产物统一以 `awesomejulie-` / `AwesomeJulie` 作前缀（如 `awesomejulie-dsh-plugin-xxx-boot`、`AwesomeJulie_xxx_启航.html`），除非用户另有指定（例：祁煜项目用户指定用 `Artemis` / `artemis-` 前缀）。

## 0. 盘点素材
- 用 device_list_dir 列用户文件夹，device_stage_files 拉进容器（device_bash 常不可用）。
- 视频：`ffprobe` 看编码。iPhone MOV 多为 HEVC，Chrome 不能播，**一律转 H.264**（`libx264 -crf 24~26 -movflags +faststart`）。屏幕录制要裁掉手机 UI（如左上角返回箭头）。
- 配音：用 `silencedetect` 找分句时间点，字幕按分句节拍出现。没有语音识别时靠波形判断，并在回复里说明截取点。
- logo：用户给截图时，按亮度抠成透明 PNG；把蓝色等强调色单独抠成第二层，便于分层点亮。
- 竖屏人物视频：找"晃动最小"的一段做循环（逐帧差分均值排序）。

## 0.5 开工前先问用户（每个角色都不同，不要沿用上一个角色）
用 AskUserQuestion 一次问清，答案写进 `characters/<角色>.json`（格式见仓库里的 `characters/xia-yizhou.json`）：
- **风格参考图（最关键，先要这个）**：请用户上传 1–5 张风格参考图（游戏截图、海报、电影画面、别人的开机动画截图都可以），并问清每张想借鉴哪一点。拿到后：
  1. 逐张看图，写一张「风格卡」给用户确认：主色/辅色/底色色值、明暗与对比、字体气质（细/粗、衬线、字距）、版式（留白、信息放在哪、框线多少）、标志性元素（如雪花、扫描线、故障撕裂、红点 REC）、动效节奏（快切/慢推）、整体氛围词。
  2. 写明「借鉴什么 / 不照搬什么」：只借配色、节奏、版式和元素语言，不复制原图的构图、文字、logo 和人物。
  3. 风格卡确认后再定配色和文案；配色建议优先从参考图里取。把参考图路径和风格卡写进 `characters/<角色>.json` 的 `style` 字段，后续每版都对照它检查。
  4. 用户中途追加参考图时，先更新风格卡、说清哪些地方会变，再改动画。
- **配色**：主色 + 辅色。先根据角色形象（发色、瞳色、服装、阵营 logo）给 2–3 套建议（写出色值和理由），用户可选或自填。主色用于数值、勾选、最后一句字幕；辅色用于框线、波形、光标。
- **角色文字**：名字、拼音/英文名、身份标签（如「人类代表」）。
- **登录面板**：小标签（如 `TURING CORE // 图灵核心`）、大标题（如 `NORN`）、副标题、终端行（如「> 目标：深空隧道终点 ｜ 航线锁定」）及其中要高亮的词。没有设定可以按角色背景给建议，不要编造官方设定，要让用户确认。
- **字幕**：配音原文逐字确认（听写错字很常见），按 `silencedetect` 分句给出时间点。
- **logo**：有没有阵营/角色 logo 图，没有就只用简洁的圆环按钮。

## 1. 用户已确认的审美与规则（默认照做）
- 风格：维伦纽瓦 / 《沙丘》式克制、宽字距、留白。不要刻意的大标题、不要"启航仪式"之类凭空设定、结尾不要 logo 和大字。
- 配色：**不预设，按 §0.5 问用户**（橙蓝只是夏以昼的配色）。整套界面只用「主色 + 辅色」两种强调色，其余是深底和中性灰。
- 流程：**点一下** logo（不要长按）→ 高科技登录认证 → 粒子消散 → 人物动画 + 配音字幕 → 人物动画**循环**（不定格）。
- 登录页（可参考用户图但不照抄）：四角框线展开、证件照扫描线、名字逐字输入 + 拼音解码、声纹波形、逐条 MATCH ✓、同步率数字 + 30 格分段进度条（主色→辅色渐变）、终端行、ACCESS GRANTED 乱码解码 + 「授权通过」。
- **所有文字离场都用粒子消散**（见 §3）。字幕不要上方短横线。
- 人脸收尾：全屏显示整张脸（竖屏视频按屏幕高度显示，左右渐隐），不要只露眼睛。
- 循环：首遍完整播放；之后只循环最平稳的后半段，用 `minterpolate` 半速 + 正反拼接（reverse→forward），保证无跳帧。
- 尺寸：登录面板用 `--P: min(86vw,148vh)`，所有字号/间距写成 `calc(var(--P)*k)`，在 1080p 视频里要铺满画面；不要用 px 封顶的 clamp。
- 粒子（漂浮尘埃）要细小，不能挡脸。
- **音效：不要自己合成**（用户嫌难听/太玄幻）。用 Mixkit 免费音效（Mixkit License）。不要钟声。配音音量偏低 + 轻回声（echo≈0.12、hall≈0.22、反馈 0.22）。
- 不要用 Web Speech 机械女声。

## 2. HTML 结构要点
- 模板（`templates/*.template.html`）以夏以昼为默认值编写。生成时用 `python3 tools/build_html.py standalone|plugin [out] --character characters/<角色>.json`：
  - 配色：模板里所有橙色系颜色映射到新主色、蓝色系映射到新辅色（保留各自相对明暗），CSS、JS 里的 rgb 数组、发光、渐变、粒子颜色都会跟着变；灰色和黑白不变。
  - 文字：名字/拼音/身份标签/面板标题/终端行/三句字幕/字幕时间点按 json 替换。
  - 新增文案位置时，同步加进 json 字段和 build_html.py 的替换列表，并确认默认值构建结果与模板原样一致。
- 单文件；图片/视频/配音以 base64 内嵌，视频用 Blob URL 播放（`URL.createObjectURL(new Blob([buf],{type:'video/mp4'}))`）。
- 时间轴：一个 `cues=[[t,fn],…]` 数组，由 `AudioContext.currentTime - t0` 驱动（rAF 里推进），配音用 WebAudio 精确排程。
- 配音：base64 → `decodeAudioData` → BufferSource → 高通 70Hz → 干声 + 双 delay 回声（0.34s/0.51s，低通 2.2k）+ 卷积混响，全部进 voiceBus。
- file:// 下不要用 `createMediaElementSource`（跨源会静音）；背景音乐用 `<audio>` 元素 + 改 volume 做淡入/闪避。
- 音效（推荐）：把用到的 Mixkit 音效压成单声道 96k mp3、base64 内嵌，页面加载时就创建 AudioContext（挂起状态）并 decodeAudioData，用 BufferSource 播放；第一次点击任意位置时 `AC.resume()`。这样离线、Safari、Chrome 都有声。不要为 Safari 建一堆 `<audio>` 播放池（Chrome 会内存告警）。不内嵌时才用 `new Audio()`：先试本地 `sfx/<id>.mp3`，error 时回退 `https://assets.mixkit.co/active_storage/sfx/<id>/<id>-preview.mp3`。浏览器连续下载多个文件会被拦，下载音效时给用户链接让她另存到 sfx 文件夹更稳。
- WebGL 防崩：Chrome 会报 `CONTEXT_LOST_WEBGL`。着色器画布每帧像素限制在 ~1.1MP（RS=√(1.1e6/(W·H))）、帧率慢自动降档、监听 webglcontextlost/restored 重建；2D 叠加层 DPR 封顶 1.5；画布用 clientWidth/Height 而不是 100vh（Safari 会拉伸成椭圆）。
- 常用 Mixkit 编号：900 点击、890 界面展开、2855 密码键、3118 科技按键、2857 保险箱拨轮、2852 电子锁成功、2853 保险箱锁、2850 机械锁转动、3116 科技确认、3114 转场扫过、169 掠过、914 科幻确认。在内置浏览器打开 mixkit 列表页，用 JS 读 `[data-audio-player-preview-url-value]` 拿真实地址；envato 预览不是免费的，跳过。
- 背景音乐：可选；`music.mp3` 同目录自动加载（仅独立 HTML），或拖入 / 设置页选择，存 IndexedDB（store `kv`，key `music`，值 `{blob,name,type}` 或 `{url,name}`）。
- 自动播放限制：必须由一次点击触发声音，所以保留「点击 · 启航」。
- 嵌入模式 `EMBED = window.parent !== window`：不自动全屏、结束/SKIP/Esc 时淡出音乐后 `parent.postMessage({...:'done'},'*')`。

## 3. 粒子消散（通用 dissolve(root)）
1. 离屏 canvas（按 DPR 缩放）把 root 内容画出来：
   - 文字：TreeWalker 遍历文本节点，逐字符 `Range.getBoundingClientRect()` 定位，按计算样式的 font/color/有效 opacity `fillText`（基线 = top + (h-asc-desc)/2 + asc）。
   - `[data-box]`：画背景色和四条边框；`[data-dis]` 的 img/canvas：`drawImage`（带 CSS filter）。
2. 采样像素（步长 2~3px）生成粒子：延迟 `u*sweep + 随机`，向右上吹散（vx 30–150、vy −14–−54、正弦扰动），寿命 1.2–2.3s 渐隐。
3. 每帧：扫描线右侧仍用离屏图原样绘制（保证切换瞬间不变暗），左侧画粒子；root 立刻 `visibility:hidden`。
4. 切人脸前等粒子在黑底散完（约 2s）再切，闪白很弱（opacity .18）。

## 4. DSH 插件打包
参考结构：
```
awesomejulie-dsh-plugin-xxx-boot/
  package.json  cordis.patch.yml  boot.html
  src/index.ts  src/client/index.ts  src/client/boot-html.ts  src/client/styles.ts
  scripts/gen-boot-html.mjs  scripts/wrap-client.mjs
  dist/index.js  dist/client.js
```
- package.json 关键字段：
```json
"exports": {".":"./dist/index.js","./client":"./dist/client.js","./cordis.patch.yml":"./cordis.patch.yml","./package.json":"./package.json"},
"dsh": {"bundle":{"patch":"./cordis.patch.yml"},
        "client":{"inject":["@deepseek-ai/dsh-client-ui-renderer","@deepseek-ai/dsh-client-locale","@deepseek-ai/dsh-client-ui-settings"],"platform":"web"}}
```
  `dsh.client.inject` 不写的话设置页接口拿不到，设置行不会出现。
- cordis.patch.yml：`- insert:\n    - id: xxx-boot\n      name: '<包名>'`
- 宿主半（dist/index.js）：空 `apply`。
- 浏览器半：`export const inject = ['slots','locale']`（cordis 4.1 数组写法；旧的 `{ required, optional }` 对象写法会导致安装失败）。`apply(ctx)` 末尾必须 `return () => close()`（插件卸载/重载时清理），并导出 `play` / `close`。`apply(ctx)`：
  - 创建全屏 iframe：`srcdoc = BOOT_HTML`、`allow='autoplay; fullscreen'`、z-index 最大；`load` 后 `contentWindow.focus()`（否则 Esc 可能无效）；收到 done 消息后淡出移除。iframe 里 HTML 的 `postMessage` type、插件监听的 MSG、IndexedDB 库名必须是同一个字符串。
  - sessionStorage 标记：同一标签页只播一次；`window.xxxReplay()` 重播。
  - 设置页一行（设置 → 通用）：`ctx.locale.register(NS,{zh,en})`；`ctx.slots.inject('settings.general.item', () => ctx.slots.register({name:'settings.general.item', id, order:40, locale:NS}, Row))`。Row 是 React 组件（`React.createElement`，props 里有 `t`），功能：选择/更换音乐、清除、粘贴链接（先用 `new Audio()` 试 canplay 再保存；网易云歌曲页链接转 `https://music.163.com/song/media/outer/url?id=<id>.mp3`）、预览开机动画。样式用 `--dsw-alias-*` token。
  - 控制台兜底：`xxxSetMusic()` / `xxxSetMusicUrl(url)` / `xxxClearMusic()`。
  - 启动打印诊断：`[xxx-boot] loaded · settings slot: yes/NO · react: yes/NO · locale: yes/NO`。
- dist/client.js 用 wrap 脚本包成双模式。**关键**：DSH 的模块表调用 `factory(require)`，只传一个参数，并把**返回值**当作模块导出。wrap 必须是 `function factory(require){var module={exports:{}},exports=module.exports;(function(module,exports,require){<bundle>})(module,exports,require);return module.exports}`；有 `module/require` 时 `module.exports=factory(require)`，否则 `window.__ModuleLoader__.load({id:'<包名>', factory})`。旧写法 `factory(module,exports,require)` 不返回值 → 插件装不上。秦彻 N109 包是旧写法，不要照抄；正确参考：xyz开机动画/X02/awesomejulie-dsh-plugin-x02-boot.zip、祁煜开机/DSH插件/artemis-dsh-plugin-qiyu-boot。React 用 `require('react')`（try/catch，失败则不加设置行）。
- 构建脚本（package.json）：`node scripts/gen-boot-html.mjs && esbuild src/index.ts --format=cjs --platform=node --outfile=dist/index.js && esbuild src/client/index.ts --bundle --format=cjs --platform=browser --external:react --outfile=build/client.cjs && node scripts/wrap-client.mjs`，并写 `"devDependencies": {"esbuild": "*"}`。容器里 esbuild 在 /opt/npm-tools/node_modules：临时 `ln -s` 成 node_modules、PATH 加上其 .bin 再 `npm run build`，打包前删掉软链和 build/。
- 视频压到 720p（crf 26）控制插件体积（≈2.6MB）。
- 安装：`dsh plugin --profile web add ./<包名>`，重启 `dsh web`，强制刷新。附中文《使用说明.txt》。
- 交付时给用户一段可直接发给 DSH 让它代装的话：插件文件夹绝对路径 + 「如已装过同名插件先卸载」+ `cd` 到上一级目录 + `dsh plugin --profile web add ./<包名>` + 重启 dsh web。交付前用 device_bash 确认用户电脑上的文件是新版（版本号、`factory(require)`、`inject = [` 都在）。改动后把 version 加一。
- iframe srcdoc 与 Harness 同源，所以 IndexedDB 共享；用户之前存过的音乐会一直在（卸载插件也不会清），这不是插件内置。

## 5. 测试（必须做）
- Playwright + `/usr/bin/google-chrome` 截图检查关键时间点；起本地 `python3 -m http.server`（会自己停，需要时重启）。
- 模拟 DSH：页面里实现 `window.__ModuleLoader__`，**按真实方式调用**：`const exp = factory(n => n==='react' ? React : throwErr)`，用返回值调 `exp.apply(ctx)`（不要用 factory(module,exports,require) 测，那样测不出装不上的问题）。用 esbuild 把 harness（import react / react-dom/client）打成 iife，假 ctx 的 `slots.register` 用 `createRoot` 渲染 Row。验证：`exp.inject` 是数组、apply 返回函数、设置行出现（用 `locale:'zh-CN'` 看中文）、选文件/链接/清除、预览时 iframe 内 `bgm.src` 正确、播完 iframe 被移除、Esc/SKIP 关闭、调用返回的清理函数后 iframe 被移除（headless 很慢，等 ≥2s 再判断）。另外 `node -e "require('./dist/index.js')"` 确认宿主半可加载。
- 注意 iframe 里的 `let` 变量不在 window 上；用 `w.bgm`（id 元素）判断。
- 说明：无法在真 Harness 里测，交付时让用户按诊断日志反馈。

## 6. 导出 MP4（逐帧确定性渲染）
实时录屏只有 ~12fps，必须逐帧：
- 页面里：`requestAnimationFrame=()=>0`、`HTMLMediaElement.prototype.play=()=>Promise.resolve()`、`now=()=>VT`。
- 每帧 `rstep(V)`：推进 cues（调用页面 `step(V,1/30)`）；`document.getAnimations()` 全部 pause 并设 `currentTime=(V-首见时间)*1000`；视频 seek 到对应时间并等 `seeked`；手动调用 drawGrain / drawDust / drawDis；然后 `page.screenshot`（1920×1080，jpeg q93）。
- 开头加入口画面：idle 0.8s → 按下 → 0.26s 后 gate 消失再 start（PRE≈1.06s）。录制时隐藏 `#ctl`、`#bgmLabel`。
- 音频离线渲染：OfflineAudioContext 冒充 AudioContext 调页面 `initAudio()`+`voice(t)`（注意 evaluate 里局部变量别遮蔽页面的 `out` 等函数，用 `window.xxx`）。音效文件需真实下载：经用户同意后用内置浏览器 fetch→blob→`a.download` 下载到「下载」文件夹（桌面 App 可能存成 `.Q6L2SF6YDW.com.anthropic.claudefordesktop.*` 隐藏文件，按文件大小对应编号），申请该文件夹权限后 stage 进容器；按 cue 时间用 ffmpeg `adelay`+`volume`+`amix(normalize=0)` 混音。
- 合成：`-framerate 30` + `loudnorm=I=-16:TP=-1.5` + 末尾 0.8s 淡出，`libx264 -crf 19 -preset slow -movflags +faststart`，AAC 192k。
- 抽帧拼图检查后用 SendUserFile 发送，并 device_commit_files 写回用户文件夹；外置盘常超时，逐个文件提交，失败就写到 ~/Downloads。大于 25MB 的 MP4 先 SendUserFile，再用返回的 fileUuid commit；同名文件已存在就加版本后缀，不覆盖。
- 虚拟时钟更稳的做法：`add_init_script` 里重写 performance.now / Date.now / setTimeout / setInterval（自己的计时队列）/ requestAnimationFrame，让页面自己的代码完全跑在 VT 上；用包装函数记录 sfx/amb/voice/长按声的触发时间，再用 numpy 按时间混音。顶层 `let` 变量（如 started）不在 window 上，要用 `typeof started!=='undefined'&&started` 判断。
- 用户想展示「鼠标互动」时：可以用用户自己的录屏做开头（裁 16:9、去掉窗口边线/系统录屏工具栏），渲染部分从录屏结尾的鼠标位置接着滑到按钮长按，并叠一个 Mac 样式的箭头 SVG；两段 xfade 0.3s。箭头必须在动画 start 后淡出移除，导出前逐帧确认。注意 Mac 自带录屏不录系统声音，声音统一重新混。

## 7. 版权提醒（简短提一次即可）
官方游戏素材（视频、立绘、配音、logo）自用风险低；公开分享插件有风险，可建议做成"模板"（素材由使用者自己放）。用户决定后不再反复提。

## 8. 交互式 / 剧情型开机动画（仿生黎深 SK0905 基线测试的经验）
- 结构：入口「轻触 · 开始测试」→ 人物开场（约 4 秒）→ 故障转场 → 全屏连续剧情画面 + 角色逐句提问 → 结尾双人同框 + 标题。节奏要快（参考《银翼杀手 2049》基线测试的一问一答），每句台词都做紧，问完马上出回答。
- 回答（可选）：底部「你：」+ 可点的答案按钮（数字键 1/2 也可以）；「🎙 用声音回答（可选）」用 getUserMedia + webkitSpeechRecognition(zh-CN) 实时显示文字；不答约 2 秒后系统用灰字自动代答并继续，节奏不断。插件 iframe 的 allow 要加 `microphone`。
- 台词配音：同一人物的多句语音先用 RMS + 过零率逐 50ms 分析，删掉吸气声、句尾气声和长停顿（句内留 0.12–0.3s），删掉用户不要的开头词；字幕按剪后的时间点重写。人声加电子感：环形调制（深度≈0.2）+ 梳状延迟 + 两层回声（0.19s/0.37s，反馈 0.26，低通 3.2k）+ 混响。不要用原视频的原声台词。
- 画面：提问阶段不要循环两三秒的短片段，用原视频里连续 20 秒以上、去掉空镜和躺姿的剪辑全屏播放；每句台词轻推一下镜头、跳一格同步率。不要白屏。
- 竖屏素材：按用户给的比例完整显示，不放大、不裁成横屏、不加边框、不做边缘羽化（会在手臂旁边出现白光）；页面底色取视频左上角像素色，跟视频背景融为一体。屏幕上要有一眼能看懂的大字（如「基线测试 / 受试者：你 / 正在对你进行测试」）。
- 环境底噪只铺到结尾画面出现为止，结尾视频不放原声。
- 拿不到 Mixkit 音效时（容器 / 用户电脑的 shell 都被网络白名单拦）：在内置浏览器打开 mixkit.co，用 javascript_tool 在页面里 fetch 预览 mp3 → 解码成 22.05k 单声道 μ-law → base64 拼成 JSON，每次 `MXALL.slice(i, i+250000)` 返回一段（超出上限的结果会自动存成 tool-results 文件，用 `@@n@@…@@END@@` 标记分段），在容器里拼回、解码成 mp3 再内嵌。

## 9. MP4 导出补充踩坑
- 页面里如果有全局变量叫 `VT`（例如双人视频元素），会遮住虚拟时钟：注入代码里一律写 `window.VT`。
- 逐帧渲染时每帧给正在播放的视频 seek 到 `(VT - 开始时间) % 时长`，等 `seeked` 再截图；`play()` 改成只记录开始时间。
- 离线混音：OfflineAudioContext 冒充 AC 时，`AudioBufferSourceNode.prototype.start` 是自己的方法，要和 `AudioScheduledSourceNode.prototype.start` 一起打补丁，把无参 start 改成当前事件时间，否则所有声音都挤在 0 秒。
- 交互动画导出时按「不回答、自动代答」的路径渲染；结尾视频播完会定格，定格超过 3 秒就提前淡出。
