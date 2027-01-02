"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "../hooks/useTranslation";
import { apiFetch } from "../lib/api";
import { useStorageSource } from "../lib/storage";

function statusLabel(page, t) {
  if (!page.lastOk) return t("statusError");
  if (page.lastAction === "compare") return t("statusCompared");
  if (page.lastAction === "upload") return t("statusUploaded");
  return t("statusSaved");
}

function statusClass(page) {
  if (!page.lastOk) return "bg-red-100 text-red-700";
  if (page.lastAction === "compare") return "bg-indigo-100 text-indigo-700";
  if (page.lastAction === "upload") return "bg-amber-100 text-amber-800";
  return "bg-green-100 text-green-700";
}

function sameId(a, b) {
  return a != null && b != null && String(a) === String(b);
}

function snapshotStamp(snap) {
  const localPath = String(snap?.localPath || "");
  const fromPath = localPath.match(/^(\d{4}-\d{2}-\d{2})\/(\d{2})-(\d{2})-(\d{2})$/);
  if (fromPath) {
    return { date: fromPath[1], time: `${fromPath[2]}:${fromPath[3]}:${fromPath[4]}` };
  }
  if (snap?.capturedAt) {
    const captured = new Date(snap.capturedAt);
    if (!Number.isNaN(captured.getTime())) {
      const date = [
        captured.getFullYear(),
        String(captured.getMonth() + 1).padStart(2, "0"),
        String(captured.getDate()).padStart(2, "0"),
      ].join("-");
      const time = [
        String(captured.getHours()).padStart(2, "0"),
        String(captured.getMinutes()).padStart(2, "0"),
        String(captured.getSeconds()).padStart(2, "0"),
      ].join(":");
      return { date, time };
    }
  }
  return { date: "—", time: String(snap?.id ?? "") };
}

function groupSnapshotsByDate(snapshots) {
  const groups = [];
  const byDate = new Map();
  for (const snap of snapshots || []) {
    const stamp = snapshotStamp(snap);
    if (!byDate.has(stamp.date)) {
      const group = { date: stamp.date, items: [] };
      byDate.set(stamp.date, group);
      groups.push(group);
    }
    byDate.get(stamp.date).items.push({ ...snap, timeLabel: stamp.time });
  }
  return groups;
}

function siteTitle(page) {
  return page.checkName || page.title || page.url;
}

function actionLabel(action, t) {
  if (action === "compare") return t("actionCompare");
  if (action === "download") return t("actionDownload");
  if (action === "upload") return t("actionUpload");
  return action || "—";
}

const UPLOAD_ACCEPT = [
  ".pdf",
  ".doc",
  ".docx",
  ".xls",
  ".xlsx",
  ".ppt",
  ".pptx",
  ".txt",
  ".rtf",
  ".odt",
  ".ods",
  ".odp",
  ".csv",
  ".zip",
  ".rar",
  ".7z",
  ".tar",
  ".gz",
].join(",");

function VersionCheck({ checked, title, disabled, slot, onChange }) {
  return (
    <label
      className={`flex items-center gap-1 select-none ${disabled ? "cursor-not-allowed opacity-40" : "cursor-pointer"}`}
      title={title}
    >
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
        aria-label={title}
        className="h-4 w-4 cursor-pointer rounded border-gray-300 accent-blue-600 disabled:cursor-not-allowed"
      />
      {slot ? <span className="text-[11px] font-semibold text-gray-600">{slot}</span> : null}
    </label>
  );
}

export default function SavedPages({
  onSelectPage,
  onSelectVersion,
  onVersionDeleted,
  onUploaded,
  onNotify,
  refreshToken,
  currentUrl,
  selectedSiteUrl,
  versionAId,
  versionBId,
}) {
  const { t, locale } = useTranslation();
  const {
    source,
    resultsDir,
    defaultResultsDir,
    resultsDirExists,
    resultsDirIsDefault,
    applyResultsDir,
  } = useStorageSource();
  const [pages, setPages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [errorPage, setErrorPage] = useState(null);
  const [collapsed, setCollapsed] = useState({});
  const [uploadingId, setUploadingId] = useState(null);
  const [draftResultsDir, setDraftResultsDir] = useState("");
  const [applyingDir, setApplyingDir] = useState(false);
  const uploadPageRef = useRef(null);
  const fileInputRef = useRef(null);

  const reloadPages = useCallback(async () => {
    try {
      const { data } = await apiFetch("/api/pages/list");
      setPages(data.pages || []);
    } catch (error) {
      console.error("Failed to fetch pages:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setDraftResultsDir(resultsDir || "");
  }, [resultsDir]);

  useEffect(() => {
    setPages([]);
    setLoading(true);
  }, [source, resultsDir]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data } = await apiFetch("/api/pages/list");
        if (!cancelled) setPages(data.pages || []);
      } catch (error) {
        console.error("Failed to fetch pages:", error);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [refreshToken, source, resultsDir]);

  const handleApplyResultsDir = async (path) => {
    const next = String(path || "").trim();
    if (!next || applyingDir) return;
    setApplyingDir(true);
    try {
      await applyResultsDir(next);
      onNotify?.("success", t("resultsDirApplied"));
    } catch (error) {
      onNotify?.("error", error.message || t("networkError"));
    } finally {
      setApplyingDir(false);
    }
  };

  const handleBrowseResultsDir = async () => {
    if (applyingDir) return;
    setApplyingDir(true);
    try {
      const { res, data } = await apiFetch(
        `/api/storage/results-dir/browse?locale=${encodeURIComponent(locale || "ru")}`,
        { method: "POST" }
      );
      if (!res.ok) {
        throw new Error(data.error || t("resultsDirBrowseFailed"));
      }
      if (data.cancelled) return;
      const next = String(data.path || "").trim();
      if (!next) return;
      setDraftResultsDir(next);
      await applyResultsDir(next);
      onNotify?.("success", t("resultsDirApplied"));
    } catch (error) {
      onNotify?.("error", error.message || t("resultsDirBrowseFailed"));
    } finally {
      setApplyingDir(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await apiFetch(`/api/pages/${encodeURIComponent(id)}`, { method: "DELETE" });
      setPages((prev) => prev.filter((p) => p.id !== id));
      setDeleteConfirm(null);
    } catch (error) {
      console.error("Failed to delete page:", error);
    }
  };

  const handleDeleteVersion = async (page, snap) => {
    const snapKey = snap.localPath || snap.id;
    try {
      const { res } = await apiFetch(
        `/api/pages/${encodeURIComponent(page.id)}/snapshots?snapshotId=${encodeURIComponent(snapKey)}`,
        { method: "DELETE" }
      );
      if (!res.ok && res.status !== 404) {
        console.error("Failed to delete snapshot");
        return;
      }
      setPages((prev) =>
        prev.map((item) => {
          if (item.id !== page.id) return item;
          return {
            ...item,
            snapshots: (item.snapshots || []).filter((s) => (s.localPath || s.id) !== snapKey),
          };
        })
      );
      setDeleteConfirm(null);
      onVersionDeleted?.(page, snap);
    } catch (error) {
      console.error("Failed to delete snapshot:", error);
    }
  };

  const toggleSite = (id) => {
    setCollapsed((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const openUpload = (event, page) => {
    event.stopPropagation();
    if (uploadingId) return;
    uploadPageRef.current = page;
    const input = fileInputRef.current;
    if (!input) return;
    input.value = "";
    input.click();
  };

  const handleFilesSelected = async (event) => {
    const selected = Array.from(event.target.files || []);
    event.target.value = "";
    const page = uploadPageRef.current;
    uploadPageRef.current = null;
    if (!page) return;
    if (selected.length === 0) {
      onNotify?.("error", t("uploadNoFiles"));
      return;
    }
    const form = new FormData();
    form.append("url", page.url || "");
    if (page.checkName) form.append("checkName", page.checkName);
    selected.forEach((file) => form.append("files", file));
    setUploadingId(page.id);
    try {
      const { res, data } = await apiFetch("/api/pages/upload", {
        method: "POST",
        body: form,
      });
      if (!res.ok) {
        onNotify?.("error", data.error || t("networkError"));
        return;
      }
      onNotify?.(
        "success",
        `${t("filesUploaded")}. ${t("attachmentsFound")}: ${data.attachmentCount ?? selected.length}`
      );
      await reloadPages();
      setCollapsed((prev) => ({ ...prev, [page.id]: false }));
      onUploaded?.(page, data);
    } catch (error) {
      console.error("Failed to upload files:", error);
      onNotify?.("error", t("networkError"));
    } finally {
      setUploadingId(null);
    }
  };

  return (
    <>
    <aside className="bg-white rounded-2xl shadow-xl p-4 h-fit sticky top-4 max-h-[calc(100vh-6rem)] overflow-y-auto">
      <h2 className="text-lg font-semibold text-gray-800 mb-3">{t("siteList")}</h2>
      <div className="mb-3 rounded-xl border border-gray-200 bg-white p-2.5">
        <label className="block text-xs font-medium text-gray-600 mb-1.5" htmlFor="results-dir-path">
          {t("resultsDirLabel")}
        </label>
        <div className="flex gap-1.5">
          <input
            id="results-dir-path"
            type="text"
            value={draftResultsDir}
            onChange={(event) => setDraftResultsDir(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                handleApplyResultsDir(draftResultsDir);
              }
            }}
            placeholder={defaultResultsDir || t("resultsDirPlaceholder")}
            title={draftResultsDir || defaultResultsDir || t("resultsDirPlaceholder")}
            spellCheck={false}
            disabled={applyingDir}
            className="min-w-0 flex-1 rounded-lg border border-gray-200 bg-slate-50 px-2.5 py-1.5 text-[11px] text-gray-800 font-mono"
          />
          <button
            type="button"
            onClick={handleBrowseResultsDir}
            disabled={applyingDir}
            title={t("resultsDirBrowseTitle")}
            aria-label={t("resultsDirBrowseTitle")}
            className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-gray-200 bg-white px-2 py-1 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V7z"
              />
            </svg>
            {t("resultsDirBrowse")}
          </button>
        </div>
        <p className="mt-1 text-[11px] leading-snug text-gray-500">{t("resultsDirHint")}</p>
        {!resultsDirExists && resultsDir ? (
          <p className="mt-1 text-[11px] leading-snug text-amber-700">{t("resultsDirMissing")}</p>
        ) : null}
        <div className="mt-2 flex gap-2">
          <button
            type="button"
            onClick={() => handleApplyResultsDir(draftResultsDir)}
            disabled={applyingDir || !String(draftResultsDir || "").trim()}
            className="rounded-lg bg-blue-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {t("resultsDirApply")}
          </button>
          <button
            type="button"
            onClick={() => handleApplyResultsDir(defaultResultsDir)}
            disabled={applyingDir || !defaultResultsDir || (resultsDirIsDefault && draftResultsDir === resultsDir)}
            className="rounded-lg border border-gray-200 bg-white px-2.5 py-1 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {t("resultsDirDefault")}
          </button>
        </div>
      </div>
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept={UPLOAD_ACCEPT}
        className="hidden"
        onChange={handleFilesSelected}
      />

      {loading && (
        <div className="flex justify-center py-8">
          <div className="loading-spinner" />
        </div>
      )}

      {!loading && pages.length === 0 && (
        <p className="text-sm text-center text-gray-500 py-6">{t("siteListEmpty")}</p>
      )}

      {!loading && pages.length > 0 && (
        <div className="space-y-2">
          {pages.map((page) => {
            const active = currentUrl && currentUrl.trim() === page.url;
            const snapshots = page.snapshots || [];
            const dateGroups = groupSnapshotsByDate(snapshots);
            const isCollapsed = Boolean(collapsed[page.id]);
            return (
              <div
                key={page.id}
                role="button"
                tabIndex={0}
                onClick={() => onSelectPage(page)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    onSelectPage(page);
                  }
                }}
                className={`border rounded-xl p-3 transition-all cursor-pointer ${
                  active ? "border-blue-400 bg-blue-50" : "hover:border-blue-300 hover:bg-blue-50/40"
                }`}
              >
                <div className="flex items-start gap-2">
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      toggleSite(page.id);
                    }}
                    className="mt-0.5 p-1 text-gray-500 hover:text-gray-800 rounded"
                    aria-label={isCollapsed ? t("expandSite") : t("collapseSite")}
                  >
                    <svg
                      className={`w-3.5 h-3.5 transition-transform ${isCollapsed ? "" : "rotate-90"}`}
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </button>
                  <div className="min-w-0 flex-1 text-left">
                    <div className="font-medium text-gray-800 truncate text-sm">{siteTitle(page)}</div>
                    <div className="text-xs text-blue-600 truncate">{page.url}</div>
                  </div>
                  <button
                    type="button"
                    onClick={(event) => openUpload(event, page)}
                    disabled={uploadingId != null}
                    className="p-1 text-gray-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors disabled:opacity-40"
                    aria-label={uploadingId === page.id ? t("uploadingFiles") : t("uploadFiles")}
                    title={uploadingId === page.id ? t("uploadingFiles") : t("uploadFiles")}
                  >
                    {uploadingId === page.id ? (
                      <span className="block w-4 h-4 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1M12 4v12m0 0l-4-4m4 4l4-4"
                        />
                      </svg>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      setDeleteConfirm({ type: "site", id: page.id });
                    }}
                    className="p-1 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                    aria-label={t("delete")}
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                      />
                    </svg>
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2 mt-2 pl-6">
                  {page.lastOk ? (
                    <span className={`text-[11px] px-2 py-0.5 rounded-full ${statusClass(page)}`}>
                      {statusLabel(page, t)}
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        setErrorPage(page);
                      }}
                      className={`text-[11px] px-2 py-0.5 rounded-full ${statusClass(page)} hover:ring-2 hover:ring-red-200`}
                      title={t("viewError")}
                    >
                      {statusLabel(page, t)}
                    </button>
                  )}
                  <span className="text-[11px] text-gray-500">
                    {snapshots.length} {t("snapshotCount")}
                  </span>
                </div>

                {!isCollapsed && (
                  <div className="mt-3 pl-6 space-y-2">
                    {dateGroups.length === 0 && (
                      <p className="text-xs text-gray-400">{t("noSnapshots")}</p>
                    )}
                    {dateGroups.map((group) => (
                      <div key={group.date}>
                        <div className="text-[11px] font-semibold text-gray-500 mb-1">{group.date}</div>
                        <div className="space-y-1">
                          {group.items.map((snap) => {
                            const snapKey = snap.localPath || snap.id;
                            const sameSite = !selectedSiteUrl || selectedSiteUrl === page.url;
                            const isA = sameSite && sameId(versionAId, snapKey);
                            const isB = sameSite && sameId(versionBId, snapKey);
                            const selected = isA || isB;
                            const twoSelected = Boolean(versionAId && versionBId);
                            const fileCount = Number(snap.attachmentCount) || 0;
                            return (
                              <div
                                key={snap.id}
                                className={`flex flex-col gap-1.5 rounded-lg px-2 py-1.5 text-xs ${
                                  selected ? "bg-white border border-blue-200" : "bg-slate-50"
                                }`}
                              >
                                <div className="flex flex-wrap items-center gap-2 min-w-0">
                                  <span className="font-mono text-gray-700">{snap.timeLabel}</span>
                                  {snap.origin === "upload" ? (
                                    <span
                                      className="text-[10px] px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-800"
                                      title={t("originLocalHint")}
                                    >
                                      {t("originLocal")}
                                    </span>
                                  ) : null}
                                </div>
                                <div className="flex items-center justify-between gap-2 min-w-0">
                                  <span className="text-[11px] text-gray-500 truncate">
                                    {fileCount} {t("fileCount")}
                                  </span>
                                  <div
                                    onClick={(event) => event.stopPropagation()}
                                    onKeyDown={(event) => event.stopPropagation()}
                                    className="flex shrink-0 items-center gap-1"
                                  >
                                    <VersionCheck
                                      checked={selected}
                                      slot={isA ? "1" : isB ? "2" : ""}
                                      title={isA ? t("versionOne") : isB ? t("versionTwo") : t("selectSnapshot")}
                                      disabled={!selected && twoSelected && sameSite}
                                      onChange={(checked) => onSelectVersion(page, snap, checked)}
                                    />
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setDeleteConfirm({ type: "snapshot", page, snap })
                                      }
                                      className="p-0.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded transition-colors"
                                      aria-label={t("deleteVersion")}
                                      title={t("deleteVersion")}
                                    >
                                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path
                                          strokeLinecap="round"
                                          strokeLinejoin="round"
                                          strokeWidth={2}
                                          d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                                        />
                                      </svg>
                                    </button>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </aside>

      {errorPage &&
        createPortal(
          <div
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-[100] p-4"
            onClick={() => setErrorPage(null)}
          >
            <div
              className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6"
              onClick={(event) => event.stopPropagation()}
            >
              <h3 className="text-lg font-semibold text-gray-800 mb-3">{t("readErrorTitle")}</h3>
              <div className="space-y-2 text-sm mb-4">
                <div className="font-medium text-gray-800 break-words">{siteTitle(errorPage)}</div>
                <div className="text-blue-600 break-all">{errorPage.url}</div>
                <div className="text-gray-500">
                  {t("readErrorAction")}: {actionLabel(errorPage.lastAction, t)}
                </div>
              </div>
              <pre className="text-sm text-red-800 bg-red-50 border border-red-100 rounded-xl p-3 whitespace-pre-wrap break-words max-h-64 overflow-y-auto">
                {errorPage.lastError || t("readErrorEmpty")}
              </pre>
              <div className="flex justify-end mt-5">
                <button
                  type="button"
                  onClick={() => setErrorPage(null)}
                  className="px-4 py-2 rounded-xl font-medium text-gray-700 bg-gray-100 hover:bg-gray-200"
                >
                  {t("close")}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {deleteConfirm &&
        createPortal(
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[100] p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-3">
                {deleteConfirm.type === "snapshot" ? t("confirmDeleteVersion") : t("confirmDelete")}
              </h3>
              <div className="flex gap-3 justify-end">
                <button
                  onClick={() => setDeleteConfirm(null)}
                  className="px-4 py-2 rounded-xl font-medium text-gray-700 bg-gray-100 hover:bg-gray-200"
                >
                  {t("cancel")}
                </button>
                <button
                  onClick={() =>
                    deleteConfirm.type === "snapshot"
                      ? handleDeleteVersion(deleteConfirm.page, deleteConfirm.snap)
                      : handleDelete(deleteConfirm.id)
                  }
                  className="px-4 py-2 rounded-xl font-medium text-white bg-red-600 hover:bg-red-700"
                >
                  {t("delete")}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
