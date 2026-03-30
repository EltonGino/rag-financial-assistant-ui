import { useEffect, useRef, useState } from "react";
import DocumentItem from "./DocumentItem";
import {
  apiClient,
  apiUrl,
  getErrorMessage,
  isRequestCanceled,
} from "../lib/api";

function getDocumentKey(doc) {
  return [
    doc.company,
    doc.year,
    doc.doc_name ?? doc.doc_type ?? "document",
  ]
    .filter(Boolean)
    .join("-");
}

function clampProgress(progress) {
  if (!Number.isFinite(progress)) {
    return null;
  }

  return Math.min(100, Math.max(0, progress));
}

async function fetchDocumentLibrary(signal) {
  const [indexedRes, availableRes] = await Promise.all([
    apiClient.get("/documents", { signal }),
    apiClient.get("/available-documents", { signal }),
  ]);

  return {
    indexedDocuments: Array.isArray(indexedRes.data?.documents)
      ? indexedRes.data.documents
      : [],
    availableDocuments: Array.isArray(availableRes.data?.documents)
      ? availableRes.data.documents
      : [],
  };
}

async function readResponseMessage(response, fallbackMessage) {
  const rawText = await response.text();
  if (!rawText) {
    return fallbackMessage;
  }

  try {
    const parsed = JSON.parse(rawText);
    return parsed.detail || parsed.message || fallbackMessage;
  } catch {
    return rawText;
  }
}

async function isPdfFile(file) {
  if (!(file instanceof File)) {
    return false;
  }

  const hasPdfName = file.name.toLowerCase().endsWith(".pdf");
  const hasPdfType = file.type === "application/pdf" || file.type === "";

  try {
    const signature = await file.slice(0, 4).text();
    return (hasPdfName || hasPdfType) && signature === "%PDF";
  } catch {
    return hasPdfName || hasPdfType;
  }
}

export default function Sidebar({
  documents, setDocuments,
  selectedCompany, setSelectedCompany,
  selectedYear, setSelectedYear,
  darkMode, setDarkMode,
}) {
  const [available, setAvailable]         = useState([]);
  const [uploading, setUploading]         = useState(false);
  const [dragOver, setDragOver]           = useState(false);
  const [uploadForm, setUploadForm]       = useState({ company: "", year: "" });
  const [error, setError]                 = useState(null);
  const [showAvailable, setShowAvailable] = useState(false);
  const [indexingDoc, setIndexingDoc]     = useState(null);   // doc_name being indexed
  const [indexProgress, setIndexProgress] = useState(null);   // progress message
  const [progressPct, setProgressPct]     = useState(0);
  const fileInputRef = useRef(null);
  const isMountedRef = useRef(true);
  const streamControllerRef = useRef(null);

  async function refreshDocuments(signal, options = {}) {
    const { rethrow = false } = options;

    try {
      const { indexedDocuments, availableDocuments } =
        await fetchDocumentLibrary(signal);

      if (!isMountedRef.current || signal?.aborted) {
        return;
      }

      setDocuments(indexedDocuments);
      setAvailable(availableDocuments);
      setError(null);
    } catch (error) {
      if (isRequestCanceled(error) || !isMountedRef.current) {
        return;
      }

      setError(getErrorMessage(error, "Could not connect to API"));
      if (rethrow) {
        throw error;
      }
    }
  }

  useEffect(() => {
    const controller = new AbortController();

    isMountedRef.current = true;

    async function loadInitialDocuments() {
      try {
        const { indexedDocuments, availableDocuments } =
          await fetchDocumentLibrary(controller.signal);

        if (!isMountedRef.current || controller.signal.aborted) {
          return;
        }

        setDocuments(indexedDocuments);
        setAvailable(availableDocuments);
        setError(null);
      } catch (error) {
        if (isRequestCanceled(error) || !isMountedRef.current) {
          return;
        }

        setError(getErrorMessage(error, "Could not connect to API"));
      }
    }

    void loadInitialDocuments();

    return () => {
      isMountedRef.current = false;
      controller.abort();
      streamControllerRef.current?.abort();
    };
  }, [setDocuments]);

  function handleDocClick(doc) {
    if (selectedCompany === doc.company && selectedYear === doc.year) {
      setSelectedCompany(null);
      setSelectedYear(null);
    } else {
      setSelectedCompany(doc.company);
      setSelectedYear(doc.year);
    }
  }

  async function handleDelete(doc) {
    try {
      await apiClient.delete("/documents", {
        params: { company: doc.company, year: doc.year }
      });
      // deselect if we deleted the active document
      if (selectedCompany === doc.company && selectedYear === doc.year) {
        setSelectedCompany(null);
        setSelectedYear(null);
      }
      await refreshDocuments(undefined, { rethrow: true });
    } catch (e) {
      if (!isRequestCanceled(e)) {
        setError(getErrorMessage(e, "Delete failed."));
      }
    }
  }

  async function indexDocument(doc) {
    if (indexingDoc !== null) {
      return;
    }

    const controller = new AbortController();

    streamControllerRef.current?.abort();
    streamControllerRef.current = controller;
    setIndexingDoc(doc.doc_name);
    setIndexProgress("Starting...");
    setProgressPct(0);
    setError(null);

    try {
      const response = await fetch(apiUrl("/ingest/url/stream"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "text/event-stream",
        },
        body: JSON.stringify({
          doc_name: doc.doc_name,
          doc_link: doc.doc_link,
          company: doc.company,
          year: doc.year,
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new Error(
          await readResponseMessage(response, "Indexing failed.")
        );
      }

      if (!response.body) {
        throw new Error("Streaming is not supported by this browser.");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      async function handleStreamEvent(event) {
        const payload = event
          .split("\n")
          .filter((line) => line.startsWith("data:"))
          .map((line) => line.slice(5).trimStart())
          .join("\n");

        if (!payload) {
          return;
        }

        const data = JSON.parse(payload);
        if (typeof data.message === "string" && data.message.trim()) {
          setIndexProgress(data.message);
        }

        const nextProgress = clampProgress(Number(data.progress));
        if (nextProgress !== null) {
          setProgressPct(nextProgress);
        }

        if (data.status === "error") {
          throw new Error(data.message || "Indexing failed.");
        }

        if (data.status === "done") {
          setProgressPct(100);
          await refreshDocuments(undefined, { rethrow: true });
        }
      }

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split("\n\n");
        buffer = events.pop() ?? "";

        for (const event of events) {
          const payload = event
            .split("\n")
            .filter((line) => line.startsWith("data:"))
            .map((line) => line.slice(5).trimStart())
            .join("\n");

          if (!payload) {
            continue;
          }

          try {
            await handleStreamEvent(event);
          } catch (error) {
            if (error instanceof SyntaxError) {
              continue;
            }

            throw error;
          }
        }
      }

      buffer += decoder.decode();
      if (buffer.trim()) {
        await handleStreamEvent(buffer);
      }
    } catch (e) {
      if (!isRequestCanceled(e) && isMountedRef.current) {
        setError(getErrorMessage(e, "Connection error during indexing."));
      }
    } finally {
      if (streamControllerRef.current === controller) {
        streamControllerRef.current = null;
      }

      if (isMountedRef.current) {
        setIndexingDoc(null);
        setIndexProgress(null);
        setProgressPct(0);
      }
    }
  }

  async function uploadFile(file) {
    if (!file) {
      return;
    }

    const normalizedCompany = uploadForm.company.trim();
    const normalizedYear = String(uploadForm.year).trim();

    if (uploading || !(await isPdfFile(file))) {
      setError("Only PDF files are supported.");
      return;
    }

    if (normalizedYear && !/^\d{4}$/.test(normalizedYear)) {
      setError("Year must be a 4-digit number.");
      return;
    }

    setUploading(true);
    setError(null);

    const formData = new FormData();
    formData.append("file", file);
    if (normalizedCompany) formData.append("company", normalizedCompany);
    if (normalizedYear) formData.append("year", normalizedYear);

    try {
      await apiClient.post("/ingest/upload", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      await refreshDocuments(undefined, { rethrow: true });
      setUploadForm({ company: "", year: "" });
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    } catch (e) {
      if (!isRequestCanceled(e)) {
        setError(getErrorMessage(e, "Upload failed."));
      }
    } finally {
      if (isMountedRef.current) {
        setUploading(false);
      }
    }
  }

  function handleDrop(e) {
    e.preventDefault();
    setDragOver(false);
    uploadFile(e.dataTransfer.files[0]);
  }

  function handleBrowseKeyDown(e) {
    if (uploading) {
      return;
    }

    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      fileInputRef.current?.click();
    }
  }

  const notIndexed = available.filter(d => !d.indexed);

  return (
    <aside className="w-72 flex flex-col h-full bg-surface dark:bg-navysurf border-r border-gray-200 dark:border-gray-700">

      {/* header */}
      <div className="flex items-center justify-between px-4 py-4 border-b border-gray-200 dark:border-gray-700">
        <span className="font-semibold text-gray-800 dark:text-gray-100 text-sm">
          Document Library
        </span>
        <button
          type="button"
          onClick={() => setDarkMode(!darkMode)}
          aria-pressed={darkMode}
          className="text-gray-500 dark:text-gray-400 hover:text-accent dark:hover:text-accentdk transition-colors"
          title="Toggle dark mode"
        >
          {darkMode ? "☀️" : "🌙"}
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-2 py-3 space-y-4">

        {/* indexed documents */}
        <div>
          <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide px-2 mb-2">
            Ready to query
          </p>

          <button
            type="button"
            onClick={() => { setSelectedCompany(null); setSelectedYear(null); }}
            className={`
              w-full text-left px-3 py-2 rounded-lg text-sm font-medium transition-colors mb-1
              ${!selectedCompany
                ? "bg-accent text-white"
                : "text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-navy"
              }
            `}
          >
            All documents
          </button>

          {documents.length === 0 ? (
            <p className="text-xs text-gray-400 px-3 py-2">
              No documents indexed yet.
            </p>
          ) : (
            documents.map((doc) => (
              <DocumentItem
                key={getDocumentKey(doc)}
                doc={doc}
                selected={selectedCompany === doc.company && selectedYear === doc.year}
                onClick={() => handleDocClick(doc)}
                onDelete={handleDelete}
              />
            ))
          )}
        </div>

        {/* progress indicator during indexing */}
        {indexingDoc && (
          <div className="px-2">
            <p className="text-xs text-gray-500 dark:text-gray-400 mb-1 truncate">
              {indexProgress}
            </p>
            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-1.5">
              <div
                className="bg-accent h-1.5 rounded-full transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        )}

        {/* FinanceBench library */}
        <div>
          <button
            type="button"
            onClick={() => setShowAvailable(!showAvailable)}
            aria-expanded={showAvailable}
            className="flex items-center justify-between w-full text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide px-2 mb-2"
          >
            <span>FinanceBench ({notIndexed.length} available)</span>
            <span>{showAvailable ? "▲" : "▼"}</span>
          </button>

          {showAvailable && (
            <div className="space-y-1">
              {notIndexed.map((doc) => (
                <div
                  key={getDocumentKey(doc)}
                  className="flex items-center justify-between px-3 py-2 rounded-lg hover:bg-gray-100 dark:hover:bg-navy"
                >
                  <div>
                    <div className="text-sm text-gray-700 dark:text-gray-300 font-medium">
                      {doc.company}
                    </div>
                    <div className="text-xs text-gray-400">
                      {doc.year} · {doc.doc_type}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => indexDocument(doc)}
                    disabled={indexingDoc !== null}
                    className="
                      text-xs px-2 py-1 rounded-md
                      bg-accent/10 hover:bg-accent text-accent hover:text-white
                      dark:bg-accentdk/10 dark:hover:bg-accentdk dark:text-accentdk
                      disabled:opacity-40 disabled:cursor-not-allowed
                      transition-colors duration-150
                    "
                  >
                    {indexingDoc === doc.doc_name ? "..." : "+ Add"}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* upload section */}
      <div className="px-3 py-4 border-t border-gray-200 dark:border-gray-700 space-y-2">
        <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide">
          Upload your own PDF
        </p>

        <input
          type="text"
          placeholder="Company name"
          value={uploadForm.company}
          onChange={e => setUploadForm(f => ({ ...f, company: e.target.value }))}
          className="w-full text-sm px-2 py-1.5 rounded-md border border-gray-300 dark:border-gray-600 bg-cream dark:bg-navy text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-1 focus:ring-accent"
        />
        <input
          type="number"
          placeholder="Year (e.g. 2015)"
          value={uploadForm.year}
          onChange={e => setUploadForm(f => ({ ...f, year: e.target.value }))}
          className="w-full text-sm px-2 py-1.5 rounded-md border border-gray-300 dark:border-gray-600 bg-cream dark:bg-navy text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-1 focus:ring-accent"
        />

        <div
          onDrop={handleDrop}
          onDragOver={e => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onClick={() => !uploading && fileInputRef.current?.click()}
          onKeyDown={handleBrowseKeyDown}
          role="button"
          tabIndex={uploading ? -1 : 0}
          aria-disabled={uploading}
          className={`
            w-full border-2 border-dashed rounded-lg px-3 py-4 text-center
            cursor-pointer transition-colors duration-150 text-xs
            ${dragOver
              ? "border-accent bg-blue-50 dark:bg-blue-900/20 text-accent"
              : "border-gray-300 dark:border-gray-600 text-gray-400 hover:border-accent hover:text-accent"
            }
          `}
        >
          {uploading ? "Uploading..." : "Drop PDF here or click to browse"}
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,application/pdf"
          className="hidden"
          onChange={e => {
            const [file] = e.target.files || [];
            uploadFile(file);
            e.target.value = "";
          }}
        />

        {error && <p className="text-xs text-red-500" role="alert">{error}</p>}
      </div>
    </aside>
  );
}
