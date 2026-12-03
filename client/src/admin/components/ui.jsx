import { AlertTriangle, ChevronLeft, ChevronRight, Loader2, Search, X } from "lucide-react";
import { useEffect } from "react";

export const inputCls =
  "w-full bg-gray-800/50 border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-white/30 focus:ring-1 focus:ring-white/20 disabled:opacity-50 transition-colors";

export const Spinner = ({ className = "w-5 h-5" }) => (
  <Loader2 className={`${className} animate-spin`} aria-hidden="true" />
);

export const FullSpinner = ({ label = "Loading..." }) => (
  <div className="flex flex-col items-center justify-center gap-3 py-24 text-gray-400" role="status">
    <Spinner className="w-8 h-8" />
    <span className="text-sm">{label}</span>
  </div>
);

const BUTTON_STYLES = {
  primary: "bg-white text-black hover:bg-gray-200",
  secondary: "bg-white/10 text-white hover:bg-white/20",
  danger: "bg-red-500/20 text-red-300 hover:bg-red-500/30",
  ghost: "text-gray-300 hover:bg-white/10 hover:text-white",
};

export const Button = ({
  variant = "secondary",
  size = "md",
  loading = false,
  disabled,
  className = "",
  children,
  ...props
}) => (
  <button
    type="button"
    disabled={disabled || loading}
    className={`inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
      size === "sm" ? "px-3 py-1.5 text-xs" : "px-4 py-2 text-sm"
    } ${BUTTON_STYLES[variant]} ${className}`}
    {...props}
  >
    {loading && <Spinner className="w-4 h-4" />}
    {children}
  </button>
);

export const Field = ({ label, error, help, required, htmlFor, className = "", children }) => (
  <div className={className}>
    {label && (
      <label htmlFor={htmlFor} className="block text-sm font-medium text-gray-300 mb-1.5">
        {label}
        {required && <span className="text-red-400 ml-0.5">*</span>}
      </label>
    )}
    {children}
    {help && !error && <p className="text-xs text-gray-500 mt-1">{help}</p>}
    {error && (
      <p className="text-xs text-red-400 mt-1" role="alert">
        {error}
      </p>
    )}
  </div>
);

export const Badge = ({ tone = "gray", children }) => {
  const tones = {
    gray: "bg-white/10 text-gray-300",
    green: "bg-emerald-500/20 text-emerald-300",
    yellow: "bg-amber-500/20 text-amber-300",
    red: "bg-red-500/20 text-red-300",
    blue: "bg-sky-500/20 text-sky-300",
  };
  return (
    <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${tones[tone]}`}>
      {children}
    </span>
  );
};

export const Modal = ({ open, onClose, title, size = "lg", footer, children }) => {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open) return null;

  const widths = { sm: "max-w-md", md: "max-w-xl", lg: "max-w-3xl", xl: "max-w-5xl" };

  return (
    <div className="fixed inset-0 z-[60] flex items-start sm:items-center justify-center p-3 sm:p-6">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`relative w-full ${widths[size]} max-h-[92vh] flex flex-col bg-gray-900 border border-white/10 rounded-xl shadow-2xl`}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <h3 className="text-lg font-semibold">{title}</h3>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-gray-400 hover:text-white hover:bg-white/10"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-5 overflow-y-auto flex-1">{children}</div>
        {footer && (
          <div className="flex justify-end gap-3 px-5 py-4 border-t border-white/10">{footer}</div>
        )}
      </div>
    </div>
  );
};

export const ConfirmDialog = ({
  open,
  title = "Are you sure?",
  message,
  confirmLabel = "Delete",
  loading,
  onConfirm,
  onCancel,
}) => (
  <Modal
    open={open}
    onClose={onCancel}
    title={title}
    size="sm"
    footer={
      <>
        <Button onClick={onCancel} disabled={loading}>
          Cancel
        </Button>
        <Button variant="danger" onClick={onConfirm} loading={loading}>
          {confirmLabel}
        </Button>
      </>
    }
  >
    <div className="flex gap-3">
      <AlertTriangle className="w-5 h-5 text-red-300 flex-shrink-0 mt-0.5" />
      <p className="text-sm text-gray-300">{message}</p>
    </div>
  </Modal>
);

export const PageHeader = ({ title, subtitle, actions, icon: Icon }) => (
  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
    <div className="flex items-center gap-3">
      {Icon && <Icon className="w-7 h-7 text-gray-300" aria-hidden="true" />}
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold gradient-text">{title}</h1>
        {subtitle && <p className="text-sm text-gray-500 mt-1">{subtitle}</p>}
      </div>
    </div>
    {actions && <div className="flex items-center gap-3">{actions}</div>}
  </div>
);

export const EmptyState = ({ message = "Nothing here yet.", action }) => (
  <div className="text-center py-16 text-gray-400">
    <p className="mb-4">{message}</p>
    {action}
  </div>
);

export const ErrorState = ({ error, onRetry }) => (
  <div className="text-center py-16" role="alert">
    <p className="text-gray-300 mb-1">Something went wrong</p>
    <p className="text-sm text-gray-500 mb-4">{error?.message}</p>
    {onRetry && <Button onClick={onRetry}>Retry</Button>}
  </div>
);

export const SearchInput = ({ value, onChange, placeholder = "Search..." }) => (
  <div className="relative">
    <Search className="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
    <input
      type="search"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className={`${inputCls} pl-9`}
    />
  </div>
);

export const Pagination = ({ meta, onPage }) => {
  if (!meta || meta.pages <= 1) return null;
  return (
    <div className="flex items-center justify-between mt-4 text-sm text-gray-400">
      <span>
        Page {meta.page} of {meta.pages} · {meta.total} total
      </span>
      <div className="flex gap-2">
        <Button size="sm" disabled={meta.page <= 1} onClick={() => onPage(meta.page - 1)}>
          <ChevronLeft className="w-4 h-4" /> Prev
        </Button>
        <Button size="sm" disabled={meta.page >= meta.pages} onClick={() => onPage(meta.page + 1)}>
          Next <ChevronRight className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
};

export const Card = ({ className = "", children }) => (
  <div className={`bg-gray-800/50 border border-white/5 rounded-xl ${className}`}>{children}</div>
);
