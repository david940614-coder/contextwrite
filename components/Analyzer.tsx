"use client";
import { useEffect, useMemo, useState } from "react";
import { analyzeText, applySuggestions, EXAMPLES, type Suggestion } from "@/lib/engine";

const CAT_LABEL: Record<Suggestion["category"], string> = {
  pronoun: "代名詞", "de-de-de": "的 / 得 / 地", zai: "在 / 再", zuo: "做 / 作",
};

export default function Analyzer() {
  const [text, setText] = useState(EXAMPLES[0].text);
  const [copied, setCopied] = useState(false);
  const [history, setHistory] = useState<string[]>([]);
  const suggestions = useMemo(() => analyzeText(text), [text]);
  const corrected = useMemo(() => applySuggestions(text, suggestions), [text, suggestions]);

  useEffect(() => { try { setHistory(JSON.parse(localStorage.getItem("cw-history") || "[]")); } catch {} }, []);
  const saveHistory = (t: string) => {
    const next = [t, ...history.filter((h) => h !== t)].slice(0, 5);
    setHistory(next); try { localStorage.setItem("cw-history", JSON.stringify(next)); } catch {}
  };
  const applyOne = (s: Suggestion) => { const next = applySuggestions(text, [s]); setText(next); };
  const applyAll = () => { setText(corrected); saveHistory(corrected); };

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
      <section className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-200 sm:p-6">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          {EXAMPLES.map((ex) => (
            <button key={ex.title} onClick={() => setText(ex.text)} className="rounded-full bg-indigo-50 px-3 py-1.5 text-sm font-medium text-indigo-700 transition hover:bg-indigo-100">範例：{ex.title}</button>
          ))}
          <span className="ml-auto text-sm text-slate-500">{text.length} 字 · {suggestions.length} 個建議</span>
        </div>
        <label htmlFor="cw-input" className="sr-only">輸入中文句子</label>
        <textarea id="cw-input" value={text} onChange={(e) => setText(e.target.value)} rows={8}
          placeholder="在這裡輸入或貼上中文句子，例如：我姐姐回來了，他看起來很累。"
          className="w-full resize-y rounded-2xl border border-slate-200 bg-slate-50 p-4 text-lg leading-8 outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-100" />
        {/* 標示預覽 */}
        <div className="mt-4 rounded-2xl bg-slate-50 p-4 leading-8 text-slate-800" aria-label="標示預覽">
          {text.split("").map((ch, i) => {
            const s = suggestions.find((x) => x.index === i);
            return s ? <mark key={i} title={`${s.original} → ${s.suggested}：${s.reason}`} className="rounded bg-amber-200 px-0.5 font-semibold text-amber-900">{ch}</mark> : <span key={i}>{ch}</span>;
          })}
          {!text && <span className="text-slate-400">輸入文字後，這裡會即時標示可能選錯的字。</span>}
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <button onClick={applyAll} disabled={!suggestions.length} className="rounded-xl bg-indigo-600 px-5 py-2.5 font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:bg-slate-300">全部修正 ({suggestions.length})</button>
          <button onClick={async () => { await navigator.clipboard.writeText(corrected); setCopied(true); setTimeout(() => setCopied(false), 1500); }} className="rounded-xl bg-white px-5 py-2.5 font-semibold text-slate-700 ring-1 ring-slate-300 transition hover:bg-slate-50">{copied ? "已複製 ✓" : "複製修正後文字"}</button>
          <button onClick={() => setText("")} className="rounded-xl px-4 py-2.5 font-medium text-slate-500 transition hover:bg-slate-100">清空</button>
        </div>
        {history.length > 0 && (
          <div className="mt-5 border-t border-slate-100 pt-4">
            <p className="mb-2 text-sm font-semibold text-slate-600">最近修正紀錄 (存在你的瀏覽器，不會上傳)</p>
            <ul className="space-y-1">{history.map((h, i) => <li key={i}><button onClick={() => setText(h)} className="w-full truncate rounded-lg px-2 py-1 text-left text-sm text-slate-600 hover:bg-slate-50">{h}</button></li>)}</ul>
          </div>
        )}
      </section>

      <aside className="space-y-3" aria-label="修正建議">
        <h2 className="text-lg font-bold text-slate-900">修正建議 {suggestions.length > 0 && <span className="text-indigo-600">{suggestions.length} 則</span>}</h2>
        {suggestions.length === 0 ? (
          <div className="rounded-3xl bg-emerald-50 p-5 text-emerald-800 ring-1 ring-emerald-100">
            <p className="font-semibold">目前沒有偵測到同音字問題</p>
            <p className="mt-1 text-sm leading-6">如果前後文沒有明確指涉 (例如只寫「他今天來了」)，引擎會選擇不猜測，避免亂改你的句子。</p>
          </div>
        ) : suggestions.map((s) => (
          <article key={s.id} className="rounded-3xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700">{CAT_LABEL[s.category]}</span>
              <span className="text-xs text-slate-500">信心 {Math.round(s.confidence * 100)}%</span>
              <span className="ml-auto text-lg"><s className="text-slate-400">{s.original}</s> → <strong className="text-indigo-700">{s.suggested}</strong></span>
            </div>
            <p className="mt-2 text-sm leading-6 text-slate-600">{s.reason}</p>
            <p className="mt-1 truncate text-xs text-slate-400">…{s.context}…</p>
            <button onClick={() => applyOne(s)} className="mt-3 w-full rounded-xl bg-indigo-600 py-2 text-sm font-semibold text-white transition hover:bg-indigo-500">套用這則建議</button>
          </article>
        ))}
        <div className="rounded-3xl bg-slate-900 p-5 text-slate-200">
          <p className="font-semibold text-white">怎麼判斷的？</p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-6">
            <li>代名詞：看同句指涉對象是女性、男性、動物/物品還是神明</li>
            <li>的/得/地：看句法位置 — 修飾名詞、動詞補語、狀語</li>
            <li>在/再：看後面接的是地點，還是重複/未來的動作</li>
          </ul>
        </div>
      </aside>
    </div>
  );
}
