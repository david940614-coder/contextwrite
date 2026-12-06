# ContextWrite — 中文語境輔助輸入工具

依前後文判斷中文同音字，解決「他 / 她 / 它」等選錯字問題。
貼上句子 → 即時標示可疑字 → 附白話理由的修正建議 → 一鍵套用/複製。

![stack](https://img.shields.io/badge/Next.js-14-black) ![ts](https://img.shields.io/badge/TypeScript-5-blue) ![test](https://img.shields.io/badge/tests-Vitest-green)

## 功能
- **代名詞**：依指涉對象 (女性/男性/動物・物品/神明) 判斷 他/她/它/祂
- **的/得/地**：依句法位置 (修飾名詞/動詞補語/狀語) 判斷
- **在/再**：地點・進行中 vs 重複・未來；**做/作**：固定詞 (作業/工作/作品/作家)
- 標示預覽、建議卡 (理由+信心%)、單則/全部套用、複製修正結果、範例句、最近紀錄 (localStorage)
- REST API：`POST /api/analyze`
- 沒有明確線索時**不亂猜** (例如只寫「他今天來了」不會給建議)

## 快速開始
需求：Node.js 18.18+ (建議 20+)

```bash
npm install     # 安裝依賴
npm run dev     # 開發模式 → http://localhost:3000
```

其他指令：
```bash
npm test        # 單元測試 (Vitest)
npm run build   # 正式版建置
npm run start   # 以正式模式啟動 (需先 build)
```

## API 範例
```bash
curl -X POST http://localhost:3000/api/analyze \
  -H "Content-Type: application/json" \
  -d '{"text":"我姐姐回來了，他慢慢的走回家。"}'
# → { "suggestions": [...], "correctedText": "我姐姐回來了，她慢慢地走回家。" }
```

## 專案結構
```
app/                頁面與 API Route (layout.tsx / page.tsx / api/analyze/route.ts)
components/         Analyzer.tsx — 輸入、標示預覽、建議卡
lib/                engine.ts — 核心語境引擎；engine.test.ts — 單元測試
docs/               ARCHITECTURE.md (架構/選型/MVP)；DEPLOY.md (Vercel 部署)
```

## 測試方式
- 自動：`npm test` — 17 個案例涵蓋四組同音字、正確句不誤報、無指涉不亂猜、套用修正
- 手動：開啟首頁，依序點四組「範例」按鈕，確認標示與建議；再貼上正確句子確認顯示綠色無建議狀態

## 部署
見 [docs/DEPLOY.md](docs/DEPLOY.md) — GitHub + Vercel 免費部署，不需環境變數。

## 已知限制 / 下一步
- 規則式引擎：複雜指涉 (跨句、多人物) 可能漏報；目前策略是寧可漏報、不要誤改
- 下一步候選：接 LLM 做第二層語意判斷 (介面已預留在 API Route)、瀏覽器擴充套件、使用者自訂詞表

## 技術選型理由
見 [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)。
