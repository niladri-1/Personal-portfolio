import { useAdminData } from "@/admin/lib/adminApi";
import { acceptFor, MEDIA_LIMITS, useUploader } from "@/admin/lib/upload";
import { formatBytes, optimizeImage } from "@/utils/format";
import { Check, FileText, Upload } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useToast } from "./Toast";
import { Button, EmptyState, ErrorState, FullSpinner, inputCls, Pagination, SearchInput } from "./ui";

export const useDebounced = (value, delay = 350) => {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return v;
};

export const MediaThumb = ({ media, className = "w-full h-full" }) =>
  media.kind === "image" ? (
    <img
      src={optimizeImage(media.secureUrl, 300)}
      alt={media.alt || media.originalFilename}
      loading="lazy"
      className={`${className} object-cover`}
    />
  ) : (
    <div className={`${className} flex flex-col items-center justify-center gap-1 bg-gray-800 text-gray-400`}>
      <FileText className="w-8 h-8" />
      <span className="text-[10px] uppercase">{media.format || "file"}</span>
    </div>
  );

export const UploadButton = ({ kind = "any", purpose = "misc", multiple = true, onUploaded, label = "Upload" }) => {
  const inputRef = useRef(null);
  const upload = useUploader();
  const toast = useToast();
  const [progress, setProgress] = useState(null);

  const handleFiles = async (event) => {
    const files = Array.from(event.target.files || []);
    event.target.value = "";
    const done = [];
    for (let i = 0; i < files.length; i += 1) {
      try {
        setProgress({ index: i + 1, total: files.length, pct: 0 });
        const media = await upload(files[i], { purpose, allowedKind: kind }, (pct) =>
          setProgress({ index: i + 1, total: files.length, pct }),
        );
        done.push(media);
      } catch (err) {
        toast.error(err.message);
      }
    }
    setProgress(null);
    if (done.length) {
      toast.success(`${done.length} file${done.length > 1 ? "s" : ""} uploaded`);
      onUploaded?.(done);
    }
  };

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        hidden
        multiple={multiple}
        accept={acceptFor(kind)}
        onChange={handleFiles}
      />
      <Button variant="primary" onClick={() => inputRef.current?.click()} disabled={!!progress}>
        <Upload className="w-4 h-4" />
        {progress ? `Uploading ${progress.index}/${progress.total} · ${progress.pct}%` : label}
      </Button>
    </>
  );
};

export const MediaGrid = ({ kind = "any", selectedIds = [], onSelect, refreshKey }) => {
  const [page, setPage] = useState(1);
  const [q, setQ] = useState("");
  const [purpose, setPurpose] = useState("");
  const debouncedQ = useDebounced(q);

  const query = {
    page,
    limit: 24,
    q: debouncedQ,
    purpose,
    kind: kind === "any" ? "" : kind,
    r: refreshKey,
  };
  const { data, error, isLoading, mutate } = useAdminData("/media", query);

  useEffect(() => setPage(1), [debouncedQ, purpose, kind]);

  const items = Array.isArray(data?.data) ? data.data : [];

  return (
    <div>
      <div className="flex flex-col sm:flex-row gap-3 mb-4">
        <div className="flex-1">
          <SearchInput value={q} onChange={setQ} placeholder="Search by filename..." />
        </div>
        <select
          value={purpose}
          onChange={(e) => setPurpose(e.target.value)}
          className={`${inputCls} sm:w-44`}
          aria-label="Filter by folder"
        >
          <option value="">All folders</option>
          {["profile", "projects", "certificates", "experience", "education", "settings", "misc"].map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
      </div>

      {error ? (
        <ErrorState error={error} onRetry={() => mutate()} />
      ) : isLoading && !data ? (
        <FullSpinner />
      ) : items.length === 0 ? (
        <EmptyState message="No media found." />
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
          {items.map((m) => {
            const selected = selectedIds.includes(m._id);
            return (
              <button
                key={m._id}
                type="button"
                onClick={() => onSelect(m)}
                className={`group relative text-left rounded-lg overflow-hidden border transition-colors ${
                  selected ? "border-white" : "border-white/10 hover:border-white/30"
                }`}
              >
                <div className="aspect-square">
                  <MediaThumb media={m} />
                </div>
                {selected && (
                  <span className="absolute top-2 right-2 bg-white text-black rounded-full p-1">
                    <Check className="w-3 h-3" />
                  </span>
                )}
                <div className="px-2 py-1.5 bg-black/60">
                  <p className="text-xs text-gray-300 truncate">{m.originalFilename || m.publicId}</p>
                  <p className="text-[10px] text-gray-500">{formatBytes(m.bytes)}</p>
                </div>
              </button>
            );
          })}
        </div>
      )}
      <Pagination meta={data?.meta} onPage={setPage} />
    </div>
  );
};

export const mediaLimitsLabel = (kind) =>
  kind === "any"
    ? `${MEDIA_LIMITS.image.label}; ${MEDIA_LIMITS.document.label}`
    : MEDIA_LIMITS[kind].label;
