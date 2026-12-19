export interface ReminderTemplateVars {
  client_name: string;
  org_name: string;
  doc_number: string;
  balance_due: string;
  due_date: string;
  days_overdue: string;
  portal_url: string;
  payment_instructions: string;
  legal_late_notice: string;
}

const HTML_ESCAPE_MAP: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (ch) => HTML_ESCAPE_MAP[ch] ?? ch);
}

/**
 * Renders a template string in plain text or HTML-escaped mode.
 */
export function renderReminderTemplate(
  template: string,
  vars: ReminderTemplateVars,
  mode: "text" | "html" = "text"
): string {
  return template.replace(/\{\{([a-z_]+)\}\}/g, (_match, key: string) => {
    const raw =
      (vars as unknown as Record<string, string | undefined>)[key] ?? "";
    return mode === "html" ? escapeHtml(raw) : raw;
  });
}
