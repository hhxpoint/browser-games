// UI交互管理
class UIManager {
    constructor() {
        this.currentMode = 'ai';
        this.aiGame = null;
        this.onlineGame = null;
        this.tutorialManager = null;
        this.init();
    }
    
    init() {
        // 初始化各个游戏模式
        this.aiGame = new AIGame();
        this.onlineGame = new OnlineGame();
        this.tutorialManager = new TutorialManager();
        
        // 绑定事件
        this.bindEvents();
    }
    
    bindEvents() {
        // 绑定游戏模式切换事件
        this.bindGameModeEvents();
        
        // 绑定AI模式事件
        this.bindAIModeEvents();
        
        // 绑定联机模式事件
        this.bindOnlineModeEvents();
    }
    
    // 绑定游戏模式切换事件
    bindGameModeEvents() {
        const modeBtns = document.querySelectorAll('.mode-btn');
        modeBtns.forEach(btn => {
            btn.addEventListener('click', (e) => {
                const mode = e.target.id.replace('-mode', '');
                this.switchGameMode(mode);
            });
        });
    }
    
    // 切换游戏模式
    switchGameMode(mode) {
        if (this.currentMode === mode) {
            return;
        }
        
        // 更新按钮状态
        document.querySelectorAll('.mode-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        document.getElementById(`${mode}-mode`).classList.add('active');
        
        // 切换游戏面板
        document.querySelectorAll('.game-panel').forEach(panel => {
            panel.classList.remove('active');
        });
        document.getElementById(`${mode}-game`).classList.add('active');
        
        this.currentMode = mode;
    }
    
    // 绑定AI模式事件
    bindAIModeEvents() {
        // 难度选择事件
        const difficultySelect = document.getElementById('difficulty');
        difficultySelect.addEventListener('change', (e) => {
            this.aiGame.setDifficulty(e.target.value);
        });
        
        // 重新开始按钮事件
        const restartBtn = document.getElementById('restart-btn');
        restartBtn.addEventListener('click', () => {
            this.aiGame.reset();
        });
        
        // 悔棋按钮事件
        const undoBtn = document.getElementById('undo-btn');
        undoBtn.addEventListener('click', () => {
            this.aiGame.undo();
        });
    }
    
    // 绑定联机模式事件
    bindOnlineModeEvents() {
        // 创建房间按钮事件
        const createRoomBtn = document.getElementById('create-room');
        createRoomBtn.addEventListener('click', () => {
            this.onlineGame.createRoom();
        });
        
        // 加入房间按钮事件
        const joinRoomBtn = document.getElementById('join-room');
        joinRoomBtn.addEventListener('click', () => {
            const roomId = document.getElementById('room-id').value.trim();
            this.onlineGame.joinRoom(roomId);
        });
        
        // 重新开始按钮事件
        const onlineRestartBtn = document.getElementById('online-restart');
        onlineRestartBtn.addEventListener('click', () => {
            this.onlineGame.resetGame();
        });
        
        // 离开房间按钮事件
        const leaveRoomBtn = document.getElementById('leave-room');
        leaveRoomBtn.addEventListener('click', () => {
            this.onlineGame.leaveRoom();
        });
    }
}

// 页面加载完成后初始化
window.addEventListener('DOMContentLoaded', () => {
    // 初始化UI管理器
    const uiManager = new UIManager();
    
    // 暴露到全局，方便调试
    window.uiManager = uiManager;
});