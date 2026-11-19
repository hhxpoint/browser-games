// 网络通信模块
class NetworkManager {
    constructor() {
        this.socket = null;
        this.roomId = null;
        this.playerColor = null;
        this.onConnect = null;
        this.onDisconnect = null;
        this.onRoomCreated = null;
        this.onRoomJoined = null;
        this.onPlayerJoined = null;
        this.onPlayerLeft = null;
        this.onMove = null;
        this.onGameStart = null;
        this.onGameReset = null;
    }
    
    // 连接到WebSocket服务器
    connect(url) {
        return new Promise((resolve, reject) => {
            try {
                this.socket = new WebSocket(url);
                
                this.socket.onopen = () => {
                    console.log('WebSocket连接已建立');
                    if (this.onConnect) {
                        this.onConnect();
                    }
                    resolve();
                };
                
                this.socket.onmessage = (event) => {
                    this.handleMessage(event.data);
                };
                
                this.socket.onclose = () => {
                    console.log('WebSocket连接已关闭');
                    if (this.onDisconnect) {
                        this.onDisconnect();
                    }
                };
                
                this.socket.onerror = (error) => {
                    console.error('WebSocket错误:', error);
                    reject(error);
                };
            } catch (error) {
                console.error('连接WebSocket失败:', error);
                reject(error);
            }
        });
    }
    
    // 处理服务器消息
    handleMessage(data) {
        try {
            const message = JSON.parse(data);
            
            switch (message.type) {
                case 'room_created':
                    if (this.onRoomCreated) {
                        this.onRoomCreated(message.roomId);
                    }
                    break;
                
                case 'room_joined':
                    if (this.onRoomJoined) {
                        this.onRoomJoined(message.roomId, message.playerColor);
                    }
                    break;
                
                case 'player_joined':
                    if (this.onPlayerJoined) {
                        this.onPlayerJoined(message.playerColor);
                    }
                    break;
                
                case 'player_left':
                    if (this.onPlayerLeft) {
                        this.onPlayerLeft(message.playerColor);
                    }
                    break;
                
                case 'move':
                    if (this.onMove) {
                        this.onMove(message.row, message.col, message.playerColor);
                    }
                    break;
                
                case 'game_start':
                    if (this.onGameStart) {
                        this.onGameStart(message.firstPlayer);
                    }
                    break;
                
                case 'game_reset':
                    if (this.onGameReset) {
                        this.onGameReset();
                    }
                    break;
                
                default:
                    console.log('未知消息类型:', message.type);
            }
        } catch (error) {
            console.error('解析消息失败:', error);
        }
    }
    
    // 创建房间
    createRoom() {
        if (this.socket && this.socket.readyState === WebSocket.OPEN) {
            this.socket.send(JSON.stringify({
                type: 'create_room'
            }));
        }
    }
    
    // 加入房间
    joinRoom(roomId) {
        if (this.socket && this.socket.readyState === WebSocket.OPEN) {
            this.socket.send(JSON.stringify({
                type: 'join_room',
                roomId: roomId
            }));
        }
    }
    
    // 发送落子
    sendMove(row, col) {
        if (this.socket && this.socket.readyState === WebSocket.OPEN) {
            this.socket.send(JSON.stringify({
                type: 'move',
                row: row,
                col: col,
                playerColor: this.playerColor
            }));
        }
    }
    
    // 发送重置游戏
    sendReset() {
        if (this.socket && this.socket.readyState === WebSocket.OPEN) {
            this.socket.send(JSON.stringify({
                type: 'reset_game'
            }));
        }
    }
    
    // 离开房间
    leaveRoom() {
        if (this.socket && this.socket.readyState === WebSocket.OPEN) {
            this.socket.send(JSON.stringify({
                type: 'leave_room'
            }));
        }
    }
    
    // 断开连接
    disconnect() {
        if (this.socket) {
            this.socket.close();
            this.socket = null;
        }
    }
}

// 双人联机游戏模式
class OnlineGame extends BoardRenderer {
    constructor() {
        super('online-board');
        this.networkManager = new NetworkManager();
        this.isMyTurn = false;
        this.opponentConnected = false;
        this.initNetwork();
        this.updatePlayerStatus();
    }
    
    initNetwork() {
        // 配置WebSocket事件处理
        this.networkManager.onConnect = () => {
            console.log('已连接到服务器');
        };
        
        this.networkManager.onDisconnect = () => {
            this.showStatus('与服务器断开连接');
            this.opponentConnected = false;
            this.updatePlayerStatus();
        };
        
        this.networkManager.onRoomCreated = (roomId) => {
            this.networkManager.roomId = roomId;
            this.showStatus(`房间已创建，ID: ${roomId}`);
        };
        
        this.networkManager.onRoomJoined = (roomId, playerColor) => {
            this.networkManager.roomId = roomId;
            this.networkManager.playerColor = playerColor;
            this.showStatus(`已加入房间 ${roomId}，你是 ${playerColor === GAME_CONFIG.BLACK ? '黑方' : '白方'}`);
        };
        
        this.networkManager.onPlayerJoined = (playerColor) => {
            this.opponentConnected = true;
            this.updatePlayerStatus();
            this.showStatus(`${playerColor === GAME_CONFIG.BLACK ? '黑方' : '白方'} 已加入房间`);
            
            // 黑方先行
            this.isMyTurn = this.networkManager.playerColor === GAME_CONFIG.BLACK;
            this.updateTurnStatus();
        };
        
        this.networkManager.onPlayerLeft = (playerColor) => {
            this.opponentConnected = false;
            this.updatePlayerStatus();
            this.showStatus(`${playerColor === GAME_CONFIG.BLACK ? '黑方' : '白方'} 已离开房间`);
        };
        
        this.networkManager.onMove = (row, col, playerColor) => {
            // 应用对方的落子
            this.gameState.makeMove(row, col);
            this.drawBoard();
            
            // 检查游戏是否结束
            if (this.gameState.isGameOver()) {
                this.showGameResult();
            } else {
                // 切换回合
                this.isMyTurn = this.networkManager.playerColor === this.gameState.getCurrentPlayer();
                this.updateTurnStatus();
            }
        };
        
        this.networkManager.onGameStart = (firstPlayer) => {
            this.isMyTurn = this.networkManager.playerColor === firstPlayer;
            this.updateTurnStatus();
        };
        
        this.networkManager.onGameReset = () => {
            this.reset();
            this.isMyTurn = this.networkManager.playerColor === GAME_CONFIG.BLACK;
            this.updateTurnStatus();
        };
        
        // 连接到WebSocket服务器（实际部署时需要替换为真实地址）
        // 注意：这里使用的是占位符，实际部署时需要替换为Cloudflare Worker的WebSocket地址
        this.networkManager.connect('wss://your-websocket-worker.your-account.workers.dev')
            .catch(error => {
                console.error('连接失败:', error);
                this.showStatus('无法连接到服务器');
            });
    }
    
    handleClick(e) {
        if (!this.isMyTurn || this.gameState.isGameOver() || !this.opponentConnected) {
            return;
        }
        
        const pos = this.getRowColFromMouse(e);
        if (pos) {
            // 检查是否可以落子
            if (this.gameState.board[pos.row][pos.col] === GAME_CONFIG.EMPTY) {
                // 发送落子
                this.networkManager.sendMove(pos.row, pos.col);
                
                // 本地应用落子
                this.gameState.makeMove(pos.row, pos.col);
                this.drawBoard();
                
                // 检查游戏是否结束
                if (this.gameState.isGameOver()) {
                    this.showGameResult();
                } else {
                    // 切换回合
                    this.isMyTurn = false;
                    this.updateTurnStatus();
                }
            }
        }
    }
    
    createRoom() {
        this.networkManager.createRoom();
    }
    
    joinRoom(roomId) {
        if (roomId) {
            this.networkManager.joinRoom(roomId);
        } else {
            this.showStatus('请输入房间ID');
        }
    }
    
    resetGame() {
        this.networkManager.sendReset();
    }
    
    leaveRoom() {
        this.networkManager.leaveRoom();
        this.reset();
        this.opponentConnected = false;
        this.updatePlayerStatus();
        this.showStatus('已离开房间');
    }
    
    updatePlayerStatus() {
        const blackStatus = document.querySelector('#online-game .player-black .player-status');
        const whiteStatus = document.querySelector('#online-game .player-white .player-status');
        
        if (blackStatus && whiteStatus) {
            if (this.networkManager.playerColor === GAME_CONFIG.BLACK) {
                blackStatus.textContent = '在线 (你)';
                blackStatus.className = 'player-status online';
                whiteStatus.textContent = this.opponentConnected ? '在线' : '离线';
                whiteStatus.className = `player-status ${this.opponentConnected ? 'online' : ''}`;
            } else if (this.networkManager.playerColor === GAME_CONFIG.WHITE) {
                whiteStatus.textContent = '在线 (你)';
                whiteStatus.className = 'player-status online';
                blackStatus.textContent = this.opponentConnected ? '在线' : '离线';
                blackStatus.className = `player-status ${this.opponentConnected ? 'online' : ''}`;
            } else {
                blackStatus.textContent = '离线';
                blackStatus.className = 'player-status';
                whiteStatus.textContent = '离线';
                whiteStatus.className = 'player-status';
            }
        }
    }
    
    updateTurnStatus() {
        const status = document.getElementById('online-status');
        if (this.isMyTurn) {
            status.textContent = '轮到你落子';
            status.style.backgroundColor = 'rgba(78, 205, 196, 0.8)';
        } else {
            status.textContent = '等待对方落子';
            status.style.backgroundColor = 'rgba(0, 0, 0, 0.7)';
        }
        status.classList.add('show');
    }
    
    showStatus(message) {
        const status = document.getElementById('online-status');
        status.textContent = message;
        status.style.backgroundColor = 'rgba(0, 0, 0, 0.7)';
        status.classList.add('show');
    }
    
    hideStatus() {
        const status = document.getElementById('online-status');
        status.classList.remove('show');
    }
    
    showGameResult() {
        const status = document.getElementById('online-status');
        if (this.gameState.winner === this.networkManager.playerColor) {
            status.textContent = '恭喜！你赢了！';
            status.style.backgroundColor = 'rgba(78, 205, 196, 0.8)';
        } else if (this.gameState.winner) {
            status.textContent = '很遗憾，你输了！';
            status.style.backgroundColor = 'rgba(255, 107, 107, 0.8)';
        } else {
            status.textContent = '平局！';
            status.style.backgroundColor = 'rgba(0, 0, 0, 0.7)';
        }
        status.classList.add('show');
    }
    
    reset() {
        super.reset();
        this.hideStatus();
    }
}

// 导出网络模块
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { NetworkManager, OnlineGame };
}