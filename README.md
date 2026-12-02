# Browser Games Collection

> 三个可直接在浏览器运行的小游戏/对弈项目：**五子棋（AI + 联机）**、**Soul Shooter（2.5D 射击）**、**中国象棋（FastAPI 联机）**。纯前端 / Python 轻量后端，适合学习 Canvas、游戏循环、Minimax、WebSocket 与 FastAPI。

![HTML5](https://img.shields.io/badge/HTML5-Canvas-E34F26?logo=html5&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-ES6-F7DF1E?logo=javascript&logoColor=black)
![Python](https://img.shields.io/badge/Python-FastAPI-3776AB?logo=python&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-2F6B5F)

---

## 项目一览

| 子项目 | 技术 | 运行方式 | 说明 |
|---|---|---|---|
| `gobang/` | HTML/CSS/JS、Minimax、Cloudflare Workers | 静态服务器 | 五子棋 AI 对战 / 双人联机 / 教学 |
| `soulshooter/` | Godot 4.2 导出 HTML5 | 静态服务器 | 2.5D 横版射击，武器/技能/Boss |
| `cgg/` | FastAPI + WebSocket + HTML | Python 服务 | 中国象棋联机对弈 |

---

## 界面

### 五子棋

![五子棋](docs/screenshots/gobang.png)

### Soul Shooter

![Soul Shooter](docs/screenshots/soulshooter.png)

### 中国象棋

启动 `cgg` 后访问 `http://127.0.0.1:8000/cgg`（页面截图可自行生成）。

---

## 快速开始

### 五子棋

```bash
cd gobang
python -m http.server 8000
# 打开 http://localhost:8000
```

- AI 对战：Minimax + Alpha-Beta 剪枝，三档难度
- 双人联机：需部署 `workers/websocket.js` 到 Cloudflare Worker，并替换 `js/network.js` 中的占位地址
- 教学练习：规则/经典棋局/战术

### Soul Shooter

```bash
cd soulshooter
python -m http.server 8080
# 打开 http://localhost:8080
```

> 项目为 Godot 4.2 导出的 HTML5 版本，需现代浏览器（支持 WebGL/WebAudio）。

### 中国象棋（cgg）

```bash
cd cgg
pip install -r requirements.txt
python run.py
# 打开 http://127.0.0.1:8000/cgg
```

---

## 目录结构

```text
browser-games/
├── gobang/          # 五子棋
│   ├── index.html
│   ├── css/ js/ workers/
│   └── README.md
├── soulshooter/     # 2.5D 射击
│   ├── index.html
│   ├── project.godot
│   ├── scenes/ scripts/
│   └── README.md
├── cgg/             # 中国象棋
│   ├── run.py
│   ├── router.py
│   ├── templates/cgg.html
│   └── README.md
├── docs/screenshots/
└── README.md
```

---

## 测试与验收

- 五子棋：打开页面 → AI 落子/悔棋/重开；联机需配置 Worker
- Soul Shooter：打开页面 → START GAME → 移动/射击/技能/Boss
- 中国象棋：`python run.py` 启动 → 打开页面 → 创建/加入房间

```bash
# 静态检查
node --check gobang/js/*.js
python -m py_compile cgg/*.py
```

---

## 说明

- `gobang` 与 `soulshooter` 的联机/部署地址使用占位符，部署时替换成自己的地址。
- `soulshooter` 原始 README 中的绝对路径已改为相对路径。
- 项目主要用于学习与作品展示；第三方素材/引擎遵循各自许可。

---

<!-- project-chart:start -->

## Project Composition

<a href="assets/project-composition.svg"><img src="assets/project-composition.svg" alt="File type composition of hhxpoint/browser-games" width="100%"></a>

<sub>40 files by type · snapshot 2026-12-02</sub>
<!-- project-chart:end -->

## License

MIT License，详见 [LICENSE](LICENSE)。


---

## 三个子游戏

### 五子棋（gobang）

- 15×15 棋盘，Minimax + Alpha-Beta 剪枝 AI
- 双人本地/联机模式，胜负判断、悔棋/重开
- 打开 `gobang/index.html`

### Soul Shooter

- Godot 4 导出的 HTML5 射击游戏
- 用本地静态服务器打开 `soulshooter/index.html`

### 中国象棋（cgg）

- FastAPI + WebSocket 服务端，浏览器棋盘 UI
- 启动：`cd cgg && pip install -r requirements.txt && python main.py`

## 测试与截图

- 每个子项目均有独立 README；
- JS 语法检查通过；
- 页面截图在 `docs/screenshots/`。

