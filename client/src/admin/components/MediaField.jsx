import { useOpenMedia } from "@/admin/lib/adminApi";
import { FileText, Library, X } from "lucide-react";
import { useState } from "react";
import { MediaGrid, mediaLimitsLabel, MediaThumb, UploadButton } from "./MediaLibrary";
import { useToast } from "./Toast";
import { Button, Modal } from "./ui";

const MediaPicker = ({ open, onClose, kind, purpose, multiple, selected, onConfirm }) => {
  const [picked, setPicked] = useState(selected);
  const [refreshKey, setRefreshKey] = useState(0);

  const toggle = (media) => {
    setPicked((prev) => {
      const exists = prev.some((m) => m._id === media._id);
      if (multiple) return exists ? prev.filter((m) => m._id !== media._id) : [...prev, media];
      return exists ? [] : [media];
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Select media"
      size="xl"
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" onClick={() => onConfirm(picked)}>
            Use {picked.length ? `(${picked.length})` : "selection"}
          </Button>
        </>
      }
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <p className="text-xs text-gray-500">{mediaLimitsLabel(kind)}</p>
        <UploadButton
          kind={kind}
          purpose={purpose}
          multiple={multiple}
          onUploaded={(items) => {
            setRefreshKey((k) => k + 1);
            setPicked((prev) => (multiple ? [...prev, ...items] : [items[0]]));
          }}
        />
      </div>
      <MediaGrid
        kind={kind}
        selectedIds={picked.map((m) => m._id)}
        onSelect={toggle}
        refreshKey={refreshKey}
      />
    </Modal>
  );
};

const MediaField = ({ value, onChange, kind = "image", purpose = "misc", multiple = false }) => {
  const [open, setOpen] = useState(false);
  const openMedia = useOpenMedia();
  const toast = useToast();
  const items = multiple ? value || [] : value ? [value] : [];

  const remove = (id) => {
    if (multiple) onChange(items.filter((m) => m._id !== id));
    else onChange(null);
  };

  return (
    <div>
      {items.length > 0 && (
        <div className="grid grid-cols-3 sm:grid-cols-5 gap-3 mb-3">
          {items.map((m) => (
            <div key={m._id} className="relative rounded-lg overflow-hidden border border-white/10">
              <div className="aspect-square">
                <MediaThumb media={m} />
              </div>
              {m.kind === "document" && (
                <button
                  type="button"
                  onClick={() => openMedia(m).catch((err) => toast.error(err.message))}
                  className="absolute bottom-0 inset-x-0 bg-black/70 text-[10px] text-center py-1 text-gray-200 flex items-center justify-center gap-1"
                >
                  <FileText className="w-3 h-3" /> Open
                </button>
              )}
              <button
                type="button"
                onClick={() => remove(m._id)}
                className="absolute top-1 right-1 bg-black/70 hover:bg-black rounded-full p-1"
                aria-label="Remove"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      )}
      <Button size="sm" onClick={() => setOpen(true)}>
        <Library className="w-4 h-4" />
        {items.length ? "Change / add" : "Choose or upload"}
      </Button>
      {open && (
        <MediaPicker
          open
          kind={kind}
          purpose={purpose}
          multiple={multiple}
          selected={items}
          onClose={() => setOpen(false)}
          onConfirm={(picked) => {
            onChange(multiple ? picked : picked[0] || null);
            setOpen(false);
          }}
        />
      )}
    </div>
  );
};

export default MediaField;
