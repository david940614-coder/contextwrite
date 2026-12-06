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
  it("明天再約 (約是動詞)", () => { expect(has("明天我們在約個時間見面吧。", "在", "再")).toBe(true); });
  it("忙完再傳訊息 (雙字動詞詞組)", () => { expect(has("等忙完手邊的工作，在傳訊息給你。", "在", "再")).toBe(true); });
  it("明天再打電話", () => { expect(has("我明天在打電話給你。", "在", "再")).toBe(true); });
  it("再看一次 (重複動作)", () => { expect(has("這一段他在看一次。", "在", "再")).toBe(true); });
  it("在捷運站 (擴充地點)", () => { expect(has("我們約再捷運站出口碰面。", "再", "在")).toBe(true); });
  it("進行中不誤判：正在看書", () => { expect(analyzeText("他正在看書。")).toHaveLength(0); });
  it("進行中不誤判：現在在吃飯", () => { expect(analyzeText("她現在在吃飯。")).toHaveLength(0); });
  it("正確地點不誤判：在公司加班", () => { expect(analyzeText("我現在人還在公司加班。")).toHaveLength(0); });
  it("回歸：截圖原句只抓在約一處，其餘正確用法不誤報", () => {
    const t = "明天我們在約個時間見面吧，我現在人還在公司加班，等忙完手邊的工作，再傳訊息跟你確認地點，到時候我們就約在捷運站出口碰面。";
    const r = analyzeText(t);
    expect(r).toHaveLength(1);
    expect(r[0].original).toBe("在");
    expect(r[0].suggested).toBe("再");
    expect(r[0].index).toBe(4);
    expect(fix(t)).toContain("明天我們再約個時間");
  });
});

describe("做/作 與套用修正", () => {
  it("做業 -> 作業", () => { expect(fix("他今天的做業很多。")).toContain("作業"); });
  it("套用全部建議後得到修正文字", () => { expect(fix("我姐姐回來了，他慢慢的走回家。")).toBe("我姐姐回來了，她慢慢地走回家。"); });
  it("空字串回傳空陣列", () => { expect(analyzeText("")).toHaveLength(0); expect(analyzeText("   ")).toHaveLength(0); });
});
