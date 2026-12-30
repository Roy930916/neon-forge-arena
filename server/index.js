// server/index.js — Unified Single-Port HTTP (serves dist/) + WebSocket Authoritative 2-4P Friend Room Server

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import { validateBuild } from '../src/balance.js';
import { sanitizeAvatar } from '../src/avatar.js';
import { GameRoom } from './gameRoom.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.resolve(__dirname, '..', 'dist');
const PORT = Number(process.env.PORT) || 3001;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

const httpServer = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];
  let filePath = path.join(DIST_DIR, urlPath === '/' ? 'index.html' : urlPath);

  if (!filePath.startsWith(DIST_DIR)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(DIST_DIR, 'index.html');
  }

  if (!fs.existsSync(filePath)) {
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('NEON FORGE WebSocket Server running. Run "npm run build" first to serve web UI on this port.');
    return;
  }

  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, {
    'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
    'Cache-Control': 'no-cache, no-store, must-revalidate',
  });
  fs.createReadStream(filePath).pipe(res);
});

const wss = new WebSocketServer({ server: httpServer });
const rooms = new Map(); // 4-digit roomCode -> GameRoom

function generateRoomCode() {
  for (let tries = 0; tries < 500; tries++) {
    const code = String(Math.floor(1000 + Math.random() * 9000));
    if (!rooms.has(code)) return code;
  }
  return String(Date.now()).slice(-4);
}

function send(ws, data) {
  if (ws.readyState === 1) {
    ws.send(JSON.stringify(data));
  }
}

wss.on('connection', (ws) => {
  let activeRoom = null;
  let activePlayerId = null;

  const detachCurrentRoom = () => {
    if (activeRoom && activePlayerId) {
      activeRoom.removePeer(activePlayerId);
      activeRoom = null;
      activePlayerId = null;
    }
  };

  ws.on('message', (raw) => {
    let msg;
    try {
      msg = JSON.parse(String(raw));
    } catch {
      send(ws, { type: 'error', message: '封包格式無效。' });
      return;
    }

    if (!msg || typeof msg.type !== 'string') return;

    if (msg.type === 'create_room') {
      detachCurrentRoom();
      const maxPlayers = Math.max(2, Math.min(4, Number(msg.roomOptions?.maxPlayers) || 2));
      const opts = {
        randomBox: Boolean(msg.roomOptions?.randomBox),
        urfMode: Boolean(msg.roomOptions?.urfMode),
        noSummon: Boolean(msg.roomOptions?.noSummon),
        objective: msg.roomOptions?.objective === 'koth' ? 'koth' : 'deathmatch',
        maxPlayers,
        mapId: typeof msg.roomOptions?.mapId === 'string' ? msg.roomOptions.mapId : 'arena',
      };
      const check = validateBuild(msg.build);
      if (!check.valid) {
        send(ws, { type: 'error', message: `建房遭拒（配點不合法）：${check.reason}` });
        return;
      }
      if (opts.noSummon && !opts.randomBox && check.build.skills.some((s) => s.type === 'summon')) {
        send(ws, { type: 'error', message: '建房遭拒：本房已啟用「禁召喚純對決」，請先移除召喚類技能！' });
        return;
      }

      const roomCode = generateRoomCode();
      const hostBuild = { ...check.build, avatar: sanitizeAvatar(msg.build?.avatar) };
      const room = new GameRoom(
        roomCode,
        { ws, build: hostBuild, rematchReady: false },
        (code) => rooms.delete(code),
        opts
      );
      rooms.set(roomCode, room);
      activeRoom = room;
      activePlayerId = 'p1';

      send(ws, {
        type: 'room_created',
        roomCode,
        playerId: 'p1',
        maxPlayers: opts.maxPlayers,
        roomOptions: opts,
        roster: room.getLobbyRoster(),
      });
    } else if (msg.type === 'join_room') {
      detachCurrentRoom();
      const code = String(msg.roomCode || '').trim();
      if (!/^\d{4}$/.test(code)) {
        send(ws, { type: 'error', message: '請輸入正確的 4 位數房號。' });
        return;
      }

      const room = rooms.get(code);
      if (!room) {
        send(ws, { type: 'error', message: `找不到房號 ${code}，請確認房號是否正確。` });
        return;
      }
      if (room.isFull()) {
        send(ws, { type: 'error', message: `房間 ${code} 人數已滿（${room.maxPlayers}人房）。` });
        return;
      }
      if (room.inProgress()) {
        send(ws, { type: 'error', message: `房間 ${code} 已經開戰中，請等待下一場或另開新房。` });
        return;
      }

      const check = validateBuild(msg.build);
      if (!check.valid) {
        send(ws, { type: 'error', message: `加入遭拒（配點不合法）：${check.reason}` });
        return;
      }
      if (room.roomOptions?.noSummon && !room.roomOptions?.randomBox && check.build.skills.some((s) => s.type === 'summon')) {
        send(ws, { type: 'error', message: `加入遭拒：房間 ${code} 為「禁召喚純對決」，請先移除召喚類技能！` });
        return;
      }

      const guestBuild = { ...check.build, avatar: sanitizeAvatar(msg.build?.avatar) };
      const assignedId = room.addGuest({ ws, build: guestBuild, rematchReady: false });
      if (!assignedId) {
        send(ws, { type: 'error', message: `房間 ${code} 無法加入。` });
        return;
      }

      activeRoom = room;
      activePlayerId = assignedId;
      send(ws, {
        type: 'room_joined',
        roomCode: code,
        playerId: assignedId,
        playerCount: room.peers.size,
        maxPlayers: room.maxPlayers,
        roster: room.getLobbyRoster(),
      });
      room.checkAutoStart();
    } else if (msg.type === 'start_now') {
      if (activeRoom && activePlayerId === 'p1') {
        activeRoom.forceStartByHost();
      }
    } else if (msg.type === 'input') {
      if (activeRoom && activePlayerId) activeRoom.handleInput(activePlayerId, msg);
    } else if (msg.type === 'cast') {
      if (activeRoom && activePlayerId) activeRoom.handleCast(activePlayerId, msg);
    } else if (msg.type === 'melee_hold') {
      if (activeRoom && activePlayerId) activeRoom.handleMeleeHold(activePlayerId, msg);
    } else if (msg.type === 'melee_release') {
      if (activeRoom && activePlayerId) activeRoom.handleMeleeRelease(activePlayerId, msg);
    } else if (msg.type === 'cast_ult') {
      if (activeRoom && activePlayerId) activeRoom.handleCastUlt(activePlayerId, msg);
    } else if (msg.type === 'rematch') {
      if (activeRoom && activePlayerId) activeRoom.handleRematch(activePlayerId);
    } else if (msg.type === 'leave_room') {
      detachCurrentRoom();
    }
  });

  ws.on('close', () => {
    detachCurrentRoom();
  });
});

httpServer.listen(PORT, '0.0.0.0', () => {
  console.log(`[NEON FORGE] Unified HTTP + WebSocket Server listening on http://127.0.0.1:${PORT} (ws://127.0.0.1:${PORT})`);
});
