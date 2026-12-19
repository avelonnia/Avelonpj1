import React from "react";
import { FileSearch } from "lucide-react";

interface EmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border-subtle bg-surface-hover/60 px-6 py-12 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-avelonn-violet-soft text-avelonn-violet">
        <FileSearch className="h-6 w-6" />
      </div>
      <h3 className="mt-4 text-base font-semibold text-text-primary">
        {title}
      </h3>
      <p className="mt-1.5 max-w-md text-sm text-text-secondary">
        {description}
      </p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-5 inline-flex items-center rounded-xl bg-avelonn-ink px-4 py-2 text-sm font-semibold text-white transition hover:bg-avelonn-ink/90"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
