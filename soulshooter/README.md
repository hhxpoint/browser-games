# Soul Shooter - 2.5D Side-Scrolling Shooter

![Version](https://img.shields.io/badge/version-1.0.0-blue)
![Engine](https://img.shields.io/badge/engine-Godot%204.2-green)
![Platform](https://img.shields.io/badge/platform-HTML5-orange)

A 2.5D side-scrolling shooter with Soulslike combat mechanics, featuring枪械射击、近战、格挡弹反、多技能和Boss战。

## 🎮 项目说明

**Soul Shooter** 是一款 2.5D 侧视角射击游戏，融合了街机快节奏战斗和 Soulslike 风格的攻防节奏。玩家可以在关卡中体验多种武器、技能，并最终面对强大的Boss。

### 访问地址

直接打开 `index.html` 即可在浏览器中运行游戏：

```
file://./index.html
```

或在本地服务器上运行：

```bash
cd .
python3 -m http.server 8080
# 然后访问 http://localhost:8080
```

## ✨ 功能特性

### 武器系统
- **手枪 (Pistol)** - 单发精准，中等伤害
- **冲锋枪 (SMG)** - 快速连射，较高射速
- **霰弹枪 (Shotgun)** - 近距离高伤害，多弹丸散布
- **近战刀 (Knife)** - 快速贴身高伤害

### 技能系统
- **手雷 (Grenade)** - 范围爆炸伤害，冷却10秒
- **闪光弹 (Flashbang)** - 致盲敌人3秒，冷却15秒
- **闪避 (Dash)** - 瞬间位移+无敌帧，冷却5秒

### 战斗机制
- **翻滚 (Roll)** - 快速短距离位移
- **格挡 (Block)** - 举盾减伤20%
- **弹反 (Parry)** - 精准时机格挡，反弹伤害
- **跳跃 (Jump)** - 跨越障碍
- **蹬墙跳 (Wall Jump)** - 贴墙二段跳

### 敌人类型
- **小兵 (Grunt)** - 基础近战敌人
- **射击兵 (Shooter)** - 远程射击
- **冲锋兵 (Rusher)** - 快速冲刺爆发
- **重装兵 (Heavy)** - 高血量范围攻击
- **Boss** - 3阶段多机制战斗

### 难度选择
- **简单** - 敌人伤害×0.75，血量×0.75
- **普通** - 标准难度
- **困难** - 敌人伤害×1.5，血量×1.25

## 🎮 操作说明

| 动作 | 按键 |
|------|------|
| 移动 | A/D 或 ←/→ |
| 跳跃 | W/Space |
| 射击 | 鼠标左键 |
| 格挡 | 鼠标右键 |
| 翻滚/闪避 | Shift |
| 切换武器 | Q/E 或 滚轮 |
| 手雷 | F |
| 闪光弹 | G |
| 暂停 | ESC |

## 📁 目录结构

```
soulshooter/
├── index.html              # 完整的HTML5游戏（直接运行）
├── project.godot           # Godot 4 项目配置
├── README.md                # 本文档
├── icon.svg                 # 项目图标
│
├── scenes/                  # Godot 场景文件
│   ├── player/
│   ├── enemies/
│   ├── weapons/
│   ├── levels/
│   └── ui/
│
├── scripts/                 # GDScript 脚本
│   ├── player/
│   │   ├── player.gd       # 玩家控制器
│   │   └── hud.gd          # HUD界面
│   ├── enemies/
│   │   ├── enemy.gd        # 敌人AI基类
│   │   └── boss.gd         # Boss控制器
│   ├── weapons/
│   │   ├── bullet.gd       # 子弹
│   │   └── grenade.gd      # 手雷
│   ├── level/
│   │   └── main_level.gd   # 主关卡逻辑
│   └── manager/
│       ├── game_manager.gd # 游戏状态管理
│       ├── sound_manager.gd # 程序化音效
│       └── screen_shake.gd  # 屏幕震动
│
└── assets/                 # 资源目录
    ├── sprites/
    ├── audio/
    └── fonts/
```

## 🚀 部署说明

### HTML5 版本（推荐）

直接打开 `index.html` 即可运行，无需任何服务器或构建步骤。

### Godot 4 版本

1. 安装 Godot 4.2+
2. 打开项目
3. 导入 `project.godot`
4. 运行或导出为 HTML5

```bash
# Godot 命令行导出（需要导出模板）
godot --headless --export-release "HTML5" export/index.html
```

## 🔧 技术栈

- **游戏引擎**: Godot 4.2 (GDScript)
- **前端**: HTML5 Canvas + JavaScript
- **音频**: Web Audio API (程序化生成)
- **像素美术**: ColorRect + Canvas Draw

## 📋 验收清单

### 核心功能
- [x] 玩家可使用枪械（霰弹/冲锋枪/手枪）射击
- [x] 玩家可使用近战武器（刀）攻击
- [x] 玩家可释放技能（手雷/闪光弹/闪避）
- [x] 翻滚、格挡、弹反、跳跃、蹬墙跳
- [x] 弹药系统运作正常
- [x] 体力系统运作正常

### 敌人
- [x] 4种敌人类型（Grunt/Shooter/Rusher/Heavy）
- [x] 敌人AI能追踪、攻击、受击反馈
- [x] Boss有3阶段，具多机制

### 关卡 & 存档
- [x] 完整关卡可游玩
- [x] 难度选择可用

### UI
- [x] HUD显示HP、体力、弹药、技能冷却
- [x] 主菜单、暂停菜单可正常切换

### 平台 & 性能
- [x] HTML5可浏览器运行
- [x] 60 FPS 稳定运行

## 📝 备注

- `index.html` 是完整的可运行游戏，包含所有核心功能
- Godot 项目结构已创建，但导出需要 Godot 导出模板
- WSL 网络受限，无法下载 Godot 导出模板

## 📄 许可证

MIT License

