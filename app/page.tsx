import Analyzer from "@/components/Analyzer";

export default function Home() {
  return (
    <main className="mx-auto min-h-screen w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      <header className="mb-8 text-center sm:mb-10">
        <p className="mb-3 inline-block rounded-full bg-indigo-600/10 px-3 py-1 text-sm font-semibold text-indigo-700">中文語境輔助輸入 · MVP</p>
        <h1 className="text-4xl font-black tracking-tight text-slate-900 sm:text-5xl">Context<span className="text-indigo-600">Write</span></h1>
        <p className="mx-auto mt-3 max-w-2xl leading-7 text-slate-600">同音字不再靠猜。貼上句子，依前後文即時判斷「他 / 她 / 它」「的 / 得 / 地」「在 / 再」，每一則建議都附上白話理由，你決定要不要改。</p>
      </header>
      <Analyzer />
      <footer className="mt-10 text-center text-sm text-slate-400">ContextWrite MVP · 規則式語境引擎 · 文字只在你的瀏覽器/本機分析，不需帳號、不需 API Key</footer>
    </main>
  );
}
