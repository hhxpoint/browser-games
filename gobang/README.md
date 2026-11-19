# 五子棋游戏

一个功能完整的五子棋网页游戏，支持AI对战、双人联机和教学练习。

## 功能特性

### 1. AI对战
- 支持三种难度等级：简单、中等、困难
- 基于Minimax算法和Alpha-Beta剪枝优化
- 智能落子评估
- 实时思考状态显示

### 2. 双人联机
- 房间创建与加入
- 实时落子同步
- 在线玩家状态显示
- 基于Cloudflare WebSockets实现

### 3. 教学练习
- 基本规则介绍
- 经典棋局演示
- 战术练习模式

## 技术栈

- **前端**：HTML5 + CSS3 + JavaScript (ES6+)
- **AI算法**：Minimax + Alpha-Beta剪枝
- **网络通信**：WebSocket (Cloudflare Workers)
- **部署平台**：Cloudflare Pages

## 快速开始

### 本地开发

1. 克隆或下载项目
2. 进入项目目录
3. 启动本地服务器：
   ```bash
   npm run dev
   ```
4. 在浏览器中访问：`http://localhost:8000`

### 部署到Cloudflare Pages

#### 1. 部署前端代码

1. 登录Cloudflare控制台
2. 导航到"Pages"服务
3. 点击"创建项目"
4. 选择从Git仓库部署或直接上传文件
5. 配置构建设置：
   - 构建命令：`npm run build`
   - 构建输出目录：`./`
6. 点击"部署"

#### 2. 部署WebSocket Worker

1. 登录Cloudflare控制台
2. 导航到"Workers & Pages"服务
3. 点击"创建Worker"
4. 将`workers/websocket.js`文件的内容复制到Worker编辑器中
5. 点击"部署"
6. 记录Worker的URL，例如：`wss://your-websocket-worker.your-account.workers.dev`
7. 在`js/network.js`文件中更新WebSocket连接地址

## 项目结构

```
/五子棋
├── index.html          # 主页面
├── css/
│   ├── style.css       # 主样式文件
│   └── responsive.css  # 响应式设计
├── js/
│   ├── game.js         # 核心游戏逻辑
│   ├── ai.js           # AI算法实现
│   ├── network.js      # 网络通信
│   ├── tutorial.js     # 教学模式
│   └── ui.js           # 界面交互
├── assets/
│   ├── images/         # 图片资源
│   └── sounds/         # 音效资源
├── workers/
│   └── websocket.js    # Cloudflare Worker用于WebSocket服务
├── package.json        # 项目配置
└── README.md           # 项目说明
```

## 游戏规则

1. 黑白双方轮流落子，黑方先行
2. 棋子落在棋盘交叉点上
3. 率先在横、竖、斜方向形成连续五子者获胜
4. 禁止长连（超过五子）
5. 棋盘为15×15

## 浏览器支持

- Chrome (推荐)
- Firefox
- Safari
- Edge

## 许可证

MIT License

## 贡献

欢迎提交Issue和Pull Request！
