"use client";

import { useContext } from "react";
import Link from "next/link";
import { LocaleContext } from "../lib/locale";
import { useStorageSource } from "../lib/storage";
import { useCompareEngine } from "../lib/compareEngine";
import { useTranslation } from "../hooks/useTranslation";

export default function Header({ onOpenHelp, onOpenModels }) {
  const { locale, setLocale } = useContext(LocaleContext);
  const { source, setSource, supabaseConfigured } = useStorageSource();
  const { engine, setEngine, model, providerId, setModel, models, modelOptions, available } = useCompareEngine();
  const { t } = useTranslation();
  const selectedKey = providerId && model ? `${providerId}::${model}` : model;

  return (
    <header className="bg-gradient-to-r from-blue-600 to-indigo-700 text-white shadow-lg">
      <div className="max-w-6xl mx-auto px-4 py-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
            <svg viewBox="0 0 24 24" className="w-6 h-6" fill="currentColor">
              <path d="M12 2L2 19h20L12 2zm0 4l6.5 11h-13L12 6z" />
            </svg>
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">{t("appTitle")}</h1>
            <p className="text-blue-100 text-sm">{t("appSubtitle")}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap justify-end">
          <button
            type="button"
            onClick={() => setSource("results")}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
              source === "results" ? "bg-white text-blue-700" : "bg-white/10 hover:bg-white/20"
            }`}
          >
            {t("sourceFiles")}
          </button>
          <button
            type="button"
            onClick={() => setSource("supabase")}
            disabled={!supabaseConfigured}
            title={supabaseConfigured ? t("sourceSupabase") : t("sourceUnavailable")}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
              source === "supabase" ? "bg-white text-blue-700" : "bg-white/10 hover:bg-white/20"
            } disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-white/10`}
          >
            {t("sourceSupabase")}
          </button>
          <button
            type="button"
            onClick={() => setEngine("hash")}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
              engine === "hash" ? "bg-white text-blue-700" : "bg-white/10 hover:bg-white/20"
            }`}
          >
            {t("engineHash")}
          </button>
          <button
            type="button"
            onClick={() => setEngine("llm")}
            disabled={!available}
            title={available ? t("engineModel") : t("engineUnavailable")}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
              engine === "llm" ? "bg-white text-blue-700" : "bg-white/10 hover:bg-white/20"
            } disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-white/10`}
          >
            {t("engineModel")}
          </button>
          <Link
            href="/webllm-test"
            title={t("engineWebllmHint")}
            className="px-3 py-1.5 rounded-lg text-sm font-medium bg-white/10 hover:bg-white/20 transition-all"
          >
            {t("engineWebllm")}
          </Link>
          {engine === "llm" && (modelOptions.length > 0 || models.length > 0) && (
            <select
              value={selectedKey}
              onChange={(event) => setModel(event.target.value)}
              aria-label={t("engineModel")}
              className="max-w-[16rem] rounded-lg bg-white px-2 py-1.5 text-sm font-medium text-blue-800"
            >
              {(modelOptions.length
                ? modelOptions
                : models.map((item) => ({ providerId: "", model: item, label: item }))
              ).map((item) => (
                <option key={`${item.providerId}::${item.model}`} value={item.providerId ? `${item.providerId}::${item.model}` : item.model}>
                  {item.label || item.model}
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={onOpenModels}
            className="px-3 py-1.5 rounded-lg text-sm font-medium bg-white/10 hover:bg-white/20 transition-all"
          >
            {t("modelsApi")}
          </button>
          <button
            type="button"
            onClick={onOpenHelp}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium bg-white/10 hover:bg-white/20 transition-all"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            {t("help")}
          </button>
          <button
            onClick={() => setLocale("ru")}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
              locale === "ru" ? "bg-white text-blue-700" : "bg-white/10 hover:bg-white/20"
            }`}
          >
            RU
          </button>
          <button
            onClick={() => setLocale("en")}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
              locale === "en" ? "bg-white text-blue-700" : "bg-white/10 hover:bg-white/20"
            }`}
          >
            EN
          </button>
        </div>
      </div>
    </header>
  );
}

