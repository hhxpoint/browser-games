// AI算法实现
class AIPlayer {
    constructor(difficulty = 'medium') {
        this.difficulty = difficulty;
        this.searchDepth = this.getSearchDepth();
        this.evaluationWeights = {
            win: 100000,
            four: 10000,
            three: 1000,
            two: 100,
            one: 10
        };
    }
    
    getSearchDepth() {
        switch (this.difficulty) {
            case 'easy':
                return 1;
            case 'medium':
                return 3;
            case 'hard':
                return 5;
            default:
                return 3;
        }
    }
    
    setDifficulty(difficulty) {
        this.difficulty = difficulty;
        this.searchDepth = this.getSearchDepth();
    }
    
    // Minimax算法实现
    minimax(board, depth, alpha, beta, maximizingPlayer) {
        const gameState = new GameState();
        gameState.board = JSON.parse(JSON.stringify(board));
        
        // 检查游戏是否结束或达到最大深度
        if (depth === 0) {
            return this.evaluateBoard(board, maximizingPlayer ? GAME_CONFIG.WHITE : GAME_CONFIG.BLACK);
        }
        
        // 生成所有可能的落子位置
        const possibleMoves = this.getPossibleMoves(board);
        
        if (maximizingPlayer) {
            let maxEval = -Infinity;
            for (const move of possibleMoves) {
                // 模拟落子
                board[move.row][move.col] = GAME_CONFIG.WHITE;
                
                // 检查是否获胜
                if (this.checkWin(board, move.row, move.col, GAME_CONFIG.WHITE)) {
                    board[move.row][move.col] = GAME_CONFIG.EMPTY;
                    return this.evaluationWeights.win;
                }
                
                const score = this.minimax(board, depth - 1, alpha, beta, false);
                board[move.row][move.col] = GAME_CONFIG.EMPTY;
                
                maxEval = Math.max(maxEval, score);
                alpha = Math.max(alpha, score);
                
                if (beta <= alpha) {
                    break; // Alpha-Beta剪枝
                }
            }
            return maxEval;
        } else {
            let minEval = Infinity;
            for (const move of possibleMoves) {
                // 模拟落子
                board[move.row][move.col] = GAME_CONFIG.BLACK;
                
                // 检查是否获胜
                if (this.checkWin(board, move.row, move.col, GAME_CONFIG.BLACK)) {
                    board[move.row][move.col] = GAME_CONFIG.EMPTY;
                    return -this.evaluationWeights.win;
                }
                
                const score = this.minimax(board, depth - 1, alpha, beta, true);
                board[move.row][move.col] = GAME_CONFIG.EMPTY;
                
                minEval = Math.min(minEval, score);
                beta = Math.min(beta, score);
                
                if (beta <= alpha) {
                    break; // Alpha-Beta剪枝
                }
            }
            return minEval;
        }
    }
    
    // 获取所有可能的落子位置（只考虑已有棋子周围的位置）
    getPossibleMoves(board) {
        const moves = [];
        const directions = [
            [-1, -1], [-1, 0], [-1, 1],
            [0, -1],          [0, 1],
            [1, -1],  [1, 0], [1, 1]
        ];
        
        // 记录已有棋子的位置
        const existingStones = [];
        for (let row = 0; row < GAME_CONFIG.BOARD_SIZE; row++) {
            for (let col = 0; col < GAME_CONFIG.BOARD_SIZE; col++) {
                if (board[row][col] !== GAME_CONFIG.EMPTY) {
                    existingStones.push({ row, col });
                }
            }
        }
        
        // 如果棋盘为空，返回中心位置
        if (existingStones.length === 0) {
            return [{ row: Math.floor(GAME_CONFIG.BOARD_SIZE / 2), col: Math.floor(GAME_CONFIG.BOARD_SIZE / 2) }];
        }
        
        // 只考虑已有棋子周围的空位
        const visited = new Set();
        for (const stone of existingStones) {
            for (const [dx, dy] of directions) {
                const newRow = stone.row + dx;
                const newCol = stone.col + dy;
                
                if (this.isValidPosition(newRow, newCol) && 
                    board[newRow][newCol] === GAME_CONFIG.EMPTY &&
                    !visited.has(`${newRow},${newCol}`)) {
                    
                    moves.push({ row: newRow, col: newCol });
                    visited.add(`${newRow},${newCol}`);
                }
            }
        }
        
        // 如果没有找到周围位置（理论上不会发生），返回所有空位
        if (moves.length === 0) {
            for (let row = 0; row < GAME_CONFIG.BOARD_SIZE; row++) {
                for (let col = 0; col < GAME_CONFIG.BOARD_SIZE; col++) {
                    if (board[row][col] === GAME_CONFIG.EMPTY) {
                        moves.push({ row, col });
                    }
                }
            }
        }
        
        return moves;
    }
    
    // 评估棋盘得分
    evaluateBoard(board, player) {
        let score = 0;
        
        // 评估每个位置
        for (let row = 0; row < GAME_CONFIG.BOARD_SIZE; row++) {
            for (let col = 0; col < GAME_CONFIG.BOARD_SIZE; col++) {
                if (board[row][col] === player) {
                    score += this.evaluatePosition(board, row, col, player);
                } else if (board[row][col] !== GAME_CONFIG.EMPTY) {
                    score -= this.evaluatePosition(board, row, col, board[row][col]);
                }
            }
        }
        
        return score;
    }
    
    // 评估单个位置的得分
    evaluatePosition(board, row, col, player) {
        const directions = [
            [1, 0],  // 水平
            [0, 1],  // 垂直
            [1, 1],  // 对角线1
            [1, -1]  // 对角线2
        ];
        
        let totalScore = 0;
        
        for (const [dx, dy] of directions) {
            const pattern = this.getPattern(board, row, col, dx, dy, player);
            totalScore += this.getPatternScore(pattern, player);
        }
        
        return totalScore;
    }
    
    // 获取某个方向上的棋子模式
    getPattern(board, row, col, dx, dy, player) {
        let pattern = '';
        
        // 向反方向延伸3个位置
        for (let i = 3; i >= 1; i--) {
            const newRow = row - dx * i;
            const newCol = col - dy * i;
            if (this.isValidPosition(newRow, newCol)) {
                pattern += this.getStoneSymbol(board[newRow][newCol]);
            } else {
                pattern += 'B'; // 边界
            }
        }
        
        // 当前位置
        pattern += this.getStoneSymbol(player);
        
        // 向正方向延伸3个位置
        for (let i = 1; i <= 3; i++) {
            const newRow = row + dx * i;
            const newCol = col + dy * i;
            if (this.isValidPosition(newRow, newCol)) {
                pattern += this.getStoneSymbol(board[newRow][newCol]);
            } else {
                pattern += 'B'; // 边界
            }
        }
        
        return pattern;
    }
    
    // 将棋子值转换为符号
    getStoneSymbol(stone) {
        if (stone === GAME_CONFIG.BLACK) return 'B';
        if (stone === GAME_CONFIG.WHITE) return 'W';
        return 'E'; // 空位
    }
    
    // 获取模式得分
    getPatternScore(pattern, player) {
        const opponent = player === GAME_CONFIG.BLACK ? GAME_CONFIG.WHITE : GAME_CONFIG.BLACK;
        const playerSymbol = this.getStoneSymbol(player);
        const opponentSymbol = this.getStoneSymbol(opponent);
        
        // 检查是否有五连
        if (pattern.includes(playerSymbol.repeat(5))) {
            return this.evaluationWeights.win;
        }
        
        // 检查是否有活四
        if (pattern.includes(`E${playerSymbol.repeat(4)}E`)) {
            return this.evaluationWeights.four;
        }
        
        // 检查是否有冲四
        if (pattern.includes(`${playerSymbol.repeat(4)}E`) || 
            pattern.includes(`E${playerSymbol.repeat(4)}`) ||
            pattern.includes(`${playerSymbol.repeat(3)}E${playerSymbol}`)) {
            return this.evaluationWeights.four / 2;
        }
        
        // 检查是否有活三
        if (pattern.includes(`E${playerSymbol.repeat(3)}E`) ||
            pattern.includes(`E${playerSymbol}E${playerSymbol}E${playerSymbol}E`)) {
            return this.evaluationWeights.three;
        }
        
        // 检查是否有冲三
        if (pattern.includes(`${playerSymbol.repeat(3)}E`) ||
            pattern.includes(`E${playerSymbol.repeat(3)}`) ||
            pattern.includes(`${playerSymbol}E${playerSymbol}E${playerSymbol}`) ||
            pattern.includes(`${playerSymbol}E${playerSymbol}${playerSymbol}E`) ||
            pattern.includes(`${playerSymbol}${playerSymbol}E${playerSymbol}E`)) {
            return this.evaluationWeights.three / 2;
        }
        
        // 检查是否有活二
        if (pattern.includes(`E${playerSymbol.repeat(2)}E`) ||
            pattern.includes(`E${playerSymbol}E${playerSymbol}E`) ||
            pattern.includes(`E${playerSymbol}E${playerSymbol}E${playerSymbol}E`)) {
            return this.evaluationWeights.two;
        }
        
        // 检查是否有冲二
        if (pattern.includes(`${playerSymbol.repeat(2)}E`) ||
            pattern.includes(`E${playerSymbol.repeat(2)}`)) {
            return this.evaluationWeights.two / 2;
        }
        
        // 检查是否有活一
        if (pattern.includes(`E${playerSymbol}E`)) {
            return this.evaluationWeights.one;
        }
        
        return 0;
    }
    
    // 检查是否获胜
    checkWin(board, row, col, player) {
        const directions = [
            [1, 0],  // 水平
            [0, 1],  // 垂直
            [1, 1],  // 对角线1
            [1, -1]  // 对角线2
        ];
        
        for (const [dx, dy] of directions) {
            let count = 1;
            
            // 向正方向检查
            for (let i = 1; i < 5; i++) {
                const newRow = row + dx * i;
                const newCol = col + dy * i;
                if (this.isValidPosition(newRow, newCol) && board[newRow][newCol] === player) {
                    count++;
                } else {
                    break;
                }
            }
            
            // 向反方向检查
            for (let i = 1; i < 5; i++) {
                const newRow = row - dx * i;
                const newCol = col - dy * i;
                if (this.isValidPosition(newRow, newCol) && board[newRow][newCol] === player) {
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
    
    // 检查位置是否有效
    isValidPosition(row, col) {
        return row >= 0 && row < GAME_CONFIG.BOARD_SIZE && col >= 0 && col < GAME_CONFIG.BOARD_SIZE;
    }
    
    // 获取最佳落子位置
    getBestMove(board) {
        const possibleMoves = this.getPossibleMoves(board);
        let bestMove = null;
        let bestScore = -Infinity;
        
        for (const move of possibleMoves) {
            // 模拟落子
            board[move.row][move.col] = GAME_CONFIG.WHITE;
            
            // 检查是否获胜
            if (this.checkWin(board, move.row, move.col, GAME_CONFIG.WHITE)) {
                board[move.row][move.col] = GAME_CONFIG.EMPTY;
                return move;
            }
            
            const score = this.minimax(board, this.searchDepth - 1, -Infinity, Infinity, false);
            board[move.row][move.col] = GAME_CONFIG.EMPTY;
            
            if (score > bestScore) {
                bestScore = score;
                bestMove = move;
            }
        }
        
        return bestMove || { row: Math.floor(GAME_CONFIG.BOARD_SIZE / 2), col: Math.floor(GAME_CONFIG.BOARD_SIZE / 2) };
    }
}

// AI游戏模式
class AIGame extends BoardRenderer {
    constructor() {
        super('board');
        this.aiPlayer = new AIPlayer();
        this.isAIMoving = false;
        this.updateStoneCounts();
    }
    
    handleClick(e) {
        if (this.isAIMoving || this.gameState.isGameOver()) {
            return;
        }
        
        const pos = this.getRowColFromMouse(e);
        if (pos) {
            const success = this.gameState.makeMove(pos.row, pos.col);
            if (success) {
                this.drawBoard();
                this.updateStoneCounts();
                
                if (this.gameState.isGameOver()) {
                    this.showGameResult();
                    return;
                }
                
                // AI落子
                this.aiMove();
            }
        }
    }
    
    aiMove() {
        this.isAIMoving = true;
        this.showStatus('AI思考中...');
        
        // 使用setTimeout模拟AI思考过程
        setTimeout(() => {
            const board = JSON.parse(JSON.stringify(this.gameState.board));
            const bestMove = this.aiPlayer.getBestMove(board);
            
            if (bestMove) {
                this.gameState.makeMove(bestMove.row, bestMove.col);
                this.drawBoard();
                this.updateStoneCounts();
                
                if (this.gameState.isGameOver()) {
                    this.showGameResult();
                }
            }
            
            this.isAIMoving = false;
            this.hideStatus();
        }, 500);
    }
    
    setDifficulty(difficulty) {
        this.aiPlayer.setDifficulty(difficulty);
    }
    
    updateStoneCounts() {
        const blackCount = document.querySelector('.player-black .stone-count');
        const whiteCount = document.querySelector('.player-white .stone-count');
        
        if (blackCount && whiteCount) {
            blackCount.textContent = this.gameState.blackCount;
            whiteCount.textContent = this.gameState.whiteCount;
        }
    }
    
    showStatus(message) {
        const status = document.getElementById('game-status');
        status.textContent = message;
        status.classList.add('show');
    }
    
    hideStatus() {
        const status = document.getElementById('game-status');
        status.classList.remove('show');
    }
    
    showGameResult() {
        const status = document.getElementById('game-status');
        if (this.gameState.winner === GAME_CONFIG.BLACK) {
            status.textContent = '恭喜！你赢了！';
        } else if (this.gameState.winner === GAME_CONFIG.WHITE) {
            status.textContent = '很遗憾，AI赢了！';
        } else {
            status.textContent = '平局！';
        }
        status.classList.add('show');
    }
    
    reset() {
        super.reset();
        this.updateStoneCounts();
        this.hideStatus();
    }
    
    undo() {
        if (this.isAIMoving) {
            return false;
        }
        
        // 玩家悔棋，AI也需要悔棋
        if (this.gameState.moves.length >= 2) {
            this.gameState.undoMove();
            this.gameState.undoMove();
            this.drawBoard();
            this.updateStoneCounts();
            this.hideStatus();
            return true;
        }
        return false;
    }
}

// 导出AI类
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { AIPlayer, AIGame };
}