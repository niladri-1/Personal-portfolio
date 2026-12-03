import { useAdminApi, useAdminData, useAdminInvalidate } from "@/admin/lib/adminApi";
import { useDebounced } from "@/admin/components/MediaLibrary";
import { useToast } from "@/admin/components/Toast";
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  FullSpinner,
  inputCls,
  Modal,
  PageHeader,
  Pagination,
  SearchInput,
} from "@/admin/components/ui";
import { formatDateTime } from "@/utils/format";
import { Mail, MailOpen, Reply, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";

const TONES = { unread: "blue", read: "gray", replied: "green" };

const MessagesPage = () => {
  const api = useAdminApi();
  const invalidate = useAdminInvalidate();
  const toast = useToast();

  const [page, setPage] = useState(1);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [open, setOpen] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);
  const debouncedQ = useDebounced(q);

  const { data, error, isLoading, mutate } = useAdminData("/messages", {
    page,
    limit: 15,
    q: debouncedQ,
    status,
  });

  useEffect(() => setPage(1), [debouncedQ, status]);

  const items = Array.isArray(data?.data) ? data.data : [];

  const refresh = async () => {
    await invalidate("/messages");
    await invalidate("/dashboard");
  };

  const setMessageStatus = async (message, next, { silent } = {}) => {
    try {
      const res = await api(`/messages/${message._id}`, { method: "PATCH", body: { status: next } });
      setOpen((cur) => (cur && cur._id === message._id ? { ...cur, ...res.data } : cur));
      if (!silent) toast.success(`Marked as ${next}`);
      await refresh();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const openMessage = (message) => {
    setOpen(message);
    if (message.status === "unread") setMessageStatus(message, "read", { silent: true });
  };

  const confirmDelete = async () => {
    setBusy(true);
    try {
      await api(`/messages/${deleting._id}`, { method: "DELETE" });
      toast.success("Message deleted");
      setDeleting(null);
      setOpen(null);
      await refresh();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Messages"
        icon={Mail}
        subtitle={data?.meta ? `${data.meta.total} messages` : undefined}
      />

      <div className="flex flex-col sm:flex-row gap-3 mb-4">
        <div className="flex-1">
          <SearchInput value={q} onChange={setQ} placeholder="Search name, email, subject or message..." />
        </div>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className={`${inputCls} sm:w-40`}
          aria-label="Filter by status"
        >
          <option value="">All</option>
          <option value="unread">Unread</option>
          <option value="read">Read</option>
          <option value="replied">Replied</option>
        </select>
      </div>

      <Card className="overflow-hidden">
        {error ? (
          <ErrorState error={error} onRetry={() => mutate()} />
        ) : isLoading && !data ? (
          <FullSpinner />
        ) : items.length === 0 ? (
          <EmptyState message="No messages found." />
        ) : (
          <ul className="divide-y divide-white/5">
            {items.map((m) => (
              <li key={m._id}>
                <button
                  type="button"
                  onClick={() => openMessage(m)}
                  className="w-full text-left px-4 py-3 hover:bg-white/[0.03] flex items-start gap-3"
                >
                  <span
                    className={`mt-2 w-2 h-2 rounded-full flex-shrink-0 ${
                      m.status === "unread" ? "bg-sky-400" : "bg-transparent"
                    }`}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className={`text-sm ${m.status === "unread" ? "font-semibold text-white" : "text-gray-300"}`}>
                        {m.name} <span className="text-gray-500 font-normal">&lt;{m.email}&gt;</span>
                      </span>
                      <span className="text-xs text-gray-500">{formatDateTime(m.createdAt)}</span>
                    </div>
                    <p className="text-sm text-gray-300 truncate">{m.subject}</p>
                    <p className="text-xs text-gray-500 truncate">{m.message}</p>
                  </div>
                  <Badge tone={TONES[m.status]}>{m.status}</Badge>
                </button>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Pagination meta={data?.meta} onPage={setPage} />

      <Modal
        open={!!open}
        onClose={() => setOpen(null)}
        title={open?.subject || "Message"}
        footer={
          open && (
            <>
              <Button variant="danger" onClick={() => setDeleting(open)}>
                <Trash2 className="w-4 h-4" /> Delete
              </Button>
              {open.status === "unread" ? (
                <Button onClick={() => setMessageStatus(open, "read")}>
                  <MailOpen className="w-4 h-4" /> Mark read
                </Button>
              ) : (
                <Button onClick={() => setMessageStatus(open, "unread")}>
                  <Mail className="w-4 h-4" /> Mark unread
                </Button>
              )}
              <a
                href={`mailto:${open.email}?subject=${encodeURIComponent(`Re: ${open.subject}`)}`}
                onClick={() => open.status !== "replied" && setMessageStatus(open, "replied", { silent: true })}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm rounded-lg font-medium bg-white text-black hover:bg-gray-200"
              >
                <Reply className="w-4 h-4" /> Reply
              </a>
            </>
          )
        }
      >
        {open && (
          <div className="space-y-4 text-sm">
            <div className="grid sm:grid-cols-2 gap-3 text-gray-400">
              <p>
                From: <span className="text-white">{open.name}</span>
              </p>
              <p>
                Email: <span className="text-white">{open.email}</span>
              </p>
              <p>
                Received: <span className="text-white">{formatDateTime(open.createdAt)}</span>
              </p>
              <p>
                Status: <Badge tone={TONES[open.status]}>{open.status}</Badge>
              </p>
            </div>
            <p className="whitespace-pre-wrap leading-relaxed text-gray-200 bg-black/30 border border-white/10 rounded-lg p-4">
              {open.message}
            </p>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!deleting}
        message="Delete this message permanently?"
        loading={busy}
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
};

export default MessagesPage;
