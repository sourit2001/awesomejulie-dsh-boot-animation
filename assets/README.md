# assets/

放你自己的素材（不会提交到仓库，见 `.gitignore`）。`tools/build_html.py` 需要：

| 文件 | 说明 |
|---|---|
| `face.mp4` | 人物动画（竖屏，H.264，约 1080×1572，~7.8s）——镜头摇到脸 |
| `faceloop.mp4` | 平缓循环段（后半段、半速、反向+正向拼接） |
| `face_s.mp4` / `faceloop_s.mp4` | 上面两个的 720p 版本（插件用） |
| `voice.mp3` | 一句配音（字幕分句时间在模板 `T.lines` 里改） |
| `id.jpg` | 登录页证件照，4:5（例 560×700） |
| `logo_silver.png` / `logo_blue.png` | logo 主体层 / 强调色层（透明 PNG） |

生成方法：`tools/prep_media.sh`（视频、循环、配音）和 `tools/extract_logo.py`（logo）。
MP4 用的 Mixkit 音效放 `assets/sfx/<id>.mp3`（编号见 SKILL.md）。
