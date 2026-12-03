import { useAdminApi, useAdminInvalidate, useOpenMedia } from "@/admin/lib/adminApi";
import { MediaGrid, MediaThumb, UploadButton, mediaLimitsLabel } from "@/admin/components/MediaLibrary";
import { useToast } from "@/admin/components/Toast";
import { Button, ConfirmDialog, Field, inputCls, Modal, PageHeader } from "@/admin/components/ui";
import { formatBytes, formatDateTime } from "@/utils/format";
import { ExternalLink, Images, Trash2 } from "lucide-react";
import { useState } from "react";

const MediaDetail = ({ media, onClose, onChanged }) => {
  const api = useAdminApi();
  const toast = useToast();
  const openMedia = useOpenMedia();
  const [alt, setAlt] = useState(media.alt || "");
  const [saving, setSaving] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [removing, setRemoving] = useState(false);

  const saveAlt = async () => {
    setSaving(true);
    try {
      await api(`/media/${media._id}`, { method: "PATCH", body: { alt } });
      toast.success("Saved");
      onChanged();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    setRemoving(true);
    try {
      await api(`/media/${media._id}`, { method: "DELETE" });
      toast.success("Media deleted");
      onChanged();
      onClose();
    } catch (err) {
      toast.error(err.message);
      setConfirm(false);
    } finally {
      setRemoving(false);
    }
  };

  const rows = [
    ["Filename", media.originalFilename || "—"],
    ["Type", `${media.kind} (${media.format || "?"})`],
    ["Size", formatBytes(media.bytes)],
    ["Dimensions", media.width ? `${media.width} × ${media.height}` : "—"],
    ["Folder", media.folder],
    ["Public ID", media.publicId],
    ["Uploaded", formatDateTime(media.createdAt)],
  ];

  return (
    <>
      <Modal
        open
        onClose={onClose}
        title="Media details"
        footer={
          <>
            <Button variant="danger" onClick={() => setConfirm(true)}>
              <Trash2 className="w-4 h-4" /> Delete
            </Button>
            <Button onClick={() => openMedia(media).catch((err) => toast.error(err.message))}>
              <ExternalLink className="w-4 h-4" /> Open
            </Button>
          </>
        }
      >
        <div className="grid md:grid-cols-[240px,1fr] gap-6">
          <div className="aspect-square rounded-lg overflow-hidden border border-white/10">
            <MediaThumb media={media} />
          </div>
          <div className="space-y-4">
            <dl className="text-sm space-y-1.5">
              {rows.map(([k, v]) => (
                <div key={k} className="flex gap-3">
                  <dt className="w-24 text-gray-500 flex-shrink-0">{k}</dt>
                  <dd className="text-gray-200 break-all">{v}</dd>
                </div>
              ))}
            </dl>
            <Field label="Alt text">
              <div className="flex gap-2">
                <input value={alt} onChange={(e) => setAlt(e.target.value)} maxLength={200} placeholder="Describe the image for screen readers, e.g. Portrait photo" className={inputCls} />
                <Button onClick={saveAlt} loading={saving} disabled={alt === (media.alt || "")}>
                  Save
                </Button>
              </div>
            </Field>
          </div>
        </div>
      </Modal>
      <ConfirmDialog
        open={confirm}
        message="Delete this file from Cloudinary? Deletion is blocked if the file is still used by any content."
        loading={removing}
        onConfirm={remove}
        onCancel={() => setConfirm(false)}
      />
    </>
  );
};

const MediaPage = () => {
  const invalidate = useAdminInvalidate();
  const [selected, setSelected] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const refresh = async () => {
    setRefreshKey((k) => k + 1);
    await invalidate("/media");
  };

  return (
    <div>
      <PageHeader
        title="Media"
        icon={Images}
        subtitle={mediaLimitsLabel("any")}
        actions={<UploadButton kind="any" purpose="misc" onUploaded={refresh} />}
      />
      <MediaGrid kind="any" onSelect={setSelected} refreshKey={refreshKey} />
      {selected && (
        <MediaDetail
          key={selected._id}
          media={selected}
          onClose={() => setSelected(null)}
          onChanged={refresh}
        />
      )}
    </div>
  );
};

export default MediaPage;
