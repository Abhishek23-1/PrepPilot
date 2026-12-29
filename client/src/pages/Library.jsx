
import { useEffect, useState } from "react";
import { api, errorText } from "../api.js";

const formatSize = (bytes = 0) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

const formatDate = (date) => {
  if (!date) return "Date unavailable";
  return new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const statusStyle = {
  ready: "bg-green-50 text-green-700",
  processing: "bg-amber-50 text-amber-700",
  failed: "bg-red-50 text-red-700",
};

export default function Library() {
  const [docs, setDocs] = useState([]);
  const [file, setFile] = useState(null);
  const [title, setTitle] = useState("");
  const [topic, setTopic] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState(null);
  const [previewDoc, setPreviewDoc] = useState(null);

  const load = () => api.get("/docs").then((r) => setDocs(r.data.docs));

  useEffect(() => {
    load().catch((err) => setError(errorText(err)));
  }, []);

  const upload = async (e) => {
    e.preventDefault();
    if (!file) return;

    setBusy(true);
    setError("");

    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("title", title);
      fd.append("topic", topic);

      await api.post("/docs", fd);

      setFile(null);
      setTitle("");
      setTopic("");
      e.target.reset();

      await load();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id) => {
    if (!window.confirm("Delete this document permanently?")) return;

    setDeleting(id);
    setError("");

    try {
      await api.delete(`/docs/${id}`);
      setDocs((prev) => prev.filter((d) => d._id !== id));

      if (previewDoc?._id === id) setPreviewDoc(null);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setDeleting(null);
    }
  };

  const field =
    "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100";

  return (
    <div className="min-h-screen bg-[#f5f7fc] px-4 py-8 sm:px-8 lg:px-12">
      <div className="mx-auto max-w-5xl">

        {/* Header */}
        <div className="mb-8">
          <p className="text-sm font-semibold uppercase tracking-wider text-indigo-600">
            Your workspace
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            My Library
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500 sm:text-base">
            Organize your study materials in one place. Upload your notes and
            let PrepPilot turn them into useful learning resources.
          </p>
        </div>

        {/* Upload Card */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
          <div className="mb-6">
            <h2 className="text-xl font-semibold text-slate-900">
              Upload study material
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Supported formats: PDF, TXT and Markdown · Maximum 50 MB
            </p>
          </div>

          <form onSubmit={upload} className="space-y-5">
            <label
              htmlFor="study-file"
              className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-indigo-200 bg-indigo-50/50 px-5 py-10 text-center transition hover:border-indigo-400 hover:bg-indigo-50"
            >
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-100 text-2xl text-indigo-600">
                ↑
              </div>

              <span className="text-base font-semibold text-slate-800">
                {file ? "File selected" : "Choose a file to upload"}
              </span>

              <span className="mt-2 max-w-full break-all text-sm text-slate-500">
                {file ? file.name : "Click here to browse your device"}
              </span>

              {file && (
                <span className="mt-1 text-xs text-slate-500">
                  {formatSize(file.size)}
                </span>
              )}

              <span className="mt-4 rounded-lg bg-white px-5 py-2 text-sm font-semibold text-indigo-600 shadow-sm ring-1 ring-indigo-200">
                Browse files
              </span>

              <input
                id="study-file"
                type="file"
                accept=".pdf,.txt,.md"
                required
                className="hidden"
                onChange={(e) => setFile(e.target.files[0] || null)}
              />
            </label>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Document title
                </label>
                <input
                  className={field}
                  placeholder="e.g. Operating Systems Notes"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Topic *
                </label>
                <input
                  className={field}
                  placeholder="e.g. DBMS, GenAI, DSA"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  required
                />
              </div>
            </div>

            {error && (
              <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={busy || !file || !topic.trim()}
              className="w-full rounded-xl bg-indigo-600 px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
            >
              {busy ? "Uploading and indexing..." : "Upload document →"}
            </button>
          </form>
        </div>

        {/* Documents */}
        <div className="mt-10">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Uploaded documents
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Your saved study materials
              </p>
            </div>

            <span className="rounded-full bg-indigo-100 px-3 py-1.5 text-sm font-semibold text-indigo-700">
              {docs.length} {docs.length === 1 ? "Document" : "Documents"}
            </span>
          </div>

          {docs.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-12 text-center">
              <div className="text-4xl">📚</div>
              <h3 className="mt-3 font-semibold text-slate-800">
                Your library is empty
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Upload your first study document to get started.
              </p>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {docs.map((d) => {
                const status = d.status || "ready";

                return (
                  <div
                    key={d._id}
                    className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                  >
                    <div className="flex items-start gap-4">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-xl">
                        📄
                      </div>

                      <div className="min-w-0 flex-1">
                        <h3 className="break-words font-semibold text-slate-900">
                          {d.title}
                        </h3>

                        <p className="mt-1 truncate text-xs text-slate-500">
                          {d.fileName || "Study document"}
                        </p>

                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700">
                            {d.topic}
                          </span>

                          <span
                            className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                              statusStyle[status] || statusStyle.failed
                            }`}
                          >
                            {status.charAt(0).toUpperCase() + status.slice(1)}
                          </span>
                        </div>

                        <div className="mt-3 space-y-1 text-xs text-slate-500">
                          <p>File size: {formatSize(d.fileSize)}</p>
                          <p>Uploaded: {formatDate(d.createdAt)}</p>
                          <p>Indexed passages: {d.chunkCount ?? 0}</p>
                        </div>

                        <div className="mt-4 flex flex-wrap gap-4">
                          {d.fileName?.toLowerCase().endsWith(".pdf") && (
                            <button
                              type="button"
                              onClick={() => setPreviewDoc(d)}
                              className="text-sm font-semibold text-indigo-600 hover:text-indigo-800"
                            >
                              Preview details
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => remove(d._id)}
                            disabled={deleting === d._id}
                            className="text-sm font-medium text-red-500 transition hover:text-red-700 disabled:opacity-50"
                          >
                            {deleting === d._id ? "Deleting..." : "Delete"}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* PDF preview information */}
        {previewDoc && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
            onClick={() => setPreviewDoc(null)}
          >
            <div
              className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-slate-900">
                  Document details
                </h2>
                <button
                  type="button"
                  onClick={() => setPreviewDoc(null)}
                  className="text-xl text-slate-500 hover:text-slate-900"
                  aria-label="Close preview"
                >
                  ✕
                </button>
              </div>

              <div className="mt-5 rounded-xl bg-indigo-50 p-5 text-center">
                <div className="text-4xl">📄</div>
                <p className="mt-2 break-words font-semibold text-slate-900">
                  {previewDoc.title}
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  {previewDoc.fileName}
                </p>
              </div>

              <div className="mt-4 space-y-2 text-sm text-slate-600">
                <p>Topic: {previewDoc.topic}</p>
                <p>Size: {formatSize(previewDoc.fileSize)}</p>
                <p>Uploaded: {formatDate(previewDoc.createdAt)}</p>
                <p>Status: {previewDoc.status || "Ready"}</p>
              </div>

              <p className="mt-4 text-xs text-slate-500">
                This shows document details only. Opening the actual PDF requires
                storing or serving the original file from the backend.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
