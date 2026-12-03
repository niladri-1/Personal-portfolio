import { useAdminApi } from "@/admin/lib/adminApi";
import { useCallback } from "react";

export const MEDIA_LIMITS = {
  image: {
    accept: "image/jpeg,image/png,image/webp,image/avif,image/gif",
    maxBytes: 5 * 1024 * 1024,
    label: "JPG, PNG, WEBP, AVIF or GIF up to 5 MB",
  },
  document: {
    accept: "application/pdf",
    maxBytes: 10 * 1024 * 1024,
    label: "PDF up to 10 MB",
  },
};

export const acceptFor = (kind) =>
  kind === "any"
    ? `${MEDIA_LIMITS.image.accept},${MEDIA_LIMITS.document.accept}`
    : MEDIA_LIMITS[kind].accept;

export const detectKind = (file) => {
  if (file.type === "application/pdf") return "document";
  if (MEDIA_LIMITS.image.accept.split(",").includes(file.type)) return "image";
  return null;
};

const xhrUpload = (url, formData, onProgress) =>
  new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", url);
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) onProgress(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () => {
      let json = {};
      try {
        json = JSON.parse(xhr.responseText);
      } catch {
        /* ignore */
      }
      if (xhr.status >= 200 && xhr.status < 300) resolve(json);
      else reject(new Error(json?.error?.message || "Upload to storage failed"));
    };
    xhr.onerror = () => reject(new Error("Network error during upload"));
    xhr.send(formData);
  });

export const useUploader = () => {
  const api = useAdminApi();

  return useCallback(
    async (file, { purpose = "misc", alt = "", allowedKind = "any" } = {}, onProgress) => {
      const kind = detectKind(file);
      if (!kind) throw new Error(`${file.name}: unsupported file type`);
      if (allowedKind !== "any" && kind !== allowedKind) {
        throw new Error(`${file.name}: only ${allowedKind} files are allowed here`);
      }
      if (file.size > MEDIA_LIMITS[kind].maxBytes) {
        throw new Error(`${file.name}: exceeds ${MEDIA_LIMITS[kind].label}`);
      }

      const { data: sign } = await api("/media/sign", {
        method: "POST",
        body: { kind, purpose, filename: file.name },
      });

      const form = new FormData();
      Object.entries(sign.fields).forEach(([k, v]) => form.append(k, v));
      form.append("file", file);

      const uploaded = await xhrUpload(sign.uploadUrl, form, onProgress);

      const { data } = await api("/media/register", {
        method: "POST",
        body: {
          publicId: uploaded.public_id,
          kind,
          purpose,
          alt,
          originalFilename: file.name,
        },
      });
      return data;
    },
    [api],
  );
};
