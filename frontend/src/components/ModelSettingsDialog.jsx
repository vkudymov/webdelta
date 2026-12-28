"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { apiFetch } from "../lib/api";
import { useTranslation } from "../hooks/useTranslation";

const EMPTY_FORM = {
  name: "",
  provider: "openai",
  baseUrl: "http://127.0.0.1:1234/v1",
  apiKey: "",
  gigachatScope: "GIGACHAT_API_PERS",
  gigachatClientId: "",
  yandexFolderId: "",
};

function optionKey(providerId, model) {
  return `${providerId}::${model}`;
}

export default function ModelSettingsDialog({ onClose, onChanged }) {
  const { t } = useTranslation();
  const [providers, setProviders] = useState([]);
  const [activeProviderId, setActiveProviderId] = useState("");
  const [activeModel, setActiveModel] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const [form, setForm] = useState(EMPTY_FORM);
  const [newModel, setNewModel] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const selected = useMemo(
    () => providers.find((item) => item.id === selectedId) || null,
    [providers, selectedId]
  );

  const applyCatalog = (data, preferredId) => {
    const list = Array.isArray(data.providers) ? data.providers : [];
    setProviders(list);
    setActiveProviderId(data.activeProviderId || "");
    setActiveModel(data.activeModel || "");
    const wanted = preferredId || selectedId || data.activeProviderId;
    const nextId = list.some((item) => item.id === wanted) ? wanted : list[0]?.id || "";
    setSelectedId(nextId);
    const current = list.find((item) => item.id === nextId);
    if (current) {
      setForm({
        name: current.name || "",
        provider: current.provider || "openai",
        baseUrl: current.baseUrl || "",
        apiKey: "",
        gigachatScope: current.gigachatScope || "GIGACHAT_API_PERS",
        gigachatClientId: current.gigachatClientId || "",
        yandexFolderId: current.yandexFolderId || "",
      });
    }
  };

  const load = async (preferredId) => {
    const { res, data } = await apiFetch("/api/filediff/providers");
    if (!res.ok) throw new Error(data.error || t("networkError"));
    applyCatalog(data, preferredId);
  };

  useEffect(() => {
    load().catch((err) => setError(err.message));
    const onKey = (event) => {
      if (event.key === "Escape") onClose();
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  useEffect(() => {
    if (!selected) return;
    setForm({
      name: selected.name || "",
      provider: selected.provider || "openai",
      baseUrl: selected.baseUrl || "",
      apiKey: "",
      gigachatScope: selected.gigachatScope || "GIGACHAT_API_PERS",
      gigachatClientId: selected.gigachatClientId || "",
      yandexFolderId: selected.yandexFolderId || "",
    });
    setNewModel("");
    setError("");
  }, [selectedId]);

  const run = async (fn) => {
    setBusy(true);
    setError("");
    try {
      const preferredId = await fn();
      await load(preferredId);
      if (onChanged) await onChanged();
    } catch (err) {
      setError(err.message || t("networkError"));
    } finally {
      setBusy(false);
    }
  };

  const saveSelected = () =>
    run(async () => {
      if (!selected) return;
      const { res, data } = await apiFetch(`/api/filediff/providers/${selected.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!res.ok) throw new Error(data.error || t("networkError"));
    });

  const addProvider = () =>
    run(async () => {
      const { res, data } = await apiFetch("/api/filediff/providers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...EMPTY_FORM,
          name: t("modelsNewApi"),
          provider: "openai",
        }),
      });
      if (!res.ok) throw new Error(data.error || t("networkError"));
      return data.id;
    });

  const removeProvider = () =>
    run(async () => {
      if (!selected) return;
      const { res, data } = await apiFetch(`/api/filediff/providers/${selected.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error(data.error || t("networkError"));
    });

  const refreshModels = () =>
    run(async () => {
      if (!selected) return;
      const { res, data } = await apiFetch(`/api/filediff/providers/${selected.id}/refresh`, { method: "POST" });
      if (!res.ok) throw new Error(data.error || t("networkError"));
    });

  const addModelName = () =>
    run(async () => {
      if (!selected || !newModel.trim()) return;
      const { res, data } = await apiFetch(`/api/filediff/providers/${selected.id}/models`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model: newModel.trim() }),
      });
      if (!res.ok) throw new Error(data.error || t("networkError"));
      setNewModel("");
    });

  const dropModel = (model) =>
    run(async () => {
      if (!selected) return;
      const { res, data } = await apiFetch(
        `/api/filediff/providers/${selected.id}/models?model=${encodeURIComponent(model)}`,
        { method: "DELETE" }
      );
      if (!res.ok) throw new Error(data.error || t("networkError"));
    });

  const activate = (providerId, model) =>
    run(async () => {
      const { res, data } = await apiFetch("/api/filediff/active", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ providerId, model }),
      });
      if (!res.ok) throw new Error(data.error || t("networkError"));
    });

  const dialog = (
    <div
      className="fixed inset-0 bg-black/50 flex items-start justify-center z-[100] p-4 overflow-y-auto"
      onClick={onClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="model-settings-title"
        className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full my-8 flex flex-col max-h-[min(90vh,880px)]"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b shrink-0">
          <div>
            <h2 id="model-settings-title" className="text-xl font-semibold text-gray-800">
              {t("modelsTitle")}
            </h2>
            <p className="text-sm text-gray-500 mt-1">{t("modelsLead")}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded-xl text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200"
          >
            {t("close")}
          </button>
        </div>

        <div className="overflow-y-auto px-6 py-5 grid grid-cols-1 md:grid-cols-[220px_minmax(0,1fr)] gap-5">
          <div className="space-y-2">
            <button
              type="button"
              onClick={addProvider}
              disabled={busy}
              className="w-full px-3 py-2 rounded-xl text-sm font-medium bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {t("modelsAddApi")}
            </button>
            {providers.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedId(item.id)}
                className={`w-full text-left px-3 py-2 rounded-xl text-sm border ${
                  item.id === selectedId ? "border-blue-500 bg-blue-50 text-blue-900" : "border-gray-200 hover:bg-gray-50"
                }`}
              >
                <div className="font-medium truncate">{item.name}</div>
                <div className="text-xs text-gray-500">
                  {item.provider}
                  {item.id === activeProviderId ? ` · ${t("modelsActive")}` : ""}
                </div>
              </button>
            ))}
          </div>

          {selected ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="text-sm text-gray-700">
                  {t("modelsName")}
                  <input
                    value={form.name}
                    onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))}
                    className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2"
                  />
                </label>
                <label className="text-sm text-gray-700">
                  {t("modelsProvider")}
                  <select
                    value={form.provider}
                    onChange={(event) => setForm((prev) => ({ ...prev, provider: event.target.value }))}
                    className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2"
                  >
                    <option value="openai">{t("modelsProviderOpenai")}</option>
                    <option value="gigachat">GigaChat</option>
                    <option value="yandexgpt">YandexGPT</option>
                  </select>
                </label>
              </div>

              {form.provider === "openai" && (
                <label className="block text-sm text-gray-700">
                  {t("modelsBaseUrl")}
                  <input
                    value={form.baseUrl}
                    onChange={(event) => setForm((prev) => ({ ...prev, baseUrl: event.target.value }))}
                    placeholder="http://127.0.0.1:1234/v1"
                    className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2"
                  />
                </label>
              )}

              <label className="block text-sm text-gray-700">
                {t("modelsApiKey")}
                <input
                  type="password"
                  value={form.apiKey}
                  onChange={(event) => setForm((prev) => ({ ...prev, apiKey: event.target.value }))}
                  placeholder={selected.apiKeySet ? selected.apiKeyHint || t("modelsKeySaved") : t("modelsKeyEmpty")}
                  className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2"
                />
              </label>

              {form.provider === "gigachat" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="text-sm text-gray-700">
                    Scope
                    <select
                      value={form.gigachatScope}
                      onChange={(event) => setForm((prev) => ({ ...prev, gigachatScope: event.target.value }))}
                      className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2"
                    >
                      <option value="GIGACHAT_API_PERS">GIGACHAT_API_PERS</option>
                      <option value="GIGACHAT_API_B2B">GIGACHAT_API_B2B</option>
                      <option value="GIGACHAT_API_CORP">GIGACHAT_API_CORP</option>
                    </select>
                  </label>
                  <label className="text-sm text-gray-700">
                    Client ID
                    <input
                      value={form.gigachatClientId}
                      onChange={(event) => setForm((prev) => ({ ...prev, gigachatClientId: event.target.value }))}
                      className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2"
                    />
                  </label>
                </div>
              )}

              {form.provider === "yandexgpt" && (
                <label className="block text-sm text-gray-700">
                  Folder ID
                  <input
                    value={form.yandexFolderId}
                    onChange={(event) => setForm((prev) => ({ ...prev, yandexFolderId: event.target.value }))}
                    className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2"
                  />
                </label>
              )}

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={saveSelected}
                  disabled={busy}
                  className="px-3 py-2 rounded-xl text-sm font-medium bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {t("modelsSave")}
                </button>
                <button
                  type="button"
                  onClick={refreshModels}
                  disabled={busy}
                  className="px-3 py-2 rounded-xl text-sm font-medium bg-gray-100 hover:bg-gray-200 disabled:opacity-50"
                >
                  {t("modelsRefresh")}
                </button>
                <button
                  type="button"
                  onClick={removeProvider}
                  disabled={busy}
                  className="px-3 py-2 rounded-xl text-sm font-medium text-red-700 bg-red-50 hover:bg-red-100 disabled:opacity-50"
                >
                  {t("modelsDeleteApi")}
                </button>
              </div>

              <div>
                <div className="text-sm font-medium text-gray-800 mb-2">{t("modelsList")}</div>
                <div className="flex gap-2 mb-3">
                  <input
                    value={newModel}
                    onChange={(event) => setNewModel(event.target.value)}
                    placeholder={t("modelsAddPlaceholder")}
                    className="flex-1 rounded-xl border border-gray-200 px-3 py-2 text-sm"
                  />
                  <button
                    type="button"
                    onClick={addModelName}
                    disabled={busy || !newModel.trim()}
                    className="px-3 py-2 rounded-xl text-sm font-medium bg-gray-100 hover:bg-gray-200 disabled:opacity-50"
                  >
                    {t("modelsAddModel")}
                  </button>
                </div>
                <div className="space-y-2">
                  {(selected.models || []).length === 0 && (
                    <p className="text-sm text-gray-500">{t("modelsEmpty")}</p>
                  )}
                  {(selected.models || []).map((model) => {
                    const active = selected.id === activeProviderId && model === activeModel;
                    return (
                      <div
                        key={optionKey(selected.id, model)}
                        className="flex items-center justify-between gap-2 rounded-xl border border-gray-200 px-3 py-2"
                      >
                        <div className="text-sm text-gray-800 truncate">
                          {model}
                          {active ? ` · ${t("modelsActive")}` : ""}
                        </div>
                        <div className="flex gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => activate(selected.id, model)}
                            disabled={busy || active}
                            className="px-2 py-1 rounded-lg text-xs font-medium bg-blue-50 text-blue-800 disabled:opacity-50"
                          >
                            {t("modelsUse")}
                          </button>
                          <button
                            type="button"
                            onClick={() => dropModel(model)}
                            disabled={busy}
                            className="px-2 py-1 rounded-lg text-xs font-medium bg-gray-100 text-gray-700"
                          >
                            {t("modelsRemove")}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <p className="text-sm text-gray-500">{t("modelsNoApi")}</p>
          )}
        </div>

        {error ? <div className="px-6 pb-4 text-sm text-red-700">{error}</div> : null}
      </div>
    </div>
  );

  if (typeof document === "undefined") return null;
  return createPortal(dialog, document.body);
}
