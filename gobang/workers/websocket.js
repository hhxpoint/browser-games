// Cloudflare Worker WebSocket服务

// 房间管理
const rooms = new Map();

// 生成唯一房间ID
function generateRoomId() {
    return Math.random().toString(36).substring(2, 10).toUpperCase();
}

// WebSocket连接处理
addEventListener('fetch', event => {
    const url = new URL(event.request.url);
    
    // 处理WebSocket连接
    if (url.pathname === '/ws') {
        event.respondWith(handleWebSocket(event.request));
    } else {
        // 处理HTTP请求
        event.respondWith(new Response('五子棋WebSocket服务', {
            status: 200,
            headers: {
                'Content-Type': 'text/plain'
            }
        }));
    }
});

// 处理WebSocket连接
async function handleWebSocket(request) {
    // 升级HTTP连接为WebSocket
    const [client, server] = Object.values(new WebSocketPair());
    
    // 初始化客户端数据
    const clientData = {
        socket: server,
        roomId: null,
        playerColor: null
    };
    
    // 处理WebSocket消息
    server.onmessage = event => {
        handleMessage(clientData, event.data);
    };
    
    // 处理WebSocket关闭
    server.onclose = () => {
        handleClose(clientData);
    };
    
    // 处理WebSocket错误
    server.onerror = error => {
        console.error('WebSocket错误:', error);
        handleClose(clientData);
    };
    
    // 接受WebSocket连接
    server.accept();
    
    return new Response(null, {
        status: 101,
        webSocket: client
    });
}

// 处理WebSocket消息
function handleMessage(clientData, data) {
    try {
        const message = JSON.parse(data);
        
        switch (message.type) {
            case 'create_room':
                createRoom(clientData);
                break;
            
            case 'join_room':
                joinRoom(clientData, message.roomId);
                break;
            
            case 'move':
                handleMove(clientData, message);
                break;
            
            case 'reset_game':
                resetGame(clientData);
                break;
            
            case 'leave_room':
                leaveRoom(clientData);
                break;
            
            default:
                console.log('未知消息类型:', message.type);
        }
    } catch (error) {
        console.error('解析消息失败:', error);
    }
}

// 创建房间
function createRoom(clientData) {
    const roomId = generateRoomId();
    const room = {
        id: roomId,
        clients: new Map(),
        gameState: {
            board: Array(15).fill().map(() => Array(15).fill(0)),
            currentPlayer: 1 // 黑方先行
        }
    };
    
    // 将客户端添加到房间
    clientData.roomId = roomId;
    clientData.playerColor = 1; // 房主为黑方
    room.clients.set(clientData.socket, clientData);
    
    rooms.set(roomId, room);
    
    // 发送房间创建成功消息
    clientData.socket.send(JSON.stringify({
        type: 'room_created',
        roomId: roomId
    }));
}

// 加入房间
function joinRoom(clientData, roomId) {
    const room = rooms.get(roomId);
    
    if (!room) {
        clientData.socket.send(JSON.stringify({
            type: 'error',
            message: '房间不存在'
        }));
        return;
    }
    
    if (room.clients.size >= 2) {
        clientData.socket.send(JSON.stringify({
            type: 'error',
            message: '房间已满'
        }));
        return;
    }
    
    // 将客户端添加到房间
    clientData.roomId = roomId;
    clientData.playerColor = 2; // 第二个玩家为白方
    room.clients.set(clientData.socket, clientData);
    
    // 发送房间加入成功消息
    clientData.socket.send(JSON.stringify({
        type: 'room_joined',
        roomId: roomId,
        playerColor: 2
    }));
    
    // 通知房间内其他玩家
    broadcastToRoom(room, JSON.stringify({
        type: 'player_joined',
        playerColor: 2
    }), clientData.socket);
    
    // 开始游戏
    broadcastToRoom(room, JSON.stringify({
        type: 'game_start',
        firstPlayer: 1
    }));
}

// 处理落子
function handleMove(clientData, message) {
    const room = rooms.get(clientData.roomId);
    if (!room) return;
    
    // 验证落子
    if (room.gameState.board[message.row][message.col] !== 0) {
        return;
    }
    
    if (room.gameState.currentPlayer !== clientData.playerColor) {
        return;
    }
    
    // 更新游戏状态
    room.gameState.board[message.row][message.col] = clientData.playerColor;
    room.gameState.currentPlayer = clientData.playerColor === 1 ? 2 : 1;
    
    // 广播落子消息
    broadcastToRoom(room, JSON.stringify({
        type: 'move',
        row: message.row,
        col: message.col,
        playerColor: clientData.playerColor
    }));
}

// 重置游戏
function resetGame(clientData) {
    const room = rooms.get(clientData.roomId);
    if (!room) return;
    
    // 重置游戏状态
    room.gameState.board = Array(15).fill().map(() => Array(15).fill(0));
    room.gameState.currentPlayer = 1; // 黑方先行
    
    // 广播重置游戏消息
    broadcastToRoom(room, JSON.stringify({
        type: 'game_reset'
    }));
}

// 离开房间
function leaveRoom(clientData) {
    const room = rooms.get(clientData.roomId);
    if (!room) return;
    
    // 从房间中移除客户端
    room.clients.delete(clientData.socket);
    
    // 通知房间内其他玩家
    broadcastToRoom(room, JSON.stringify({
        type: 'player_left',
        playerColor: clientData.playerColor
    }));
    
    // 如果房间为空，删除房间
    if (room.clients.size === 0) {
        rooms.delete(clientData.roomId);
    }
    
    // 重置客户端数据
    clientData.roomId = null;
    clientData.playerColor = null;
}

// 处理WebSocket关闭
function handleClose(clientData) {
    leaveRoom(clientData);
}

// 向房间内所有客户端广播消息
function broadcastToRoom(room, message, excludeSocket = null) {
    for (const [socket, data] of room.clients) {
        if (socket !== excludeSocket) {
            try {
                socket.send(message);
            } catch (error) {
                console.error('发送消息失败:', error);
                // 移除无效连接
                room.clients.delete(socket);
            }
        }
    }
    
    // 如果房间为空，删除房间
    if (room.clients.size === 0) {
        rooms.delete(room.id);
    }
}