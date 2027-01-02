"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { apiFetch, setApiSource } from "./api";

export const StorageContext = createContext({
  source: "results",
  setSource: () => {},
  supabaseConfigured: false,
  resultsDir: "",
  defaultResultsDir: "",
  resultsDirExists: true,
  resultsDirIsDefault: true,
  applyResultsDir: async () => {},
});

function readSavedSource() {
  if (typeof window === "undefined") return "results";
  const saved = window.localStorage.getItem("webdelta.source");
  return saved === "supabase" ? "supabase" : "results";
}

function applyResultsInfo(data, setters) {
  setters.setResultsDir(String(data.resultsDir || ""));
  setters.setDefaultResultsDir(String(data.defaultResultsDir || ""));
  setters.setResultsDirExists(data.exists !== false);
  setters.setResultsDirIsDefault(Boolean(data.isDefault));
}

export function StorageProvider({ children }) {
  const [source, setSourceState] = useState(() => {
    const saved = readSavedSource();
    setApiSource(saved);
    return saved;
  });
  const [supabaseConfigured, setSupabaseConfigured] = useState(false);
  const [resultsDir, setResultsDir] = useState("");
  const [defaultResultsDir, setDefaultResultsDir] = useState("");
  const [resultsDirExists, setResultsDirExists] = useState(true);
  const [resultsDirIsDefault, setResultsDirIsDefault] = useState(true);

  useEffect(() => {
    const saved = readSavedSource();
    setSourceState(saved);
    setApiSource(saved);
    let cancelled = false;
    (async () => {
      try {
        const { data } = await apiFetch("/api/storage");
        if (cancelled) return;
        const configured = Boolean(data.supabaseConfigured);
        setSupabaseConfigured(configured);
        applyResultsInfo(data, {
          setResultsDir,
          setDefaultResultsDir,
          setResultsDirExists,
          setResultsDirIsDefault,
        });
        if (!configured && saved === "supabase") {
          setSourceState("results");
          setApiSource("results");
          window.localStorage.setItem("webdelta.source", "results");
        }
      } catch {
        if (!cancelled) setSupabaseConfigured(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const setSource = (next) => {
    if (next === "supabase" && !supabaseConfigured) return;
    const value = next === "supabase" ? "supabase" : "results";
    setSourceState(value);
    setApiSource(value);
    window.localStorage.setItem("webdelta.source", value);
  };

  const applyResultsDir = async (path) => {
    const { res, data } = await apiFetch("/api/storage/results-dir", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path: String(path || "").trim() }),
    });
    if (!res.ok) {
      throw new Error(data.error || "Failed to set results folder");
    }
    applyResultsInfo(data, {
      setResultsDir,
      setDefaultResultsDir,
      setResultsDirExists,
      setResultsDirIsDefault,
    });
    if (source !== "results") {
      setSource("results");
    }
    return data;
  };

  return (
    <StorageContext.Provider
      value={{
        source,
        setSource,
        supabaseConfigured,
        resultsDir,
        defaultResultsDir,
        resultsDirExists,
        resultsDirIsDefault,
        applyResultsDir,
      }}
    >
      {children}
    </StorageContext.Provider>
  );
}

export function useStorageSource() {
  return useContext(StorageContext);
}
