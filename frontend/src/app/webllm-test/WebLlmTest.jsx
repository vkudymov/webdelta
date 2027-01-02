"use client";

import { useEffect, useRef, useState } from "react";
import {
  JSON_SCHEMA,
  JSON_SYSTEM,
  JSON_USER,
  WEBLLM_MODELS,
  WEBLLM_PACKAGE,
  resolveModelId,
  validateFilediffJson,
} from "../../lib/webllm/models";
import { formatBytes, probeWebGpu } from "../../lib/webllm/probe";

function formatMs(ms) {
  if (ms == null) return "—";
  if (ms < 1000) return `${Math.round(ms)} ms`;
  return `${(ms / 1000).toFixed(1)} s`;
}

export default function WebLlmTest() {
  const [gpu, setGpu] = useState(null);
  const [modelKey, setModelKey] = useState(WEBLLM_MODELS[0].key);
  const [progress, setProgress] = useState("");
  const [loadMs, setLoadMs] = useState(null);
  const [loadedId, setLoadedId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [gen, setGen] = useState(null);
  const engineRef = useRef(null);
  const workerRef = useRef(null);
  const selected = WEBLLM_MODELS.find((item) => item.key === modelKey) || WEBLLM_MODELS[0];
  const modelId = resolveModelId(selected, gpu?.shaderF16 !== false);

  useEffect(() => {
    let cancelled = false;
    probeWebGpu().then((result) => {
      if (!cancelled) setGpu(result);
    });
    return () => {
      cancelled = true;
      destroyEngine();
    };
  }, []);

  const destroyEngine = async () => {
    const engine = engineRef.current;
    engineRef.current = null;
    if (engine?.unload) {
      try {
        await engine.unload();
      } catch {
        // ignore
      }
    }
    if (workerRef.current) {
      workerRef.current.terminate();
      workerRef.current = null;
    }
    setLoadedId("");
  };

  const loadModel = async () => {
    if (!gpu?.available) return;
    const ok = window.confirm(
      `Скачать ${selected.label} (${selected.downloadHint}) в кеш браузера?\nМодель: ${modelId}\nНужно ~${selected.vramMbF16} МБ видеопамяти.`
    );
    if (!ok) return;
    setBusy(true);
    setError("");
    setGen(null);
    setProgress("Импорт @mlc-ai/web-llm…");
    const started = performance.now();
    try {
      await destroyEngine();
      const webllm = await import("@mlc-ai/web-llm");
      const worker = new Worker(new URL("../../lib/webllm/worker.js", import.meta.url), {
        type: "module",
      });
      workerRef.current = worker;
      const engine = await webllm.CreateWebWorkerMLCEngine(worker, modelId, {
        initProgressCallback: (report) => {
          const pct = report.progress != null ? ` ${Math.round(report.progress * 100)}%` : "";
          setProgress(`${report.text || "Загрузка"}${pct}`);
        },
      });
      engineRef.current = engine;
      setLoadMs(performance.now() - started);
      setLoadedId(modelId);
      setProgress("Модель готова.");
    } catch (err) {
      await destroyEngine();
      setError(String(err?.message || err));
      setProgress("");
    } finally {
      setBusy(false);
    }
  };

  const runJsonTest = async () => {
    const engine = engineRef.current;
    if (!engine) return;
    setBusy(true);
    setError("");
    setProgress("Генерация JSON…");
    const started = performance.now();
    try {
      const reply = await engine.chat.completions.create({
        messages: [
          { role: "system", content: JSON_SYSTEM },
          { role: "user", content: JSON_USER },
        ],
        temperature: 0,
        max_tokens: 256,
        extra_body: { enable_thinking: false },
        response_format: {
          type: "json_object",
          schema: JSON.stringify(JSON_SCHEMA),
        },
      });
      const elapsed = performance.now() - started;
      const text = reply.choices?.[0]?.message?.content || "";
      const usage = reply.usage || {};
      const completion = Number(usage.completion_tokens || 0);
      const tokensPerSec = elapsed > 0 ? (completion / (elapsed / 1000)).toFixed(2) : "—";
      setGen({
        elapsed,
        text,
        validation: validateFilediffJson(text),
        promptTokens: usage.prompt_tokens,
        completionTokens: usage.completion_tokens,
        extra: usage.extra || null,
        tokensPerSec,
      });
      setProgress("Генерация завершена.");
    } catch (err) {
      setError(String(err?.message || err));
    } finally {
      setBusy(false);
    }
  };

  const clearCache = async () => {
    setBusy(true);
    setError("");
    try {
      await destroyEngine();
      const webllm = await import("@mlc-ai/web-llm");
      if (typeof webllm.deleteModelAllInfoInCache === "function") {
        await webllm.deleteModelAllInfoInCache(modelId);
        setProgress(`Кеш модели ${modelId} удалён.`);
      } else {
        setProgress("API удаления кеша нет. Очистите данные сайта в браузере.");
      }
    } catch (err) {
      setError(String(err?.message || err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
        <div>
          <a href="/" className="text-sm text-blue-700 hover:underline">
            ← ВебДельта
          </a>
          <h1 className="text-2xl font-semibold mt-2">WebLLM — этап 0</h1>
          <p className="text-sm text-slate-600 mt-1">
            Тестовая страница. Основной интерфейс сверки не менялся. Пакет {WEBLLM_PACKAGE}, вывод в Web
            Worker. Модель качается в кеш браузера с Hugging Face / GitHub.
          </p>
        </div>

        <section className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2">
          <h2 className="font-medium">WebGPU</h2>
          {!gpu && <p className="text-sm text-slate-500">Проверяю адаптер…</p>}
          {gpu && !gpu.available && <p className="text-sm text-red-700">{gpu.reason}</p>}
          {gpu?.available && (
            <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
              <dt className="text-slate-500">shader-f16</dt>
              <dd>{gpu.shaderF16 ? "да" : "нет — будет q4f32"}</dd>
              <dt className="text-slate-500">vendor</dt>
              <dd>{gpu.vendor || gpu.description || "—"}</dd>
              <dt className="text-slate-500">architecture</dt>
              <dd>{gpu.architecture || "—"}</dd>
              <dt className="text-slate-500">device</dt>
              <dd>{gpu.device || "—"}</dd>
              <dt className="text-slate-500">maxBufferSize</dt>
              <dd>{formatBytes(gpu.limits.maxBufferSize)}</dd>
              <dt className="text-slate-500">maxStorageBufferBindingSize</dt>
              <dd>{formatBytes(gpu.limits.maxStorageBufferBindingSize)}</dd>
              <dt className="text-slate-500">maxComputeWorkgroupStorageSize</dt>
              <dd>{formatBytes(gpu.limits.maxComputeWorkgroupStorageSize)}</dd>
            </dl>
          )}
        </section>

        <section className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
          <h2 className="font-medium">Модель</h2>
          <select
            value={modelKey}
            onChange={(event) => setModelKey(event.target.value)}
            disabled={busy}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          >
            {WEBLLM_MODELS.map((item) => (
              <option key={item.key} value={item.key}>
                {item.label} ({item.downloadHint})
              </option>
            ))}
          </select>
          <p className="text-xs text-slate-500">Будет загружена: {modelId}</p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={loadModel}
              disabled={busy || !gpu?.available}
              className="px-3 py-2 rounded-xl text-sm font-medium bg-blue-600 text-white disabled:opacity-50"
            >
              Загрузить модель
            </button>
            <button
              type="button"
              onClick={runJsonTest}
              disabled={busy || !loadedId}
              className="px-3 py-2 rounded-xl text-sm font-medium bg-slate-900 text-white disabled:opacity-50"
            >
              JSON-тест на русском
            </button>
            <button
              type="button"
              onClick={clearCache}
              disabled={busy}
              className="px-3 py-2 rounded-xl text-sm font-medium bg-slate-100"
            >
              Удалить кеш модели
            </button>
          </div>
          {progress ? <p className="text-sm text-slate-700">{progress}</p> : null}
          {loadMs != null ? (
            <p className="text-sm text-slate-700">
              Время загрузки: {formatMs(loadMs)}. Активна: {loadedId || "нет"}
            </p>
          ) : null}
        </section>

        {gen && (
          <section className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2">
            <h2 className="font-medium">Результат генерации</h2>
            <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
              <dt className="text-slate-500">время</dt>
              <dd>{formatMs(gen.elapsed)}</dd>
              <dt className="text-slate-500">prompt tokens</dt>
              <dd>{gen.promptTokens ?? "—"}</dd>
              <dt className="text-slate-500">completion tokens</dt>
              <dd>{gen.completionTokens ?? "—"}</dd>
              <dt className="text-slate-500">скорость</dt>
              <dd>{gen.tokensPerSec} tok/s</dd>
              <dt className="text-slate-500">JSON</dt>
              <dd className={gen.validation.ok ? "text-green-700" : "text-red-700"}>{gen.validation.reason}</dd>
            </dl>
            <pre className="text-xs bg-slate-50 rounded-xl p-3 overflow-auto whitespace-pre-wrap">{gen.text}</pre>
          </section>
        )}

        {error ? <p className="text-sm text-red-700">{error}</p> : null}

        <section className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-sm space-y-2">
          <h2 className="font-medium">Как проверить на Windows portable</h2>
          <ol className="list-decimal pl-5 space-y-1">
            <li>Соберите portable на Windows: packaging/windows/build.ps1 (нужна эта ветка с /webllm-test).</li>
            <li>Запустите WebDelta.exe. Откроется http://127.0.0.1:ПОРТ/ — допишите webllm-test, например http://127.0.0.1:8765/webllm-test</li>
            <li>Нужен Chrome или Edge. Проверьте блок WebGPU: shader-f16, лимиты буфера.</li>
            <li>Выберите Qwen3 0.6B, нажмите «Загрузить модель». Нужен интернет (Hugging Face + GitHub). Дождитесь «Модель готова» и запишите время загрузки.</li>
            <li>Нажмите «JSON-тест на русском». Пришлите: WebGPU да/нет, shader-f16, vendor, время загрузки, tok/s, JSON валиден да/нет, текст ошибки если есть.</li>
          </ol>
          <p>
            Dev на Mac: python3 dev.py, затем{" "}
            <a className="text-blue-700 underline" href="/webllm-test">
              http://localhost:3000/webllm-test
            </a>
          </p>
        </section>
      </div>
    </main>
  );
}
