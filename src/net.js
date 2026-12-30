// net.js — Browser WebSocket Client for Server-Authoritative 1v1 Friend Rooms

export class NetClient {
  constructor() {
    this.ws = null;
    this.roomCode = null;
    this.playerId = null;
    this.handlers = {
      onRoomCreated: null,
      onRoomJoined: null,
      onRoomUpdate: null,
      onMatchStart: null,
      onState: null,
      onMatchOver: null,
      onOpponentLeft: null,
      onRematchStatus: null,
      onError: null,
      onClose: null,
    };
  }

  getServerUrl() {
    if (import.meta.env?.VITE_WS_URL) {
      return import.meta.env.VITE_WS_URL;
    }
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    // In local Vite dev mode (5173), talk to local Node WS server on 3001;
    // when served from unified Node server / Tunnel / Render, use same origin & port!
    if (window.location.port === '5173') {
      const host = window.location.hostname || '127.0.0.1';
      return `${proto}//${host}:3001`;
    }
    return `${proto}//${window.location.host}`;
  }

  connect() {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      return Promise.resolve();
    }
    this.disconnect();
    return new Promise((resolve, reject) => {
      try {
        const ws = new WebSocket(this.getServerUrl());
        this.ws = ws;
        let settled = false;

        ws.addEventListener('open', () => {
          settled = true;
          resolve();
        });

        ws.addEventListener('error', () => {
          if (!settled) {
            settled = true;
            reject(new Error('無法連線至 WebSocket 伺服器（請確認已啟動 npm run server，Port 3001）。'));
          }
        });

        ws.addEventListener('close', () => {
          if (this.ws === ws) this.ws = null;
          this.handlers.onClose?.();
        });

        ws.addEventListener('message', (ev) => {
          let msg;
          try {
            msg = JSON.parse(ev.data);
          } catch {
            return;
          }
          if (msg.type === 'room_created') {
            this.roomCode = msg.roomCode;
            this.playerId = msg.playerId;
            this.handlers.onRoomCreated?.(msg);
          } else if (msg.type === 'room_joined') {
            this.roomCode = msg.roomCode;
            this.playerId = msg.playerId;
            this.handlers.onRoomJoined?.(msg);
          } else if (msg.type === 'room_update') {
            this.handlers.onRoomUpdate?.(msg);
          } else if (msg.type === 'match_start') {
            this.handlers.onMatchStart?.(msg);
          } else if (msg.type === 'state') {
            this.handlers.onState?.(msg);
          } else if (msg.type === 'match_over') {
            this.handlers.onMatchOver?.(msg);
          } else if (msg.type === 'opponent_left') {
            this.handlers.onOpponentLeft?.(msg);
          } else if (msg.type === 'rematch_status') {
            this.handlers.onRematchStatus?.(msg);
          } else if (msg.type === 'error') {
            this.handlers.onError?.(msg.message || '伺服器拒絕請求。');
          }
        });
      } catch (err) {
        reject(err);
      }
    });
  }

  send(obj) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(obj));
    }
  }

  async createRoom(build, roomOptions = {}) {
    await this.connect();
    this.send({ type: 'create_room', build, roomOptions });
  }

  async joinRoom(roomCode, build) {
    await this.connect();
    this.send({ type: 'join_room', roomCode, build });
  }

  sendInput(moveX, moveY, aimX, aimY) {
    this.send({ type: 'input', moveX, moveY, aimX, aimY });
  }

  sendCast(slot, tx, ty) {
    this.send({ type: 'cast', slot, tx, ty });
  }

  sendMeleeHold(slot, tx, ty) {
    this.send({ type: 'melee_hold', slot, tx, ty });
  }

  sendMeleeRelease(slot, tx, ty) {
    this.send({ type: 'melee_release', slot, tx, ty });
  }

  sendCastUlt(tx, ty) {
    this.send({ type: 'cast_ult', tx, ty });
  }

  requestStartNow() {
    this.send({ type: 'start_now' });
  }

  requestRematch() {
    this.send({ type: 'rematch' });
  }

  leaveRoom() {
    this.send({ type: 'leave_room' });
    this.roomCode = null;
    this.playerId = null;
  }

  disconnect() {
    if (this.ws) {
      try {
        this.ws.close();
      } catch {}
      this.ws = null;
    }
    this.roomCode = null;
    this.playerId = null;
  }
}

export const net = new NetClient();
