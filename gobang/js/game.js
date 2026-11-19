// 游戏配置
const GAME_CONFIG = {
    BOARD_SIZE: 15,
    CELL_SIZE: 40,
    MARGIN: 20,
    BLACK: 1,
    WHITE: 2,
    EMPTY: 0
};

// 游戏状态
class GameState {
    constructor() {
        this.board = this.initBoard();
        this.currentPlayer = GAME_CONFIG.BLACK;
        this.gameOver = false;
        this.winner = null;
        this.moves = [];
        this.blackCount = 0;
        this.whiteCount = 0;
    }
    
    initBoard() {
        const board = [];
        for (let i = 0; i < GAME_CONFIG.BOARD_SIZE; i++) {
            board[i] = [];
            for (let j = 0; j < GAME_CONFIG.BOARD_SIZE; j++) {
                board[i][j] = GAME_CONFIG.EMPTY;
            }
        }
        return board;
    }
    
    reset() {
        this.board = this.initBoard();
        this.currentPlayer = GAME_CONFIG.BLACK;
        this.gameOver = false;
        this.winner = null;
        this.moves = [];
        this.blackCount = 0;
        this.whiteCount = 0;
    }
    
    makeMove(row, col) {
        if (this.board[row][col] !== GAME_CONFIG.EMPTY || this.gameOver) {
            return false;
        }
        
        this.board[row][col] = this.currentPlayer;
        this.moves.push({ row, col, player: this.currentPlayer });
        
        if (this.currentPlayer === GAME_CONFIG.BLACK) {
            this.blackCount++;
        } else {
            this.whiteCount++;
        }
        
        // 检查胜负
        if (this.checkWin(row, col)) {
            this.gameOver = true;
            this.winner = this.currentPlayer;
            return true;
        }
        
        // 检查平局
        if (this.moves.length === GAME_CONFIG.BOARD_SIZE * GAME_CONFIG.BOARD_SIZE) {
            this.gameOver = true;
            this.winner = null;
            return true;
        }
        
        // 切换玩家
        this.currentPlayer = this.currentPlayer === GAME_CONFIG.BLACK ? GAME_CONFIG.WHITE : GAME_CONFIG.BLACK;
        return true;
    }
    
    undoMove() {
        if (this.moves.length === 0) {
            return false;
        }
        
        const lastMove = this.moves.pop();
        this.board[lastMove.row][lastMove.col] = GAME_CONFIG.EMPTY;
        
        if (lastMove.player === GAME_CONFIG.BLACK) {
            this.blackCount--;
        } else {
            this.whiteCount--;
        }
        
        this.currentPlayer = lastMove.player;
        this.gameOver = false;
        this.winner = null;
        return true;
    }
    
    checkWin(row, col) {
        const directions = [
            [1, 0],  // 水平
            [0, 1],  // 垂直
            [1, 1],  // 对角线1
            [1, -1]  // 对角线2
        ];
        
        const player = this.board[row][col];
        
        for (const [dx, dy] of directions) {
            let count = 1;
            
            // 向正方向检查
            for (let i = 1; i < 5; i++) {
                const newRow = row + dx * i;
                const newCol = col + dy * i;
                if (this.isValidPosition(newRow, newCol) && this.board[newRow][newCol] === player) {
                    count++;
                } else {
                    break;
                }
            }
            
            // 向反方向检查
            for (let i = 1; i < 5; i++) {
                const newRow = row - dx * i;
                const newCol = col - dy * i;
                if (this.isValidPosition(newRow, newCol) && this.board[newRow][newCol] === player) {
                    count++;
                } else {
                    break;
                }
            }
            
            if (count >= 5) {
                return true;
            }
        }
        
        return false;
    }
    
    isValidPosition(row, col) {
        return row >= 0 && row < GAME_CONFIG.BOARD_SIZE && col >= 0 && col < GAME_CONFIG.BOARD_SIZE;
    }
    
    getBoard() {
        return this.board;
    }
    
    getCurrentPlayer() {
        return this.currentPlayer;
    }
    
    isGameOver() {
        return this.gameOver;
    }
    
    getWinner() {
        return this.winner;
    }
}

// 棋盘渲染器
class BoardRenderer {
    constructor(canvasId) {
        this.canvas = document.getElementById(canvasId);
        this.ctx = this.canvas.getContext('2d');
        this.gameState = new GameState();
        this.initCanvas();
        this.bindEvents();
    }
    
    initCanvas() {
        this.canvas.width = GAME_CONFIG.BOARD_SIZE * GAME_CONFIG.CELL_SIZE + GAME_CONFIG.MARGIN * 2;
        this.canvas.height = GAME_CONFIG.BOARD_SIZE * GAME_CONFIG.CELL_SIZE + GAME_CONFIG.MARGIN * 2;
        this.drawBoard();
    }
    
    drawBoard() {
        // 清空画布
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        // 绘制棋盘背景
        this.ctx.fillStyle = '#f0e6d2';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // 绘制网格线
        this.ctx.strokeStyle = '#8b4513';
        this.ctx.lineWidth = 1;
        
        for (let i = 0; i <= GAME_CONFIG.BOARD_SIZE; i++) {
            // 垂直线
            this.ctx.beginPath();
            this.ctx.moveTo(GAME_CONFIG.MARGIN + i * GAME_CONFIG.CELL_SIZE, GAME_CONFIG.MARGIN);
            this.ctx.lineTo(GAME_CONFIG.MARGIN + i * GAME_CONFIG.CELL_SIZE, this.canvas.height - GAME_CONFIG.MARGIN);
            this.ctx.stroke();
            
            // 水平线
            this.ctx.beginPath();
            this.ctx.moveTo(GAME_CONFIG.MARGIN, GAME_CONFIG.MARGIN + i * GAME_CONFIG.CELL_SIZE);
            this.ctx.lineTo(this.canvas.width - GAME_CONFIG.MARGIN, GAME_CONFIG.MARGIN + i * GAME_CONFIG.CELL_SIZE);
            this.ctx.stroke();
        }
        
        // 绘制星位点
        const starPoints = [3, 7, 11];
        this.ctx.fillStyle = '#8b4513';
        for (const x of starPoints) {
            for (const y of starPoints) {
                this.ctx.beginPath();
                this.ctx.arc(
                    GAME_CONFIG.MARGIN + x * GAME_CONFIG.CELL_SIZE,
                    GAME_CONFIG.MARGIN + y * GAME_CONFIG.CELL_SIZE,
                    3,
                    0,
                    Math.PI * 2
                );
                this.ctx.fill();
            }
        }
        
        // 绘制棋子
        this.drawStones();
    }
    
    drawStones() {
        for (let row = 0; row < GAME_CONFIG.BOARD_SIZE; row++) {
            for (let col = 0; col < GAME_CONFIG.BOARD_SIZE; col++) {
                const player = this.gameState.board[row][col];
                if (player !== GAME_CONFIG.EMPTY) {
                    this.drawStone(row, col, player);
                }
            }
        }
    }
    
    drawStone(row, col, player) {
        const x = GAME_CONFIG.MARGIN + col * GAME_CONFIG.CELL_SIZE;
        const y = GAME_CONFIG.MARGIN + row * GAME_CONFIG.CELL_SIZE;
        const radius = GAME_CONFIG.CELL_SIZE / 2 - 2;
        
        // 绘制棋子阴影
        this.ctx.shadowColor = 'rgba(0, 0, 0, 0.3)';
        this.ctx.shadowBlur = 5;
        this.ctx.shadowOffsetX = 2;
        this.ctx.shadowOffsetY = 2;
        
        // 绘制棋子
        if (player === GAME_CONFIG.BLACK) {
            this.ctx.fillStyle = '#000';
        } else {
            this.ctx.fillStyle = '#fff';
        }
        
        this.ctx.beginPath();
        this.ctx.arc(x, y, radius, 0, Math.PI * 2);
        this.ctx.fill();
        
        // 绘制棋子高光
        if (player === GAME_CONFIG.WHITE) {
            this.ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
            this.ctx.beginPath();
            this.ctx.arc(x - radius / 3, y - radius / 3, radius / 3, 0, Math.PI * 2);
            this.ctx.fill();
        }
        
        // 重置阴影
        this.ctx.shadowColor = 'transparent';
        this.ctx.shadowBlur = 0;
        this.ctx.shadowOffsetX = 0;
        this.ctx.shadowOffsetY = 0;
    }
    
    bindEvents() {
        this.canvas.addEventListener('click', (e) => {
            this.handleClick(e);
        });
    }
    
    handleClick(e) {
        // 由具体游戏模式实现
    }
    
    getRowColFromMouse(e) {
        const rect = this.canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        
        const col = Math.round((x - GAME_CONFIG.MARGIN) / GAME_CONFIG.CELL_SIZE);
        const row = Math.round((y - GAME_CONFIG.MARGIN) / GAME_CONFIG.CELL_SIZE);
        
        if (row >= 0 && row < GAME_CONFIG.BOARD_SIZE && col >= 0 && col < GAME_CONFIG.BOARD_SIZE) {
            return { row, col };
        }
        
        return null;
    }
    
    reset() {
        this.gameState.reset();
        this.drawBoard();
    }
    
    undo() {
        if (this.gameState.undoMove()) {
            this.drawBoard();
            return true;
        }
        return false;
    }
    
    getGameState() {
        return this.gameState;
    }
}

// 导出游戏类
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { GameState, BoardRenderer, GAME_CONFIG };
}