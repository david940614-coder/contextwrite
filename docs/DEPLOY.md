# 部署方案 (Vercel，免費)

## 前置需求 (需要你本人操作的帳號授權，我無法代辦)
1. GitHub 帳號 — 放程式碼
2. Vercel 帳號 — 用 GitHub 登入即可，免費方案

## 步驟
```bash
# 1. 在專案目錄初始化 git 並推上 GitHub (repo 名稱建議 contextwrite)
git init && git add . && git commit -m "feat: ContextWrite MVP"
git branch -M main
git remote add origin https://github.com/<你的帳號>/contextwrite.git
git push -u origin main
```
2. 到 vercel.com → Add New → Project → 選 contextwrite repo → Framework 自動偵測 Next.js → Deploy
3. 不需設定任何環境變數 (MVP 無 API Key)
4. 完成後 Vercel 會給一個 `https://contextwrite-xxx.vercel.app` 網址；之後每次 push 都會自動重新部署

## 其他選項
- 本機正式模式：`npm run build && npm run start` (http://localhost:3000)
- 若學校伺服器只給靜態空間：本專案含 API Route，不適合純靜態匯出；請用 Vercel 或任何可跑 Node.js 的主機

## 上線前檢查清單
- [ ] `npm test` 全過
- [ ] `npm run build` 成功
- [ ] 手機版面輸入/按鈕正常
- [ ] 範例句四組都跑過一次
