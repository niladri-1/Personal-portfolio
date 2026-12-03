import { useAdminApi, useAdminData, useAdminInvalidate } from "@/admin/lib/adminApi";
import { initialValues, mapServerErrors, setIn, toPayload, validate } from "@/admin/lib/form";
import { useEffect, useState } from "react";
import FormFields from "./FormFields";
import { useToast } from "./Toast";
import { Button, Card, ErrorState, FullSpinner, PageHeader } from "./ui";

const Editor = ({ config, data }) => {
  const api = useAdminApi();
  const invalidate = useAdminInvalidate();
  const toast = useToast();
  const [values, setValues] = useState(() => initialValues(config.fields, data));
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if (!dirty) return undefined;
    const warn = (e) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const handleChange = (name, value) => {
    setValues((prev) => setIn(prev, name, value));
    setErrors((prev) => (prev[name] ? { ...prev, [name]: undefined } : prev));
    setDirty(true);
  };

  const save = async () => {
    const found = validate(config.fields, values);
    if (Object.keys(found).length) {
      setErrors(found);
      toast.error("Please fix the highlighted fields");
      return;
    }
    setSaving(true);
    try {
      const res = await api(config.endpoint, { method: "PUT", body: toPayload(config.fields, values) });
      setValues(initialValues(config.fields, res.data));
      setDirty(false);
      toast.success(`${config.title} saved`);
      await invalidate(config.endpoint);
    } catch (err) {
      const mapped = mapServerErrors(err);
      if (Object.keys(mapped).length) setErrors(mapped);
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader
        title={config.title}
        icon={config.icon}
        subtitle={config.subtitle}
        actions={
          <Button variant="primary" onClick={save} loading={saving} disabled={!dirty}>
            Save changes
          </Button>
        }
      />
      <Card className="p-5">
        <FormFields fields={config.fields} values={values} onChange={handleChange} errors={errors} />
      </Card>
    </div>
  );
};

const SingletonForm = ({ config }) => {
  const { data, error, isLoading, mutate } = useAdminData(config.endpoint);

  if (error) return <ErrorState error={error} onRetry={() => mutate()} />;
  if (isLoading || !data) return <FullSpinner />;

  const doc = data.data && !Array.isArray(data.data) && typeof data.data === "object" ? data.data : {};
  return <Editor key={`${config.title}:${doc.updatedAt || "new"}`} config={config} data={doc} />;
};

export default SingletonForm;
