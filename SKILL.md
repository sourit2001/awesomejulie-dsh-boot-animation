---
name: "awesomejulie-dsh-boot-animation"
description: "AwesomeJulie：用人物图片/视频/配音制作电影感开机动画 HTML，并打包成 DeepSeek Harness（dsh）开机动画插件或导出 MP4。"
---

# AwesomeJulie · DSH 开机动画制作

把用户文件夹里的素材（人物图片、录屏/视频、一句配音 MP3、logo 图）做成：
1. 单文件开机动画 HTML（所有素材 base64 内嵌，双击即用）
2. DeepSeek Harness Web UI 开机动画插件（zip，含自定义背景音乐设置）
3. 可发社交平台的 1080p MP4

先做 HTML 给用户看，确认后再打包插件 / 导出 MP4。用户是中文用户，回复用中文、简洁。
命名约定：插件包名、文件名、skill 相关产物统一以 `awesomejulie-` / `AwesomeJulie` 作前缀（如 `awesomejulie-dsh-plugin-xxx-boot`、`AwesomeJulie_xxx_启航.html`），除非用户另有指定。

## 0. 盘点素材
- 用 device_list_dir 列用户文件夹，device_stage_files 拉进容器（device_bash 常不可用）。
- 视频：`ffprobe` 看编码。iPhone MOV 多为 HEVC，Chrome 不能播，**一律转 H.264**（`libx264 -crf 24~26 -movflags +faststart`）。屏幕录制要裁掉手机 UI（如左上角返回箭头）。
- 配音：用 `silencedetect` 找分句时间点，字幕按分句节拍出现。没有语音识别时靠波形判断，并在回复里说明截取点。
- logo：用户给截图时，按亮度抠成透明 PNG；把蓝色等强调色单独抠成第二层，便于分层点亮。
- 竖屏人物视频：找"晃动最小"的一段做循环（逐帧差分均值排序）。

## 0.5 开工前先问用户（每个角色都不同，不要沿用上一个角色）
用 AskUserQuestion 一次问清，答案写进 `characters/<角色>.json`（格式见仓库里的 `characters/xia-yizhou.json`）：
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
- 音效：`new Audio()`，先试本地 `sfx/<id>.mp3`，error 时回退 `https://assets.mixkit.co/active_storage/sfx/<id>/<id>-preview.mp3`；`cloneNode().play()` 播放。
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
- 浏览器半：`inject = { required: [], optional: ['slots','locale'] }`（可选，保证老版本也能播动画）。`apply(ctx)`：
  - 创建全屏 iframe：`srcdoc = BOOT_HTML`、`allow='autoplay; fullscreen'`、z-index 最大；收到 done 消息后淡出移除。
  - sessionStorage 标记：同一标签页只播一次；`window.xxxReplay()` 重播。
  - 设置页一行（设置 → 通用）：`ctx.locale.register(NS,{zh,en})`；`ctx.slots.inject('settings.general.item', () => ctx.slots.register({name:'settings.general.item', id, order:40, locale:NS}, Row))`。Row 是 React 组件（`React.createElement`，props 里有 `t`），功能：选择/更换音乐、清除、粘贴链接（先用 `new Audio()` 试 canplay 再保存；网易云歌曲页链接转 `https://music.163.com/song/media/outer/url?id=<id>.mp3`）、预览开机动画。样式用 `--dsw-alias-*` token。
  - 控制台兜底：`xxxSetMusic()` / `xxxSetMusicUrl(url)` / `xxxClearMusic()`。
  - 启动打印诊断：`[xxx-boot] loaded · settings slot: yes/NO · react: yes/NO · locale: yes/NO`。
- dist/client.js 用 wrap 脚本包成双模式：有 `module/require` 时走 CJS；否则 `window.__ModuleLoader__.load({id:'<包名>', factory})`。React 用 `require('react')`（try/catch，失败则不加设置行）。
- 容器里装不了 esbuild 时手写等价 JS，并保留 `npm run build` 脚本供用户重建。
- 视频压到 720p（crf 26）控制插件体积（≈2.6MB）。
- 安装：`dsh plugin --profile web add ./<包名>`，重启 `dsh web`，强制刷新。附中文《使用说明.txt》。
- iframe srcdoc 与 Harness 同源，所以 IndexedDB 共享；用户之前存过的音乐会一直在（卸载插件也不会清），这不是插件内置。

## 5. 测试（必须做）
- Playwright + `/usr/bin/google-chrome` 截图检查关键时间点；起本地 `python3 -m http.server`（会自己停，需要时重启）。
- 模拟 DSH：页面里实现 `window.__ModuleLoader__`，用 `/opt/npm-tools/node_modules` 里的 react / react-dom / scheduler（cjs）提供 React，假 ctx 的 `slots.register` 用 `createRoot` 渲染 Row。验证：设置行出现、选文件/链接/清除、预览时 iframe 内 `bgm.src` 正确且在播放、播完 iframe 被移除、SKIP 关闭。
- 注意 iframe 里的 `let` 变量不在 window 上；用 `w.bgm`（id 元素）判断。
- 说明：无法在真 Harness 里测，交付时让用户按诊断日志反馈。

## 6. 导出 MP4（逐帧确定性渲染）
实时录屏只有 ~12fps，必须逐帧：
- 页面里：`requestAnimationFrame=()=>0`、`HTMLMediaElement.prototype.play=()=>Promise.resolve()`、`now=()=>VT`。
- 每帧 `rstep(V)`：推进 cues（调用页面 `step(V,1/30)`）；`document.getAnimations()` 全部 pause 并设 `currentTime=(V-首见时间)*1000`；视频 seek 到对应时间并等 `seeked`；手动调用 drawGrain / drawDust / drawDis；然后 `page.screenshot`（1920×1080，jpeg q93）。
- 开头加入口画面：idle 0.8s → 按下 → 0.26s 后 gate 消失再 start（PRE≈1.06s）。录制时隐藏 `#ctl`、`#bgmLabel`。
- 音频离线渲染：OfflineAudioContext 冒充 AudioContext 调页面 `initAudio()`+`voice(t)`（注意 evaluate 里局部变量别遮蔽页面的 `out` 等函数，用 `window.xxx`）。音效文件需真实下载：经用户同意后用内置浏览器 fetch→blob→`a.download` 下载到「下载」文件夹（桌面 App 可能存成 `.Q6L2SF6YDW.com.anthropic.claudefordesktop.*` 隐藏文件，按文件大小对应编号），申请该文件夹权限后 stage 进容器；按 cue 时间用 ffmpeg `adelay`+`volume`+`amix(normalize=0)` 混音。
- 合成：`-framerate 30` + `loudnorm=I=-16:TP=-1.5` + 末尾 0.8s 淡出，`libx264 -crf 19 -preset slow -movflags +faststart`，AAC 192k。
- 抽帧拼图检查后用 SendUserFile 发送，并 device_commit_files 写回用户文件夹；外置盘常超时，逐个文件提交，失败就写到 ~/Downloads。

## 7. 版权提醒（简短提一次即可）
官方游戏素材（视频、立绘、配音、logo）自用风险低；公开分享插件有风险，可建议做成"模板"（素材由使用者自己放）。用户决定后不再反复提。