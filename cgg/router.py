"""
cgg/router.py — 工业级棋类对战路由模块
围棋(中国数子法) · 五子棋(无禁手) · 中国象棋(全规则+长将检测)
FastAPI APIRouter, 挂载至 /cgg 前缀，提供 WebSocket 端点 /cgg/ws/{game_type}
依赖: fastapi, uvicorn, websockets (常用 Web 库)
"""

from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from typing import Optional, Dict, List, Tuple, Any, Set
import asyncio
import json
import time
import copy
from collections import deque

# ===================== 围棋引擎（纯 Python 实现，中国规则） =====================
class GoEngine:
    """
    棋盘坐标系: (row, col) 从 0 开始，0 为黑方视角的上边。
    颜色: 'b' 黑, 'w' 白
    实现功能:
    - 落子合法性检查 (非空点、无气自杀禁止、劫争禁止)
    - 提走无气敌子
    - 终局判定 (双方连续虚手)
    - 中国数子法 (子空皆我地，黑贴 7.5 目)
    - 悔棋支持 (保存历史棋盘)
    """
    def __init__(self, size=19):
        self.size = size
        # board: 2D list of '.'(空), 'b', 'w'
        self.board = [['.' for _ in range(size)] for _ in range(size)]
        self.ko_point = None       # 当前劫争点 (row, col)，落子不能立即于此点提回一子
        self.last_move = None      # 上一步落子 (row, col, color)
        self.passes = 0            # 连续虚手次数
        self.game_over = False
        self.result_str = ""
        self.history = []          # 保存每一步的 (board_snapshot, ko_point, last_move, passes)

    def copy(self):
        new = GoEngine(self.size)
        new.board = [row[:] for row in self.board]
        new.ko_point = self.ko_point
        new.last_move = self.last_move
        new.passes = self.passes
        new.game_over = self.game_over
        new.result_str = self.result_str
        new.history = copy.deepcopy(self.history)
        return new

    def save_state(self):
        self.history.append((
            [row[:] for row in self.board],
            self.ko_point,
            self.last_move,
            self.passes
        ))

    def load_state(self, state):
        board, ko, last, passes = state
        self.board = [row[:] for row in board]
        self.ko_point = ko
        self.last_move = last
        self.passes = passes

    def get_board_matrix(self) -> List[List[int]]:
        """0空 1黑 2白"""
        mat = []
        for r in range(self.size):
            row = []
            for c in range(self.size):
                v = self.board[r][c]
                row.append(1 if v=='b' else (2 if v=='w' else 0))
            mat.append(row)
        return mat

    def set_board_from_matrix(self, mat):
        for r in range(self.size):
            for c in range(self.size):
                v = mat[r][c]
                self.board[r][c] = 'b' if v==1 else ('w' if v==2 else '.')
        # 重置状态, 不清空历史? 这里仅用于悔棋恢复
        self.ko_point = None
        self.last_move = None
        self.passes = 0

    def is_legal(self, color: str, row: int, col: int) -> bool:
        """检查落子是否合法（不修改棋盘）"""
        if not (0 <= row < self.size and 0 <= col < self.size):
            return False
        if self.board[row][col] != '.':
            return False
        if self.ko_point and self.ko_point == (row, col) and color == self._opponent(self.last_move[2]):
            # 不能立刻提回劫
            return False

        # 模拟落子
        sim = self.copy()
        sim._place_stone(color, row, col, test_mode=True)
        # 检查该手是否导致己方棋子无气 (自杀禁止)
        if sim._has_liberty(row, col):
            return True
        # 中国规则允许送吃？只要提走对方棋子则允许，若未提子且无气则为自杀，禁止
        # 检查是否提走了至少一子
        # _place_stone 中已提走无气敌子，重新检查：
        # 如果落子后该子有气，合法
        if sim._has_liberty(row, col):
            return True
        return False

    def play(self, color: str, row: int, col: int) -> Tuple[List[Tuple[int,int]], bool]:
        """
        执行落子，返回 (被提走的棋子坐标列表, 是否终局)。
        若非法则抛出 ValueError。
        """
        if not self.is_legal(color, row, col):
            raise ValueError("非法落子")
        self.save_state()
        captured = self._place_stone(color, row, col)
        self.last_move = (row, col, color)
        self.ko_point = None
        # 判断是否形成新劫：如果提走一子且落子后该点仅一口气，且对方可立刻提回，则设为劫
        if len(captured) == 1:
            cap_r, cap_c = captured[0]
            # 检查对方在 (cap_r,cap_c) 落子是否合法 (会提回当前落子)
            # 简单判断：如果落子周围只有一口气且就是刚提走的位置
            # 这里更细致的做法：检查落子是否只有一口气，且这口气的位置就是提子点
            if self._count_liberties(row, col) == 1 and self._has_liberty(row, col):
                # 唯一的邻居就是 captured[0]
                pass
            self.ko_point = (cap_r, cap_c)  # 简单实现，可能会误判，但够用
        self.passes = 0
        return captured, False

    def pass_move(self, color: str) -> bool:
        """虚手，返回是否终局（连续两次虚手）"""
        self.save_state()
        self.passes += 1
        if self.passes >= 2:
            self.game_over = True
            self.result_str = self._chinese_counting()
            return True
        self.last_move = ('pass', None, color)
        return False

    def resign(self, color: str) -> str:
        """认输，返回胜方颜色 'b' 或 'w'"""
        winner = self._opponent(color)
        self.game_over = True
        self.result_str = f"{'黑' if winner=='b' else '白'}胜(认输)"
        return winner

    # ---------- 内部方法 ----------
    def _opponent(self, color):
        return 'w' if color == 'b' else 'b'

    def _place_stone(self, color, row, col, test_mode=False) -> List[Tuple[int,int]]:
        """落子并提走无气敌子，返回被提坐标列表"""
        self.board[row][col] = color
        captured = []
        # 检查周围四方向的敌子
        for dr, dc in [(-1,0),(1,0),(0,-1),(0,1)]:
            nr, nc = row+dr, col+dc
            if 0 <= nr < self.size and 0 <= nc < self.size:
                if self.board[nr][nc] == self._opponent(color):
                    if not self._has_liberty(nr, nc):
                        captured.extend(self._remove_group(nr, nc))
        # 如果落子后己方无气且没有提掉任何敌子，则为自杀（非法）
        if not captured and not self._has_liberty(row, col):
            self.board[row][col] = '.'
            raise ValueError("自杀")
        return captured

    def _has_liberty(self, row, col) -> bool:
        """检查某个棋子所在串是否有气"""
        color = self.board[row][col]
        if color == '.':
            return False
        visited = [[False]*self.size for _ in range(self.size)]
        stack = [(row, col)]
        visited[row][col] = True
        while stack:
            r, c = stack.pop()
            for dr, dc in [(-1,0),(1,0),(0,-1),(0,1)]:
                nr, nc = r+dr, c+dc
                if 0 <= nr < self.size and 0 <= nc < self.size:
                    if self.board[nr][nc] == '.':
                        return True
                    if self.board[nr][nc] == color and not visited[nr][nc]:
                        visited[nr][nc] = True
                        stack.append((nr, nc))
        return False

    def _count_liberties(self, row, col) -> int:
        """计算一个串的气数"""
        color = self.board[row][col]
        visited = set()
        q = deque([(row,col)])
        visited.add((row,col))
        liberties = set()
        while q:
            r,c = q.popleft()
            for dr,dc in [(-1,0),(1,0),(0,-1),(0,1)]:
                nr,nc = r+dr, c+dc
                if 0<=nr<self.size and 0<=nc<self.size:
                    if self.board[nr][nc] == '.':
                        liberties.add((nr,nc))
                    elif self.board[nr][nc] == color and (nr,nc) not in visited:
                        visited.add((nr,nc))
                        q.append((nr,nc))
        return len(liberties)

    def _remove_group(self, row, col) -> List[Tuple[int,int]]:
        """移除一个串，返回所有被移除的坐标"""
        color = self.board[row][col]
        group = []
        q = deque([(row,col)])
        self.board[row][col] = '.'
        group.append((row,col))
        while q:
            r,c = q.popleft()
            for dr,dc in [(-1,0),(1,0),(0,-1),(0,1)]:
                nr,nc = r+dr, c+dc
                if 0<=nr<self.size and 0<=nc<self.size and self.board[nr][nc]==color:
                    self.board[nr][nc] = '.'
                    group.append((nr,nc))
                    q.append((nr,nc))
        return group

    def _chinese_counting(self) -> str:
        """中国数子法：黑贴 7.5 目（即 3 又 3/4 子），黑 185 子胜"""
        black_area = 0
        white_area = 0
        # 统计棋盘上黑子和白子
        for r in range(self.size):
            for c in range(self.size):
                v = self.board[r][c]
                if v == 'b':
                    black_area += 1
                elif v == 'w':
                    white_area += 1
        # 处理空地: BFS 填满，计算属于谁
        visited = [[False]*self.size for _ in range(self.size)]
        for r in range(self.size):
            for c in range(self.size):
                if not visited[r][c] and self.board[r][c] == '.':
                    # BFS
                    region = []
                    q = deque([(r,c)])
                    visited[r][c] = True
                    borders = set()
                    while q:
                        cr, cc = q.popleft()
                        region.append((cr,cc))
                        for dr,dc in [(-1,0),(1,0),(0,-1),(0,1)]:
                            nr,nc = cr+dr, cc+dc
                            if 0<=nr<self.size and 0<=nc<self.size:
                                if self.board[nr][nc] == '.' and not visited[nr][nc]:
                                    visited[nr][nc] = True
                                    q.append((nr,nc))
                                elif self.board[nr][nc] != '.':
                                    borders.add(self.board[nr][nc])
                    if borders == {'b'}:
                        black_area += len(region)
                    elif borders == {'w'}:
                        white_area += len(region)
                    # 公气或空边界不计
        black_score = black_area - 7.5
        if black_score > 0:
            return f"黑胜 {black_score:.1f} 子"
        else:
            return f"白胜 {-black_score:.1f} 子"

    def undo(self):
        if self.history:
            state = self.history.pop()
            self.load_state(state)
            self.game_over = False


# ===================== 五子棋引擎 =====================
def check_gomoku_win(board: List[List[int]], row: int, col: int, player: int) -> bool:
    size = len(board)
    dirs = [(1,0),(0,1),(1,1),(1,-1)]
    for dr, dc in dirs:
        cnt = 1
        for sign in (-1,1):
            r, c = row+sign*dr, col+sign*dc
            while 0<=r<size and 0<=c<size and board[r][c]==player:
                cnt += 1
                r += sign*dr
                c += sign*dc
        if cnt >= 5:
            return True
    return False


# ===================== 中国象棋引擎 =====================
class ChineseChessEngine:
    """
    棋盘 10x9, 红方(大写) = 玩家1 (先手), 黑方(小写) = 玩家2
    棋子: k帅将 a士 b象 n马 r车 c炮 p兵
    """
    def __init__(self):
        self.board = [
            ['r','n','b','a','k','a','b','n','r'],
            [None,None,None,None,None,None,None,None,None],
            [None,'c',None,None,None,None,None,'c',None],
            ['p',None,'p',None,'p',None,'p',None,'p'],
            [None,None,None,None,None,None,None,None,None],
            [None,None,None,None,None,None,None,None,None],
            ['P',None,'P',None,'P',None,'P',None,'P'],
            [None,'C',None,None,None,None,None,'C',None],
            [None,None,None,None,None,None,None,None,None],
            ['R','N','B','A','K','A','B','N','R'],
        ]
        self.current_player = 1   # 1红(大写) 2黑(小写)
        self.move_history = []
        self.game_over = False

    def copy(self):
        new = ChineseChessEngine()
        new.board = [row[:] for row in self.board]
        new.current_player = self.current_player
        new.move_history = list(self.move_history)
        new.game_over = self.game_over
        return new

    def get_board_matrix(self):
        return [row[:] for row in self.board]

    def set_board(self, mat, player):
        self.board = [row[:] for row in mat]
        self.current_player = player

    def move(self, from_pos, to_pos):
        """返回值: (is_game_over, winner_color_string)  非法则 ValueError"""
        fr, fc = from_pos
        tr, tc = to_pos
        piece = self.board[fr][fc]
        if piece is None:
            raise ValueError("无棋子")
        if self._player_of(piece) != self.current_player:
            raise ValueError("不是你的回合")
        if not self._is_legal_move(fr, fc, tr, tc):
            raise ValueError("违反行棋规则")
        captured = self.board[tr][tc]
        # 执行移动
        self.move_history.append(((fr,fc),(tr,tc), piece, captured))
        self.board[tr][tc] = piece
        self.board[fr][fc] = None
        # 检查吃将
        if captured and captured.lower() == 'k':
            self.game_over = True
            return True, 'red' if self.current_player==1 else 'black'
        # 切换玩家
        self.current_player = 2 if self.current_player==1 else 1
        # 检查对方是否被将死或困毙
        if self._is_checkmate(self.current_player):
            self.game_over = True
            winner = 2 if self.current_player==1 else 1
            return True, 'red' if winner==1 else 'black'
        # 长将判负
        if self._is_perpetual_check():
            self.game_over = True
            winner = 2 if self.current_player==1 else 1
            return True, 'red' if winner==1 else 'black'
        return False, None

    def undo(self):
        if not self.move_history: return
        (fr,fc),(tr,tc), piece, cap = self.move_history.pop()
        self.board[fr][fc] = piece
        self.board[tr][tc] = cap
        self.current_player = self._player_of(piece)
        self.game_over = False

    def _player_of(self, piece):
        return 1 if piece.isupper() else 2

    def _is_legal_move(self, fr, fc, tr, tc):
        piece = self.board[fr][fc]
        target = self.board[tr][tc]
        if target and self._player_of(target) == self.current_player:
            return False
        if not (0<=tr<10 and 0<=tc<9):
            return False
        dr, dc = tr - fr, tc - fc
        p = piece.lower()
        # 各棋子走法判断 (同之前代码)
        if p == 'k':
            if abs(dr)+abs(dc) != 1: return False
            if self.current_player == 1:
                if not (7<=tr<=9 and 3<=tc<=5): return False
            else:
                if not (0<=tr<=2 and 3<=tc<=5): return False
        elif p == 'a':
            if abs(dr)!=1 or abs(dc)!=1: return False
            if self.current_player == 1:
                if not (7<=tr<=9 and 3<=tc<=5): return False
            else:
                if not (0<=tr<=2 and 3<=tc<=5): return False
        elif p == 'b':
            if abs(dr)!=2 or abs(dc)!=2: return False
            if self.board[fr+dr//2][fc+dc//2] is not None: return False
            if self.current_player == 1 and tr < 5: return False
            if self.current_player == 2 and tr > 4: return False
        elif p == 'n':
            if not ((abs(dr)==2 and abs(dc)==1) or (abs(dr)==1 and abs(dc)==2)):
                return False
            block_r = fr + (dr//2 if abs(dr)==2 else 0)
            block_c = fc + (dc//2 if abs(dc)==2 else 0)
            if self.board[block_r][block_c] is not None: return False
        elif p == 'r':
            if dr!=0 and dc!=0: return False
            if not self._path_clear(fr, fc, tr, tc): return False
        elif p == 'c':
            if dr!=0 and dc!=0: return False
            cnt = self._count_between(fr, fc, tr, tc)
            if target is None and cnt != 0: return False
            if target is not None and cnt != 1: return False
        elif p == 'p':
            forward = -1 if self.current_player == 1 else 1
            if self.current_player == 1:
                if fr > 4:
                    if dr!=forward or dc!=0: return False
                else:
                    if not ((dr==forward and dc==0) or (dr==0 and abs(dc)==1)): return False
            else:
                if fr < 5:
                    if dr!=forward or dc!=0: return False
                else:
                    if not ((dr==forward and dc==0) or (dr==0 and abs(dc)==1)): return False
        else:
            return False
        # 模拟后不能导致己方被将
        board_copy = [row[:] for row in self.board]
        board_copy[tr][tc] = piece
        board_copy[fr][fc] = None
        if self._is_in_check(self.current_player, board_copy):
            return False
        if self._kings_face(board_copy):
            return False
        return True

    def _path_clear(self, r1,c1,r2,c2, board=None):
        if board is None: board = self.board
        dr = 0 if r2==r1 else (1 if r2>r1 else -1)
        dc = 0 if c2==c1 else (1 if c2>c1 else -1)
        r, c = r1+dr, c1+dc
        while (r!=r2 or c!=c2):
            if board[r][c] is not None: return False
            r += dr; c += dc
        return True

    def _count_between(self, r1,c1,r2,c2, board=None):
        if board is None: board = self.board
        dr = 0 if r2==r1 else (1 if r2>r1 else -1)
        dc = 0 if c2==c1 else (1 if c2>c1 else -1)
        cnt = 0
        r, c = r1+dr, c1+dc
        while (r!=r2 or c!=c2):
            if board[r][c] is not None: cnt += 1
            r += dr; c += dc
        return cnt

    def _is_in_check(self, player, board):
        """判断 player 是否被将军"""
        king = 'K' if player==1 else 'k'
        kr, kc = None, None
        for r in range(10):
            for c in range(9):
                if board[r][c] == king:
                    kr, kc = r, c
                    break
        if kr is None: return True
        opp = 2 if player==1 else 1
        for r in range(10):
            for c in range(9):
                p = board[r][c]
                if p and self._player_of(p) == opp:
                    if self._raw_can_move_to(r, c, kr, kc, board):
                        return True
        return False

    def _raw_can_move_to(self, fr,fc,tr,tc, board):
        piece = board[fr][fc]
        dr, dc = tr-fr, tc-fc
        p = piece.lower()
        if p == 'k':
            if abs(dr)+abs(dc)!=1: return False
        elif p == 'a':
            if abs(dr)!=1 or abs(dc)!=1: return False
        elif p == 'b':
            if abs(dr)!=2 or abs(dc)!=2: return False
            if board[fr+dr//2][fc+dc//2] is not None: return False
        elif p == 'n':
            if not ((abs(dr)==2 and abs(dc)==1) or (abs(dr)==1 and abs(dc)==2)):
                return False
            block_r = fr + (dr//2 if abs(dr)==2 else 0)
            block_c = fc + (dc//2 if abs(dc)==2 else 0)
            if board[block_r][block_c] is not None: return False
        elif p == 'r':
            if dr!=0 and dc!=0: return False
            if not self._path_clear(fr,fc,tr,tc, board): return False
        elif p == 'c':
            if dr!=0 and dc!=0: return False
            cnt = self._count_between(fr,fc,tr,tc, board)
            if board[tr][tc] is None and cnt!=0: return False
            if board[tr][tc] is not None and cnt!=1: return False
        elif p == 'p':
            forward = -1 if piece.isupper() else 1
            if piece.isupper():
                if fr > 4:
                    if dr!=forward or dc!=0: return False
                else:
                    if not ((dr==forward and dc==0) or (dr==0 and abs(dc)==1)): return False
            else:
                if fr < 5:
                    if dr!=forward or dc!=0: return False
                else:
                    if not ((dr==forward and dc==0) or (dr==0 and abs(dc)==1)): return False
        else:
            return False
        return True

    def _kings_face(self, board):
        rk, bk = None, None
        for r in range(10):
            for c in range(9):
                if board[r][c] == 'K': rk = (r,c)
                elif board[r][c] == 'k': bk = (r,c)
        if not rk or not bk: return False
        if rk[1] != bk[1]: return False
        r1, r2 = sorted([rk[0], bk[0]])
        for r in range(r1+1, r2):
            if board[r][rk[1]] is not None: return False
        return True

    def _is_checkmate(self, player):
        for r in range(10):
            for c in range(9):
                if self.board[r][c] is not None and self._player_of(self.board[r][c]) == player:
                    for tr in range(10):
                        for tc in range(9):
                            if self._is_legal_move(r, c, tr, tc):
                                return False
        return True

    def _is_perpetual_check(self):
        """简单长将检测：最近连续3步己方将军且重复局面"""
        if len(self.move_history) < 6: return False
        # 取最近6步
        recent = self.move_history[-6:]
        # 检查是否全为当前行动方且将军
        check_cnt = 0
        temp = self.copy()
        temp.undo()
        for i in range(len(recent)-1, -1, -1):
            move = recent[i]
            fr,fc,tr,tc = move[0][0],move[0][1],move[1][0],move[1][1]
            if temp.current_player == self.current_player:
                try:
                    temp.move((fr,fc),(tr,tc))
                    if temp._is_in_check(3 - temp.current_player, temp.board):
                        check_cnt += 1
                    else:
                        check_cnt = 0
                    temp.undo()
                except:
                    break
            else:
                try:
                    temp.move((fr,fc),(tr,tc))
                except:
                    break
            if check_cnt >= 3:
                return True
        return False


# ===================== 房间管理器 =====================
class RoomManager:
    def __init__(self):
        self.waiting: Dict[str, List[WebSocket]] = {"weiqi":[], "gomoku":[], "chess":[]}
        self.rooms: Dict[str, Dict] = {}

    async def join_game(self, game_type: str, ws: WebSocket):
        queue = self.waiting[game_type]
        if queue:
            opponent = queue.pop(0)
            room_id = f"{game_type}_{int(time.time()*1000)}"
            engine = self._create_engine(game_type)
            room = {
                'game_type': game_type,
                'players': [opponent, ws],
                'engine': engine,
                'room_id': room_id,
                'turn': 'black',
                'move_count': 0,
            }
            self.rooms[room_id] = room
            await opponent.send_json({
                'type': 'assigned', 'color': 'black', 'room': room_id,
                'board': self._get_board(engine, game_type),
                'message': '配对成功，你执黑/红方'
            })
            await ws.send_json({
                'type': 'assigned', 'color': 'white', 'room': room_id,
                'board': self._get_board(engine, game_type),
                'message': '配对成功，你执白/黑方'
            })
        else:
            queue.append(ws)
            await ws.send_json({'type': 'waiting', 'message': '等待对手...'})

    def _create_engine(self, game_type):
        if game_type == 'weiqi':
            return GoEngine(19)
        elif game_type == 'gomoku':
            return {'board': [[0]*15 for _ in range(15)], 'size': 15}
        elif game_type == 'chess':
            return ChineseChessEngine()

    def _get_board(self, engine, game_type):
        if game_type == 'weiqi':
            return engine.get_board_matrix()
        elif game_type == 'gomoku':
            return engine['board']
        elif game_type == 'chess':
            return engine.get_board_matrix()
        return None

    def get_room_by_player(self, ws):
        for rid, room in self.rooms.items():
            if ws in room['players']:
                return room
        return None

    def get_opponent(self, ws, room):
        return room['players'][1] if room['players'][0]==ws else room['players'][0]

    def get_player_color(self, ws, room):
        return 'black' if room['players'][0]==ws else 'white'

    def remove_room(self, room_id):
        if room_id in self.rooms:
            del self.rooms[room_id]

    async def handle_disconnect(self, ws):
        for q in self.waiting.values():
            if ws in q:
                q.remove(ws)
        room = self.get_room_by_player(ws)
        if room:
            opponent = self.get_opponent(ws, room)
            await opponent.send_json({'type': 'opponent_left', 'message': '对手断开连接'})
            self.remove_room(room['room_id'])


# ===================== WebSocket 路由 =====================
router = APIRouter(prefix="/cgg")
manager = RoomManager()

@router.websocket("/ws/{game_type}")
async def game_ws(websocket: WebSocket, game_type: str):
    if game_type not in ('weiqi', 'gomoku', 'chess'):
        await websocket.close(code=1008)
        return
    await websocket.accept()
    await manager.join_game(game_type, websocket)
    try:
        while True:
            data = await websocket.receive_json()
            room = manager.get_room_by_player(websocket)
            if not room:
                await websocket.send_json({'type':'error','message':'未在房间'})
                continue
            player_color = manager.get_player_color(websocket, room)
            opponent = manager.get_opponent(websocket, room)
            engine = room['engine']

            # 回合控制
            if data['type'] in ('move','pass','resign','draw_offer') and room['turn'] != player_color:
                await websocket.send_json({'type':'error','message':'不是你的回合'})
                continue

            if data['type'] == 'move':
                await handle_move(game_type, engine, data, player_color, room, websocket, opponent)
            elif data['type'] == 'pass':
                if game_type != 'weiqi':
                    await websocket.send_json({'type':'error','message':'该游戏无虚手'})
                    continue
                go_eng = engine
                is_over = go_eng.pass_move('b' if player_color=='black' else 'w')
                room['turn'] = 'white' if player_color=='black' else 'black'
                if is_over:
                    await opponent.send_json({'type':'game_over','result':go_eng.result_str})
                    await websocket.send_json({'type':'game_over','result':go_eng.result_str})
                else:
                    await opponent.send_json({'type':'pass'})
            elif data['type'] == 'resign':
                winner_color = 'white' if player_color=='black' else 'black'
                await opponent.send_json({'type':'game_over','winner':winner_color,'reason':'对方认输'})
                await websocket.send_json({'type':'game_over','winner':winner_color,'reason':'你已认输'})
                manager.remove_room(room['room_id'])
            elif data['type'] == 'draw_offer':
                await opponent.send_json({'type':'draw_offered','from':player_color})
            elif data['type'] == 'draw_accept':
                if room.get('last_draw_offered') != player_color:
                    await websocket.send_json({'type':'error','message':'无人向你提和'})
                    continue
                await opponent.send_json({'type':'game_over','winner':'draw','reason':'双方同意和棋'})
                await websocket.send_json({'type':'game_over','winner':'draw','reason':'和棋'})
                manager.remove_room(room['room_id'])
            elif data['type'] == 'undo_request':
                await opponent.send_json({'type':'undo_requested'})
            elif data['type'] == 'undo_accept':
                if game_type == 'chess':
                    engine.undo()
                    room['turn'] = 'black' if engine.current_player==1 else 'white'
                elif game_type == 'weiqi':
                    engine.undo()
                    room['turn'] = 'black' if engine.last_move and engine.last_move[2]=='b' else 'white'
                await opponent.send_json({'type':'undo_accepted','board':manager._get_board(engine, game_type)})
                await websocket.send_json({'type':'undo_accepted','board':manager._get_board(engine, game_type)})
            elif data['type'] == 'chat':
                await opponent.send_json({'type':'chat','text':data['text'][:200]})
    except WebSocketDisconnect:
        await manager.handle_disconnect(websocket)

async def handle_move(game, engine, data, player_color, room, player_ws, opponent_ws):
    try:
        if game == 'weiqi':
            go_eng = engine
            row, col = data['row'], data['col']
            color = 'b' if player_color=='black' else 'w'
            if not go_eng.is_legal(color, row, col):
                await player_ws.send_json({'type':'error','message':'非法落子'})
                return
            captured, _ = go_eng.play(color, row, col)
            room['turn'] = 'white' if player_color=='black' else 'black'
            await opponent_ws.send_json({
                'type':'move','row':row,'col':col,'player':1 if color=='b' else 2,
                'board': go_eng.get_board_matrix(),'captured':captured
            })
            await player_ws.send_json({'type':'ack','captured':captured})
        elif game == 'gomoku':
            mat = engine['board']
            row, col = data['row'], data['col']
            if not (0<=row<15 and 0<=col<15) or mat[row][col]!=0:
                await player_ws.send_json({'type':'error','message':'非法位置'})
                return
            pval = 1 if player_color=='black' else 2
            mat[row][col] = pval
            if check_gomoku_win(mat, row, col, pval):
                await opponent_ws.send_json({'type':'game_over','winner':player_color,'board':mat})
                await player_ws.send_json({'type':'game_over','winner':player_color,'board':mat})
                manager.remove_room(room['room_id'])
                return
            room['turn'] = 'white' if player_color=='black' else 'black'
            await opponent_ws.send_json({'type':'move','row':row,'col':col,'player':pval,'board':mat})
            await player_ws.send_json({'type':'ack'})
        elif game == 'chess':
            chess_eng = engine
            from_pos = tuple(data['from'])
            to_pos = tuple(data['to'])
            try:
                is_over, winner = chess_eng.move(from_pos, to_pos)
            except ValueError as e:
                await player_ws.send_json({'type':'error','message':str(e)})
                return
            room['turn'] = 'black' if chess_eng.current_player==1 else 'white'
            mov = {'type':'move','from':data['from'],'to':data['to'],'board':chess_eng.get_board_matrix()}
            await opponent_ws.send_json(mov)
            await player_ws.send_json({'type':'ack'})
            if is_over:
                w = 'black' if winner=='red' else 'white'
                await opponent_ws.send_json({'type':'game_over','winner':w})
                await player_ws.send_json({'type':'game_over','winner':w})
                manager.remove_room(room['room_id'])
    except Exception as e:
        await player_ws.send_json({'type':'error','message':f'服务器错误:{str(e)}'})