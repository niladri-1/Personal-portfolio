import { API_BASE, apiRequest, ApiError } from "@/services/api";
import { useAuth } from "@clerk/react";
import { useCallback } from "react";
import useSWR, { useSWRConfig } from "swr";

export const useAdminApi = () => {
  const { getToken } = useAuth();

  return useCallback(
    async (path, options = {}) => {
      const token = await getToken();
      if (!token) throw new ApiError(401, "Session expired. Please sign in again.");
      return apiRequest(`/admin${path}`, { ...options, token });
    },
    [getToken],
  );
};

export const useAdminData = (path, query) => {
  const api = useAdminApi();
  const queryKey = query ? JSON.stringify(query) : "";

  return useSWR(path ? ["admin", path, queryKey] : null, () => api(path, { query }), {
    revalidateOnFocus: false,
    keepPreviousData: true,
    shouldRetryOnError: false,
  });
};

export const useAdminInvalidate = () => {
  const { mutate } = useSWRConfig();

  return useCallback(
    (prefix = "") =>
      mutate(
        (key) => Array.isArray(key) && key[0] === "admin" && key[1].startsWith(prefix),
        undefined,
        { revalidate: true },
      ),
    [mutate],
  );
};

export const useOpenMedia = () => {
  const { getToken } = useAuth();

  return useCallback(
    async (media) => {
      if (media.kind !== "document") {
        window.open(media.secureUrl, "_blank", "noopener,noreferrer");
        return;
      }

      const win = window.open("", "_blank");
      try {
        const token = await getToken();
        const res = await fetch(`${API_BASE}/admin/media/${media._id}/file`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) {
          let message = "Unable to open this document";
          try {
            message = (await res.json()).message || message;
          } catch {
            /* keep default */
          }
          throw new Error(message);
        }
        const blob = await res.blob();
        const url = URL.createObjectURL(new Blob([blob], { type: "application/pdf" }));
        if (win) win.location.href = url;
        else window.open(url, "_blank");
        setTimeout(() => URL.revokeObjectURL(url), 60000);
      } catch (err) {
        if (win) win.close();
        throw err;
      }
    },
    [getToken],
  );
};
