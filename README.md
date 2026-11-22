# AwesomeJulie · DSH Boot Animation

用人物图片 / 视频 / 一句配音，做一个电影感的**开机动画**：
点击 logo → 高科技登录认证（扫描、声纹、同步率 93%、ACCESS GRANTED）→ 粒子消散 → 全屏人物动画 + 配音字幕 → 平缓循环。

产出三种形式：
- **单文件 HTML**：所有素材内嵌，双击即可播放
- **DeepSeek Harness（dsh）Web UI 开机动画插件**：在「设置 → 通用」里自定义背景音乐（本地文件或音乐链接）
- **1080p MP4**：逐帧渲染，30fps，适合发社交平台

## 仓库结构
```
SKILL.md                         Claude skill（工作流程、审美规则、踩坑记录）
characters/
  xia-yizhou.json                角色配置示例：配色（主色/辅色）、名字、面板文案、字幕与时间点
templates/
  boot-standalone.template.html  独立网页模板（含 music.mp3 / 拖入音乐）
  boot-plugin.template.html      插件内嵌模板（嵌入模式、IndexedDB 音乐）
plugin/                          DSH 插件源码（Cordis bundle：host 空实现 + web client）
tools/
  prep_media.sh                  视频转 H.264、裁手机 UI、生成平缓循环、720p 版本、配音归一化
  extract_logo.py                从截图抠 logo（主体层 + 强调色层）
  build_html.py                  素材 + 角色配置 → build/*.html（自动换配色和文案）
  render_frames.py               逐帧确定性渲染（Playwright）→ render/vf/*.jpg
  render_voice.py                离线渲染配音（含回声）→ render/voice.wav
  mix_audio.py                   按登录节拍混入 Mixkit 音效 → render/mix.wav
  make_mp4.sh                    帧 + 音频 → MP4（loudnorm -16 LUFS）
assets/                          你的素材（不提交）
```

## 快速开始
```bash
# 1. 准备素材（见 assets/README.md）
FACE_SRC=assets/raw_face.mp4 VOICE_SRC=assets/raw_voice.mp3 tools/prep_media.sh
python3 tools/extract_logo.py screenshot.jpg 200 90 620 480

# 2. 角色配置：复制 characters/xia-yizhou.json，改配色、名字、文案、字幕
cp characters/xia-yizhou.json characters/my-role.json

# 3. 单文件 HTML
python3 tools/build_html.py standalone --character characters/my-role.json   # → build/boot-standalone.html

# 4. DSH 插件
python3 tools/build_html.py plugin plugin/boot.html --character characters/my-role.json
cd plugin && npm install && npm run build && cd ..
dsh plugin --profile web add ./plugin             # 重启 dsh web，强制刷新

# 5. MP4
pip install playwright && playwright install chromium
python3 tools/render_frames.py build/boot-standalone.html
python3 tools/render_voice.py  build/boot-standalone.html
python3 tools/mix_audio.py render/voice.wav assets/sfx render/mix.wav
tools/make_mp4.sh render/vf render/mix.wav AwesomeJulie_boot.mp4
```

## 配色
配色属于角色，每个角色单独设置：`characters/<角色>.json` 里的 `palette.primary`（主色）和 `palette.secondary`（辅色）。
模板默认是夏以昼的橙 `#ee8a3c` / 蓝 `#79acd6`；换成别的颜色时，所有橙色系会映射到主色、蓝色系映射到辅色，保留原来的明暗层次。

## 插件里的背景音乐
「设置 → 通用 → 开机动画 · 背景音乐」：选择 / 更换本地音乐、粘贴音乐链接（MP3 直链，或网易云歌曲页链接自动转换）、清除、预览开机动画。
音乐保存在各自浏览器的 IndexedDB 里，不随插件分发。没有设置项时可在控制台用 `farspaceBootSetMusic()` / `farspaceBootSetMusicUrl(url)` / `farspaceBootClearMusic()`。

## 说明
- 登录音效来自 [Mixkit](https://mixkit.co) 免费音效（Mixkit License），网页内在线加载；仓库不包含音效文件。
- 仓库不包含任何游戏官方素材（视频、立绘、配音、logo）；请使用你有权使用的素材。
