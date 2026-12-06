import { describe, it, expect } from "vitest";
import { analyzeText, applySuggestions } from "./engine";

const fix = (t: string) => applySuggestions(t, analyzeText(t));
const has = (t: string, original: string, suggested: string) =>
  analyzeText(t).some((s) => s.original === original && s.suggested === suggested);

describe("他/她/它 代名詞", () => {
  it("姐姐 (女性) 應用她", () => { expect(has("我姐姐回來了，他看起來很累。", "他", "她")).toBe(true); });
  it("爸爸 (男性) 應用他", () => { expect(has("我爸爸回來了，她去開門了。", "她", "他")).toBe(true); });
  it("貓 (非人) 應用它", () => { expect(has("這隻貓很可愛，他正在睡覺。", "他", "它")).toBe(true); });
  it("手機 (物品) 應用它", () => { expect(has("我的手機壞了，她不能開機了。", "她", "它")).toBe(true); });
  it("正確用法不給建議", () => { expect(analyzeText("我姐姐回來了，她看起來很累。")).toHaveLength(0); });
  it("沒有明確指涉時不亂猜", () => { expect(analyzeText("他今天來了。")).toHaveLength(0); });
});

describe("的/得/地", () => {
  it("慢慢地走", () => { expect(has("他慢慢的走回家。", "的", "地")).toBe(true); });
  it("跑得很快", () => { expect(has("他跑的很快。", "的", "得")).toBe(true); });
  it("美麗的花", () => { expect(has("一朵美麗得花。", "得", "的")).toBe(true); });
  it("正確用法不給建議", () => { expect(analyzeText("他慢慢地走，跑得很快。")).toHaveLength(0); });
});

describe("在/再", () => {
  it("明天再見", () => { expect(has("我們明天在見。", "在", "再")).toBe(true); });
  it("再也不", () => { expect(has("我在也不想去了。", "在", "再")).toBe(true); });
  it("他在家 (地點)", () => { expect(has("他再家等我。", "再", "在")).toBe(true); });
  it("等一下再說", () => { expect(has("等一下在說吧。", "在", "再")).toBe(true); });
});

describe("做/作 與套用修正", () => {
  it("做業 -> 作業", () => { expect(fix("他今天的做業很多。")).toContain("作業"); });
  it("套用全部建議後得到修正文字", () => { expect(fix("我姐姐回來了，他慢慢的走回家。")).toBe("我姐姐回來了，她慢慢地走回家。"); });
  it("空字串回傳空陣列", () => { expect(analyzeText("")).toHaveLength(0); expect(analyzeText("   ")).toHaveLength(0); });
});
