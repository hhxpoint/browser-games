# 中国象棋联机版（cgg）

FastAPI + WebSocket + 原生 HTML 的中国象棋联机对弈示例。

## 运行

```bash
cd cgg
pip install -r requirements.txt
python run.py
# 打开 http://127.0.0.1:8000/cgg
```

## 结构

- `run.py`：FastAPI 应用、静态页面与重定向
- `router.py`：WebSocket 房间/落子/同步逻辑
- `templates/cgg.html`：棋盘与交互 UI

## 说明

- 默认监听 127.0.0.1:8000。
- 生产部署请增加鉴权、房间清理、断线重连与限流。
