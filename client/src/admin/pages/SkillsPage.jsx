import { useAdminApi, useAdminData, useAdminInvalidate } from "@/admin/lib/adminApi";
import { emptyItem, initialValues, mapServerErrors, toPayload, validate } from "@/admin/lib/form";
import FormFields from "@/admin/components/FormFields";
import { useToast } from "@/admin/components/Toast";
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  ErrorState,
  FullSpinner,
  Modal,
  PageHeader,
} from "@/admin/components/ui";
import { CATEGORY_ICON_OPTIONS, CategoryIcon, SKILL_ICON_OPTIONS, SkillIcon } from "@/components/SkillIcon";
import { Pencil, Plus, Trash2, Wrench } from "lucide-react";
import { useState } from "react";

const categoryFields = [
  { name: "name", label: "Category name", type: "text", required: true, maxLength: 80, placeholder: "e.g. Frontend Development" },
  { name: "iconKey", label: "Icon", type: "select", required: true, default: "code", options: CATEGORY_ICON_OPTIONS, placeholder: "Choose an icon" },
  { name: "order", label: "Display order", type: "number", min: 0, default: 0, placeholder: "0", help: "Lower numbers appear first" },
  { name: "visible", label: "Visibility", type: "checkbox", default: true, checkboxLabel: "Visible on portfolio" },
];

const buildSkillFields = (categories) => [
  { name: "name", label: "Skill name", type: "text", required: true, maxLength: 60, placeholder: "e.g. React" },
  {
    name: "category",
    label: "Category",
    type: "select",
    required: true,
    placeholder: "Select a category",
    options: categories.map((c) => ({ value: c._id, label: c.name })),
  },
  { name: "iconKey", label: "Built-in icon", type: "select", options: SKILL_ICON_OPTIONS, placeholder: "Choose an icon (optional)" },
  { name: "customIcon", label: "Custom icon (overrides built-in)", type: "media", mediaKind: "image", purpose: "misc", help: "Upload your own logo if the built-in icons do not include your skill" },
  { name: "order", label: "Display order", type: "number", min: 0, default: 0, placeholder: "0", help: "Lower numbers appear first" },
  { name: "visible", label: "Visibility", type: "checkbox", default: true, checkboxLabel: "Visible on portfolio" },
];

const EntityForm = ({ title, fields, item, endpoint, defaults, onClose, onSaved }) => {
  const api = useAdminApi();
  const toast = useToast();
  const [values, setValues] = useState(() => ({
    ...initialValues(fields, item),
    ...(item ? {} : defaults),
  }));
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const save = async () => {
    const found = validate(fields, values);
    if (Object.keys(found).length) {
      setErrors(found);
      return;
    }
    setSaving(true);
    try {
      const body = toPayload(fields, values);
      if (item) await api(`${endpoint}/${item._id}`, { method: "PATCH", body });
      else await api(endpoint, { method: "POST", body });
      toast.success("Saved");
      onSaved();
    } catch (err) {
      setErrors(mapServerErrors(err));
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={`${item ? "Edit" : "Add"} ${title}`}
      size="md"
      footer={
        <>
          <Button onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button variant="primary" onClick={save} loading={saving}>
            Save
          </Button>
        </>
      }
    >
      <FormFields
        fields={fields}
        values={values}
        errors={errors}
        onChange={(n, v) => setValues((prev) => ({ ...prev, [n]: v }))}
      />
    </Modal>
  );
};

const SkillsPage = () => {
  const api = useAdminApi();
  const invalidate = useAdminInvalidate();
  const toast = useToast();
  const { data, error, isLoading, mutate } = useAdminData("/skills");
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [removing, setRemoving] = useState(false);

  if (error) return <ErrorState error={error} onRetry={() => mutate()} />;
  if (isLoading || !data) return <FullSpinner />;

  const { categories = [], skills = [] } = data.data;
  const activeId = selected && categories.some((c) => c._id === selected) ? selected : categories[0]?._id;
  const active = categories.find((c) => c._id === activeId);
  const activeSkills = skills.filter((s) => (s.category?._id || s.category) === activeId);

  const refresh = async () => {
    setForm(null);
    await invalidate("/skills");
    await invalidate("/dashboard");
  };

  const confirmDelete = async () => {
    setRemoving(true);
    try {
      const base = deleting.type === "category" ? "/skill-categories" : "/skills";
      await api(`${base}/${deleting.item._id}`, { method: "DELETE" });
      toast.success("Deleted");
      setDeleting(null);
      await refresh();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setRemoving(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Skills"
        icon={Wrench}
        subtitle={`${categories.length} categories · ${skills.length} skills`}
        actions={
          <Button variant="primary" onClick={() => setForm({ type: "category", item: null })}>
            <Plus className="w-4 h-4" /> Add category
          </Button>
        }
      />

      <div className="grid lg:grid-cols-[280px,1fr] gap-6">
        <Card className="p-2 h-fit">
          {categories.length === 0 && <p className="p-4 text-sm text-gray-500">No categories yet.</p>}
          {categories.map((c) => (
            <div
              key={c._id}
              className={`flex items-center gap-2 rounded-lg px-3 py-2 cursor-pointer ${
                c._id === activeId ? "bg-white/10" : "hover:bg-white/5"
              }`}
              onClick={() => setSelected(c._id)}
            >
              <span className="text-gray-300">
                <CategoryIcon iconKey={c.iconKey} />
              </span>
              <span className="flex-1 text-sm truncate">{c.name}</span>
              {!c.visible && <Badge tone="yellow">hidden</Badge>}
            </div>
          ))}
        </Card>

        <div>
          {active ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <h2 className="text-xl font-semibold">{active.name}</h2>
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => setForm({ type: "category", item: active })}>
                    <Pencil className="w-3.5 h-3.5" /> Edit category
                  </Button>
                  <Button size="sm" variant="danger" onClick={() => setDeleting({ type: "category", item: active })}>
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                  <Button size="sm" variant="primary" onClick={() => setForm({ type: "skill", item: null })}>
                    <Plus className="w-3.5 h-3.5" /> Add skill
                  </Button>
                </div>
              </div>

              <Card className="divide-y divide-white/5">
                {activeSkills.length === 0 && <p className="p-5 text-sm text-gray-500">No skills in this category.</p>}
                {activeSkills.map((s) => (
                  <div key={s._id} className="flex items-center gap-3 px-4 py-3">
                    <span className="text-gray-300 w-6 flex justify-center">
                      <SkillIcon iconKey={s.iconKey} customIcon={s.customIcon} />
                    </span>
                    <span className="flex-1 text-sm">{s.name}</span>
                    <span className="text-xs text-gray-500">#{s.order}</span>
                    {!s.visible && <Badge tone="yellow">hidden</Badge>}
                    <Button size="sm" onClick={() => setForm({ type: "skill", item: s })}>
                      <Pencil className="w-3.5 h-3.5" />
                    </Button>
                    <Button size="sm" variant="danger" onClick={() => setDeleting({ type: "skill", item: s })}>
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                ))}
              </Card>
            </>
          ) : (
            <p className="text-gray-500">Create a category to start adding skills.</p>
          )}
        </div>
      </div>

      {form?.type === "category" && (
        <EntityForm
          key={form.item?._id || "new-category"}
          title="category"
          fields={categoryFields}
          item={form.item}
          endpoint="/skill-categories"
          defaults={emptyItem(categoryFields)}
          onClose={() => setForm(null)}
          onSaved={refresh}
        />
      )}
      {form?.type === "skill" && (
        <EntityForm
          key={form.item?._id || "new-skill"}
          title="skill"
          fields={buildSkillFields(categories)}
          item={form.item ? { ...form.item, category: form.item.category?._id || form.item.category } : null}
          endpoint="/skills"
          defaults={{ ...emptyItem(buildSkillFields(categories)), category: activeId }}
          onClose={() => setForm(null)}
          onSaved={refresh}
        />
      )}

      <ConfirmDialog
        open={!!deleting}
        message={
          deleting?.type === "category"
            ? "Delete this category? It must be empty."
            : "Delete this skill? This cannot be undone."
        }
        loading={removing}
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
};

export default SkillsPage;
