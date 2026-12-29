# 🌐 NEON FORGE 一鍵免費上線教學（給不同網路的朋友直接點網址開黑）

本專案已整合為 **單一埠口（HTTP 網頁 + WebSocket 即時連線伺服器）**，只要把資料夾推上 GitHub 並連到免費的 Render.com，2 分鐘就能拿到永久公開的 `https://...onrender.com` 網址！

## 方式 A：免費永久公開網址（Render.com，支援 2–4 人好友房）
1. 將 `neon-forge-arena` 整個資料夾推上你的 GitHub Repository。
2. 前往 [Render.com](https://render.com) 登入 → 點選 **New + → Blueprint**。
3. 選擇你的 GitHub Repo，Render 會自動讀取根目錄的 `render.yaml`：
   - Build Command：`npm install && npm run build`
   - Start Command：`npm run server`
4. 部署完成後（約 1–2 分鐘），把網址（例如 `https://neon-forge-arena.onrender.com`）直接丟給朋友！
5. 在遊戲內點 **`好友房` → `建立房間` → `🔗 複製邀請連結`**，朋友點開連結就會自動帶入 4 位數房號開打。

## 方式 B：免上傳即時開通道（Cloudflare Quick Tunnel）
1. 先在本機啟動單埠伺服器：
   ```bash
   npm run build
   npm run server
   ```
2. 另開一個終端機執行：
   ```bash
   npx cloudflared tunnel --url http://127.0.0.1:3001
   ```
3. 複製產生的 `https://xxxx.trycloudflare.com` 網址直接傳給朋友即可連線對戰。
