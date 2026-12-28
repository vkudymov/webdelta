"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { apiFetch } from "./api";

const CompareEngineContext = createContext({
  engine: "hash",
  setEngine: () => {},
  model: "",
  providerId: "",
  setModel: () => {},
  models: [],
  modelOptions: [],
  available: false,
  refresh: async () => {},
});

function optionKey(item) {
  return `${item.providerId}::${item.model}`;
}

export function CompareEngineProvider({ children }) {
  const [engine, setEngineState] = useState("hash");
  const [model, setModelState] = useState("");
  const [providerId, setProviderId] = useState("");
  const [models, setModels] = useState([]);
  const [modelOptions, setModelOptions] = useState([]);
  const [available, setAvailable] = useState(false);

  const applyStatus = (data, savedKey) => {
    const options = Array.isArray(data.modelOptions) ? data.modelOptions : [];
    const list = options.length ? options.map((item) => item.model) : Array.isArray(data.models) ? data.models : [];
    setModelOptions(options);
    setModels(list);
    setAvailable(Boolean(data.available) || options.length > 0);
    const saved = options.find((item) => optionKey(item) === savedKey);
    const active =
      options.find((item) => item.providerId === data.activeProviderId && item.model === data.defaultModel) ||
      options.find((item) => item.model === data.defaultModel) ||
      options[0];
    const next = active || saved;
    if (next) {
      setProviderId(next.providerId);
      setModelState(next.model);
      window.localStorage.setItem("webdelta.compareModel", optionKey(next));
    } else {
      setProviderId(data.activeProviderId || "");
      setModelState(data.defaultModel || list[0] || "");
    }
  };

  const refresh = async () => {
    const savedKey = window.localStorage.getItem("webdelta.compareModel") || "";
    const { data } = await apiFetch("/api/filediff");
    applyStatus(data, savedKey);
    return data;
  };

  useEffect(() => {
    const savedEngine = window.localStorage.getItem("webdelta.compareEngine");
    if (savedEngine === "llm" || savedEngine === "hash") setEngineState(savedEngine);
    let cancelled = false;
    (async () => {
      try {
        const data = await refresh();
        if (cancelled) return;
        if (!data.available && savedEngine === "llm") setEngineState("hash");
      } catch {
        if (!cancelled) {
          setAvailable(false);
          setEngineState("hash");
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const setEngine = (next) => {
    if (next === "llm" && !available) return;
    const value = next === "llm" ? "llm" : "hash";
    setEngineState(value);
    window.localStorage.setItem("webdelta.compareEngine", value);
  };

  const setModel = (next) => {
    const option = modelOptions.find((item) => optionKey(item) === next);
    if (option) {
      setProviderId(option.providerId);
      setModelState(option.model);
      window.localStorage.setItem("webdelta.compareModel", optionKey(option));
      apiFetch("/api/filediff/active", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ providerId: option.providerId, model: option.model }),
      }).catch(() => {});
      return;
    }
    setModelState(next);
    window.localStorage.setItem("webdelta.compareModel", next);
  };

  return (
    <CompareEngineContext.Provider
      value={{ engine, setEngine, model, providerId, setModel, models, modelOptions, available, refresh }}
    >
      {children}
    </CompareEngineContext.Provider>
  );
}

export function useCompareEngine() {
  return useContext(CompareEngineContext);
}
