import { useAdminApi, useAdminData, useAdminInvalidate } from "@/admin/lib/adminApi";
import { initialValues, mapServerErrors, toPayload, validate } from "@/admin/lib/form";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import FormFields from "./FormFields";
import { useDebounced } from "./MediaLibrary";
import { useToast } from "./Toast";
import {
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
} from "./ui";

const ResourceForm = ({ config, item, onClose, onSaved }) => {
  const api = useAdminApi();
  const toast = useToast();
  const [values, setValues] = useState(() => initialValues(config.fields, item));
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const handleChange = (name, value) => {
    setValues((prev) => {
      const next = { ...prev };
      let cur = next;
      const keys = name.split(".");
      keys.slice(0, -1).forEach((k) => {
        cur[k] = { ...(cur[k] || {}) };
        cur = cur[k];
      });
      cur[keys[keys.length - 1]] = value;
      return next;
    });
    setErrors((prev) => (prev[name] ? { ...prev, [name]: undefined } : prev));
  };

  const submit = async () => {
    const found = validate(config.fields, values);
    if (Object.keys(found).length) {
      setErrors(found);
      toast.error("Please fix the highlighted fields");
      return;
    }
    setSaving(true);
    try {
      const payload = toPayload(config.fields, values);
      if (item) await api(`${config.endpoint}/${item._id}`, { method: "PATCH", body: payload });
      else await api(config.endpoint, { method: "POST", body: payload });
      toast.success(`${config.singular} ${item ? "updated" : "created"}`);
      onSaved();
    } catch (err) {
      const mapped = mapServerErrors(err);
      if (Object.keys(mapped).length) setErrors(mapped);
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={`${item ? "Edit" : "Add"} ${config.singular.toLowerCase()}`}
      size="xl"
      footer={
        <>
          <Button onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button variant="primary" onClick={submit} loading={saving}>
            {item ? "Save changes" : "Create"}
          </Button>
        </>
      }
    >
      <FormFields fields={config.fields} values={values} onChange={handleChange} errors={errors} />
    </Modal>
  );
};

const ResourcePage = ({ config }) => {
  const { endpoint, title, singular, icon, columns } = config;
  const api = useAdminApi();
  const invalidate = useAdminInvalidate();
  const toast = useToast();

  const [page, setPage] = useState(1);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [form, setForm] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [removing, setRemoving] = useState(false);
  const debouncedQ = useDebounced(q);

  const { data, error, isLoading, mutate } = useAdminData(endpoint, {
    page,
    limit: 10,
    q: debouncedQ,
    status,
  });

  useEffect(() => setPage(1), [debouncedQ, status, endpoint]);

  const items = Array.isArray(data?.data) ? data.data : [];

  const confirmDelete = async () => {
    setRemoving(true);
    try {
      await api(`${endpoint}/${deleting._id}`, { method: "DELETE" });
      toast.success(`${singular} deleted`);
      setDeleting(null);
      await invalidate(endpoint);
      await invalidate("/dashboard");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setRemoving(false);
    }
  };

  return (
    <div>
      <PageHeader
        title={title}
        icon={icon}
        subtitle={data?.meta ? `${data.meta.total} total` : undefined}
        actions={
          <Button variant="primary" onClick={() => setForm({ item: null })}>
            <Plus className="w-4 h-4" /> Add {singular.toLowerCase()}
          </Button>
        }
      />

      <div className="flex flex-col sm:flex-row gap-3 mb-4">
        <div className="flex-1">
          <SearchInput value={q} onChange={setQ} placeholder={`Search ${title.toLowerCase()}...`} />
        </div>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className={`${inputCls} sm:w-40`}
          aria-label="Filter by status"
        >
          <option value="">All statuses</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
        </select>
      </div>

      <Card className="overflow-hidden">
        {error ? (
          <ErrorState error={error} onRetry={() => mutate()} />
        ) : isLoading && !data ? (
          <FullSpinner />
        ) : items.length === 0 ? (
          <EmptyState
            message={`No ${title.toLowerCase()} found.`}
            action={
              <Button variant="primary" onClick={() => setForm({ item: null })}>
                <Plus className="w-4 h-4" /> Add {singular.toLowerCase()}
              </Button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-gray-400 border-b border-white/10">
                  {columns.map((c) => (
                    <th key={c.label} className="px-4 py-3 font-medium whitespace-nowrap">
                      {c.label}
                    </th>
                  ))}
                  <th className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item._id} className="border-b border-white/5 last:border-0 hover:bg-white/[0.03]">
                    {columns.map((c) => (
                      <td key={c.label} className="px-4 py-3 align-middle">
                        {c.render(item)}
                      </td>
                    ))}
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        <Button size="sm" onClick={() => setForm({ item })} aria-label={`Edit ${singular}`}>
                          <Pencil className="w-3.5 h-3.5" /> Edit
                        </Button>
                        <Button size="sm" variant="danger" onClick={() => setDeleting(item)} aria-label={`Delete ${singular}`}>
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Pagination meta={data?.meta} onPage={setPage} />

      {form && (
        <ResourceForm
          key={form.item?._id || "new"}
          config={config}
          item={form.item}
          onClose={() => setForm(null)}
          onSaved={async () => {
            setForm(null);
            await invalidate(endpoint);
            await invalidate("/dashboard");
          }}
        />
      )}

      <ConfirmDialog
        open={!!deleting}
        message={`Delete this ${singular.toLowerCase()}? This cannot be undone.`}
        loading={removing}
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
};

export default ResourcePage;
