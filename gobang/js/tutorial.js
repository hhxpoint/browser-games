// 教学练习模块
class TutorialManager {
    constructor() {
        this.currentContent = 'rules';
        this.init();
    }
    
    init() {
        this.bindEvents();
    }
    
    bindEvents() {
        // 绑定教学模式切换事件
        const tutorialBtns = document.querySelectorAll('.tutorial-btn');
        tutorialBtns.forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.switchContent(e.target.id.replace('-btn', ''));
            });
        });
    }
    
    // 切换教学内容
    switchContent(contentType) {
        if (this.currentContent === contentType) {
            return;
        }
        
        // 更新按钮状态
        document.querySelectorAll('.tutorial-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        document.getElementById(`${contentType}-btn`).classList.add('active');
        
        // 切换内容面板
        document.querySelectorAll('.content-panel').forEach(panel => {
            panel.classList.remove('active');
        });
        document.getElementById(`${contentType}-content`).classList.add('active');
        
        this.currentContent = contentType;
        
        // 根据内容类型加载相应内容
        this.loadContent(contentType);
    }
    
    // 加载教学内容
    loadContent(contentType) {
        switch (contentType) {
            case 'rules':
                this.loadRules();
                break;
            case 'classic':
                this.loadClassicGames();
                break;
            case 'practice':
                this.loadPracticeMode();
                break;
        }
    }
    
    // 加载规则内容
    loadRules() {
        // 规则内容已经在HTML中定义
        console.log('加载规则内容');
    }
    
    // 加载经典棋局
    loadClassicGames() {
        const content = document.getElementById('classic-content');
        
        // 检查是否已经加载过内容
        if (content.querySelector('.game-list')) {
            return;
        }
        
        // 创建经典棋局列表
        const gameList = document.createElement('div');
        gameList.className = 'game-list';
        
        const classicGames = [
            { id: 1, name: '三三禁手', description: '黑方形成两个活三获胜' },
            { id: 2, name: '四四禁手', description: '黑方形成两个冲四获胜' },
            { id: 3, name: '长连禁手', description: '黑方形成超过五子获胜' },
            { id: 4, name: '活三杀', description: '利用活三获胜的经典棋局' },
            { id: 5, name: '冲四杀', description: '利用冲四获胜的经典棋局' }
        ];
        
        classicGames.forEach(game => {
            const gameItem = document.createElement('div');
            gameItem.className = 'game-item';
            gameItem.innerHTML = `
                <h5>${game.name}</h5>
                <p>${game.description}</p>
                <button class="view-game-btn" data-game-id="${game.id}">查看棋局</button>
            `;
            gameList.appendChild(gameItem);
        });
        
        content.appendChild(gameList);
        
        // 绑定查看棋局按钮事件
        this.bindViewGameEvents();
    }
    
    // 绑定查看棋局按钮事件
    bindViewGameEvents() {
        const viewBtns = document.querySelectorAll('.view-game-btn');
        viewBtns.forEach(btn => {
            btn.addEventListener('click', (e) => {
                const gameId = e.target.dataset.gameId;
                this.viewClassicGame(gameId);
            });
        });
    }
    
    // 查看经典棋局
    viewClassicGame(gameId) {
        console.log(`查看经典棋局 ${gameId}`);
        // 这里可以实现经典棋局的具体展示逻辑
        alert(`经典棋局 ${gameId} 演示功能开发中...`);
    }
    
    // 加载练习模式
    loadPracticeMode() {
        const content = document.getElementById('practice-content');
        
        // 检查是否已经加载过内容
        if (content.querySelector('.practice-list')) {
            return;
        }
        
        // 创建练习模式列表
        const practiceList = document.createElement('div');
        practiceList.className = 'practice-list';
        
        const practiceModes = [
            { id: 1, name: '基础练习', description: '练习基本落子和规则' },
            { id: 2, name: '进攻练习', description: '练习各种进攻战术' },
            { id: 3, name: '防守练习', description: '练习各种防守战术' },
            { id: 4, name: '禁手练习', description: '练习识别和利用禁手' },
            { id: 5, name: '残局练习', description: '练习各种残局解法' }
        ];
        
        practiceModes.forEach(mode => {
            const practiceItem = document.createElement('div');
            practiceItem.className = 'practice-item';
            practiceItem.innerHTML = `
                <h5>${mode.name}</h5>
                <p>${mode.description}</p>
                <button class="start-practice-btn" data-practice-id="${mode.id}">开始练习</button>
            `;
            practiceList.appendChild(practiceItem);
        });
        
        content.appendChild(practiceList);
        
        // 绑定开始练习按钮事件
        this.bindStartPracticeEvents();
    }
    
    // 绑定开始练习按钮事件
    bindStartPracticeEvents() {
        const startBtns = document.querySelectorAll('.start-practice-btn');
        startBtns.forEach(btn => {
            btn.addEventListener('click', (e) => {
                const practiceId = e.target.dataset.practiceId;
                this.startPractice(practiceId);
            });
        });
    }
    
    // 开始练习
    startPractice(practiceId) {
        console.log(`开始练习模式 ${practiceId}`);
        // 这里可以实现练习模式的具体逻辑
        alert(`练习模式 ${practiceId} 开发中...`);
    }
}

// 导出教学模块
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { TutorialManager };
}