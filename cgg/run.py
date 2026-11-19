"""
cgg 本地开发启动脚本
运行方式：在 cgg 目录下执行 python run.py
浏览器访问 http://localhost:8000 或 http://localhost:8000/cgg
"""
import os
import uvicorn
from fastapi import FastAPI
from fastapi.responses import FileResponse, RedirectResponse
from router import router as cgg_router

# 当前文件所在目录的绝对路径
BASE_DIR = os.path.dirname(os.path.abspath(__file__))

app = FastAPI(title="棋弈本地测试")

# 直接返回 cgg.html 静态文件，不经过模板引擎
@app.get("/cgg")
async def cgg_page():
    return FileResponse(os.path.join(BASE_DIR, "templates", "cgg.html"))

@app.get("/")
async def root():
    return RedirectResponse(url="/cgg")

# 挂载 WebSocket 路由（/cgg/ws/...）
app.include_router(cgg_router)

if __name__ == "__main__":
    uvicorn.run("run:app", host="127.0.0.1", port=8000, reload=True)