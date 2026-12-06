/**
 * ContextWrite 核心語境引擎 (MVP - 規則式)
 * ------------------------------------------------------------------
 * 為什麼用規則式而不用 LLM 當 MVP？
 * 1. 免費、無 API Key、無延遲、可離線、可解釋 (每條建議都有原因)
 * 2. 同音字錯誤高度模式化：指涉對象 (人/女性/男性/物) 與句法位置
 *    (的/得/地、在/再) 都能用「前後文線索 + 詞表」可靠判斷多數常見情境
 * 3. 介面已抽象成 analyzeText(text) -> Suggestion[]，未來要接 LLM
 *    只需在 app/api/analyze/route.ts 換實作，前端不用改。
 *
 * 誠實限制：規則式無法處理所有語意歧異 (例如沒有明確指涉對象的「他」)。
 * 這種情況引擎選擇「不給建議」，避免亂改 — 寧可漏報，不要誤改。
 */

export type Category = "pronoun" | "de-de-de" | "zai" | "zuo";

export interface Suggestion {
  id: string;
  /** 在原文中的字元位置 (0-based) */
  index: number;
  original: string;
  suggested: string;
  alternatives: string[];
  category: Category;
  /** 0~1，UI 會顯示為百分比 */
  confidence: number;
  /** 白話解釋，給使用者看懂為什麼 */
  reason: string;
  context: string;
}

const FEMALE = ["姐姐","姊姊","妹妹","媽媽","母親","奶奶","外婆","阿姨","姑姑","嫂嫂","太太","妻子","女友","女朋友","女兒","小姐","公主","女王","女演員","女老師","女同學","女生","女孩","女人","婆婆"];
const MALE = ["爸爸","父親","哥哥","弟弟","爺爺","外公","叔叔","伯伯","先生","丈夫","男友","男朋友","兒子","王子","國王","男演員","男老師","男同學","男生","男孩","男人"];
const NONHUMAN = ["貓","狗","鳥","兔子","魚","汽車","車子","這本書","書本","電腦","手機","房子","機器","東西","物品","桌子","椅子","蛋糕","禮物","寵物","動物","植物","這朵花","小狗","小貓"];
const DEITY = ["上帝","神明","佛祖","菩薩","耶穌","真主"];

const VERBS = new Set("跑走讀寫看聽說唱跳做吃喝睡買賣來去玩學想站坐開關畫騎飛游笑哭叫問答約傳打寄送訂回給找請幫帶付試查講談聊碰洗改換補簽收逛".split(""));
const VERB_PHRASES = ["學習","讀書","工作","唱歌","跳舞","畫畫","說話","走路","跑步","游泳","開車","檢查","休息"];
/** 在/再 專用：常見的雙字以上動詞詞組 (單字表涵蓋不到的) */
const ZAI_VERB_PHRASES = ["見面","碰面","傳訊息","發訊息","回訊息","打電話","聯絡","確認","討論","處理","回覆","回家","出門","吃飯","報名","繳費","訂票","取貨","寄信","談事情","約時間","加班"];
const COMPLEMENTS = new Set("快慢好多累早晚高低遠近對錯".split(""));
const COMPLEMENT_PHRASES = ["清楚","高興","認真","漂亮","流利","完整"];
const ADVERBIALS = ["慢慢","靜靜","認真","努力","小心","大聲","仔細","高興","開心","安靜","輕輕","快快","漸漸","默默"];
const NOUNS = new Set("花書人東西地方顏色聲音樣子時候問題答案家車貓狗禮物蛋糕衣服照片故事想法方法".split(""));
const NOUN_PHRASES = ["東西","地方","顏色","聲音","故事","問題","答案","禮物","蛋糕","衣服","照片"];
const LOCATIONS = ["家","學校","公司","台北","臺北","台灣","臺灣","房間","教室","辦公室","這裡","那裡","外面","裡面","醫院","餐廳","圖書館","捷運站","車站","火車站","高鐵站","公車站","機場","超市","市場","公園","門口","出口","樓下","樓上","銀行","郵局","便利商店","百貨公司","電影院","店裡","客廳","廚房","臥室","書房","陽台","停車場","廣場","操場","球場","體育館","博物館","海邊","路邊","山上","車上","社區","圖書館"];

function snippet(text: string, i: number) {
  return text.slice(Math.max(0, i - 6), Math.min(text.length, i + 7));
}

/** 取得 i 所在句子 (以 。！？；換行 切分) 的 [start, end) */
function sentenceRange(text: string, i: number): [number, number] {
  const seps = "。！？；\n";
  let s = 0, e = text.length;
  for (let k = i - 1; k >= 0; k--) if (seps.includes(text[k])) { s = k + 1; break; }
  for (let k = i; k < text.length; k++) if (seps.includes(text[k])) { e = k; break; }
  return [s, e];
}

function push(list: Suggestion[], text: string, index: number, suggested: string, alternatives: string[], category: Category, confidence: number, reason: string) {
  const original = text[index];
  if (!original || original === suggested) return;
  list.push({ id: `${category}-${index}-${suggested}`, index, original, suggested, alternatives, category, confidence, reason, context: snippet(text, index) });
}

/* ---------------- 他 / 她 / 它 / 祂 ---------------- */
function checkPronouns(text: string, out: Suggestion[]) {
  const groups: { words: string[]; pronoun: string; label: string }[] = [
    { words: DEITY, pronoun: "祂", label: "神明" },
    { words: FEMALE, pronoun: "她", label: "女性" },
    { words: MALE, pronoun: "他", label: "男性" },
    { words: NONHUMAN, pronoun: "它", label: "動物或物品 (非人)" },
  ];
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (!"他她它祂".includes(ch)) continue;
    const [s, e] = sentenceRange(text, i);
    const sentence = text.slice(s, e);
    // 找同句中距離此代名詞最近的指涉詞
    let best: { pronoun: string; label: string; word: string; dist: number } | null = null;
    for (const g of groups) {
      for (const w of g.words) {
        let from = 0;
        while (true) {
          const idx = sentence.indexOf(w, from);
          if (idx === -1) break;
          const globalIdx = s + idx;
          const dist = Math.abs(globalIdx - i);
          if (globalIdx !== i && (!best || dist < best.dist)) best = { pronoun: g.pronoun, label: g.label, word: w, dist };
          from = idx + w.length;
        }
      }
    }
    if (!best) continue; // 沒有明確指涉 -> 不亂猜
    const b = best as { pronoun: string; label: string; word: string; dist: number };
    if (b.pronoun === ch) continue;
    const conf = b.dist <= 6 ? 0.92 : b.dist <= 12 ? 0.84 : 0.72;
    push(out, text, i, b.pronoun, ["他", "她", "它", "祂"].filter((x) => x !== b.pronoun), "pronoun", conf,
      `前後文指涉的是「${b.word}」(${b.label})，所以這裡應該用「${b.pronoun}」，不是「${ch}」。`);
  }
}

/* ---------------- 的 / 得 / 地 ---------------- */
function checkDe(text: string, out: Suggestion[]) {
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (!"的得地".includes(ch)) continue;
    const prev = text[i - 1] ?? "";
    const next = text[i + 1] ?? "";
    const prev2 = text.slice(Math.max(0, i - 2), i);
    const next2 = text.slice(i + 1, i + 3);

    // 1) 狀語 + 地 + 動詞：慢慢地走、認真地學習
    const isAdverbialVerb = ADVERBIALS.includes(prev2) && (VERBS.has(next) || VERB_PHRASES.includes(next2));
    if (isAdverbialVerb) {
      push(out, text, i, "地", ["的", "得"], "de-de-de", 0.9,
        `「${prev2}」是修飾動詞「${next2 || next}」的狀語，狀語後面要用「地」。`);
      continue;
    }
    // 2) 動詞 + 得 + 補語：跑得快、說得清楚
    const isVerbComplement = VERBS.has(prev) && (COMPLEMENTS.has(next) || COMPLEMENT_PHRASES.includes(next2) || ((next === "很" || next === "太") && COMPLEMENTS.has(text[i + 2] ?? "")));
    if (isVerbComplement) {
      push(out, text, i, "得", ["的", "地"], "de-de-de", 0.9,
        `「${prev}」是動詞，後面接補語「${next2 || next}」說明程度/結果，要用「得」。`);
      continue;
    }
    // 3) 修飾語 + 的 + 名詞：美麗的花、我的書
    const isModifierNoun = NOUNS.has(next) || NOUN_PHRASES.includes(next2);
    if (isModifierNoun && !isVerbComplement) {
      push(out, text, i, "的", ["得", "地"], "de-de-de", 0.82,
        `後面接的是名詞「${next2 || next}」，修飾名詞要用「的」。`);
      continue;
    }
  }
}

/* ---------------- 在 / 再 ---------------- */
function checkZai(text: string, out: Suggestion[]) {
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (!"在再".includes(ch)) continue;
    const next = text[i + 1] ?? "";
    const next2 = text.slice(i + 1, i + 3);
    const [s] = sentenceRange(text, i);
    const before = text.slice(s, i);

    // 固定詞：再見、再也、再次、再來
    if (["見", "也", "次"].includes(next) || next2 === "來一") {
      push(out, text, i, "再", ["在"], "zai", 0.93,
        `「再${next}」是固定用法，表示重複/未來，「再」不是「在」。`);
      continue;
    }
    // 在 + 地點：在家、在學校、在捷運站；正在...
    if (LOCATIONS.some((loc) => text.startsWith(loc, i + 1)) || next === "正") {
      push(out, text, i, "在", ["再"], "zai", 0.88,
        `後面接的是地點或「正在」，表示所在/進行中，要用「在」。`);
      continue;
    }
    // 以下規則只處理「後面接動詞」的情況
    const verbPhrase = ZAI_VERB_PHRASES.find((p) => text.startsWith(p, i + 1));
    const isVerb = VERBS.has(next) || !!verbPhrase;
    if (!isVerb) continue;
    const prev = text[i - 1] ?? "";
    // 目前所在子句 (以逗號切分)，用來判斷進行中語境，避免誤改「正在/現在在…」
    const clauseBefore = before.split(/[，,、]/).pop() ?? "";
    const isProgressive = prev === "正" || /(正在|現在|目前|還)/.test(clauseBefore);
    // 未來/重複語境 + 再 + 動詞：明天再來、等一下再說、下次再去、忙完再傳
    const hasFuture = /(明天|後天|等一下|待會|稍後|稍等|之後|以後|下次|下回|晚點|晚一點|改天|到時候|下週|下個月|忙完|做完|吃完|下班|放學)/.test(before)
      || /(先|等[^，。！？；]{0,12}完)/.test(before);
    if (hasFuture && !isProgressive) {
      push(out, text, i, "再", ["在"], "zai", 0.85,
        `前文有時間/順序線索 (明天/等…完/之後…)，表示「之後再做」，要用「再」。`);
      continue;
    }
    // 動詞 + 一次/一下/一遍：表示重複動作，要用「再」(再看一次、再試一下)
    if (/(一次|一下|一遍|一回)/.test(text.slice(i + 2, i + 5)) && !isProgressive) {
      push(out, text, i, "再", ["在"], "zai", 0.86,
        `後面接「一次/一下」，表示重複做這個動作，要用「再」。`);
      continue;
    }
    // 固定搭配：在約個時間/約時間 -> 再約 (邀約是之後的安排，不是正在進行)
    if ((text.startsWith("約個", i + 1) || text.startsWith("約時間", i + 1)) && !isProgressive) {
      push(out, text, i, "再", ["在"], "zai", 0.82,
        `「再約時間」表示之後再安排見面時間，要用「再」。`);
      continue;
    }
  }
}

/* ---------------- 做 / 作 (固定詞) ---------------- */
const ZUO_FIXES: Record<string, string> = { "做業": "作業", "工做": "工作", "做品": "作品", "做家": "作家" };
function checkZuo(text: string, out: Suggestion[]) {
  for (const [wrong, right] of Object.entries(ZUO_FIXES)) {
    let from = 0;
    while (true) {
      const idx = text.indexOf(wrong, from);
      if (idx === -1) break;
      // wrong 與 right 只差第一或第二字，逐字比對找出要改的位置
      for (let k = 0; k < wrong.length; k++) {
        if (wrong[k] !== right[k]) {
          push(out, text, idx + k, right[k], [wrong[k]], "zuo", 0.9,
            `「${right}」是固定詞彙，不能寫成「${wrong}」。`);
        }
      }
      from = idx + wrong.length;
    }
  }
}

export function analyzeText(text: string): Suggestion[] {
  if (!text?.trim()) return [];
  const out: Suggestion[] = [];
  checkPronouns(text, out);
  checkDe(text, out);
  checkZai(text, out);
  checkZuo(text, out);
  // 同一位置只保留信心最高的一條，避免重複建議
  const byIndex = new Map<number, Suggestion>();
  for (const s of out) {
    const old = byIndex.get(s.index);
    if (!old || s.confidence > old.confidence) byIndex.set(s.index, s);
  }
  return [...byIndex.values()].sort((a, b) => a.index - b.index);
}

/** 套用全部 (或指定) 建議，回傳修正後文字 */
export function applySuggestions(text: string, suggestions: Suggestion[]): string {
  const chars = text.split("");
  for (const s of [...suggestions].sort((a, b) => b.index - a.index)) {
    if (chars[s.index] === s.original) chars[s.index] = s.suggested;
  }
  return chars.join("");
}

export const EXAMPLES: { title: string; text: string }[] = [
  { title: "他 / 她 / 它", text: "我姐姐回來了，他看起來很累。這隻貓很可愛，他正在睡覺。我爸爸也回來了，她去開門了。" },
  { title: "的 / 得 / 地", text: "他慢慢的走回家，今天跑的很快，手裡拿著一朵美麗得花。" },
  { title: "在 / 再", text: "我們明天在見，我在也不想遲到了。他再家等我，等一下在說吧。" },
  { title: "綜合練習", text: "我爸爸做的做業很多，她每天都認真的檢查，做完還會再看一次。" },
];
