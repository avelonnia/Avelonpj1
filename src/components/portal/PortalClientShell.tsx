"use client";

import React, { useState } from "react";
import { CheckCircle2, Download, ExternalLink, ShieldAlert, XCircle } from "lucide-react";
import { toast } from "sonner";
import type { DocumentViewModel } from "@/lib/billing/view-model";
import { LivePreview } from "@/components/documents/LivePreview";

export function PortalErrorView({
  status,
}: {
  status: "EXPIRED" | "NOT_FOUND";
}) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-surface-frame px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-border-subtle bg-surface-card p-8 text-center shadow-[var(--shadow-card)]">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-status-overdue-bg text-status-overdue">
          <ShieldAlert className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-lg font-bold text-text-primary">
          {status === "EXPIRED"
            ? "Ce lien sécurisé a expiré"
            : "Document introuvable"}
        </h1>
        <p className="mt-2 text-sm text-text-secondary">
          {status === "EXPIRED"
            ? "Demandez à votre interlocuteur de vous renvoyer un lien mis à jour."
            : "Vérifiez l'URL du lien ou contactez l'émetteur du document."}
        </p>
      </div>
    </div>
  );
}

export function PortalDocumentView({
  token,
  viewModel,
  paymentLinkUrl,
  canRespondQuote,
}: {
  token: string;
  viewModel: DocumentViewModel;
  paymentLinkUrl: string | null;
  canRespondQuote: boolean;
}) {
  const isFr = viewModel.locale === "fr";
  const [quoteDecision, setQuoteDecision] = useState<
    "ACCEPTED" | "DECLINED" | null
  >(null);
  const [submitting, setSubmitting] = useState(false);

  const handleDecision = async (decision: "ACCEPTED" | "DECLINED") => {
    setSubmitting(true);
    try {
      const res = await fetch(`/api/portal/${encodeURIComponent(token)}/accept`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision }),
      });
      if (!res.ok) {
        toast.error(
          isFr
            ? "Impossible d'enregistrer votre réponse."
            : "Unable to record your response."
        );
        return;
      }
      setQuoteDecision(decision);
      toast.success(
        decision === "ACCEPTED"
          ? isFr
            ? "Devis accepté et horodaté."
            : "Quote accepted and timestamped."
          : isFr
            ? "Devis refusé."
            : "Quote declined."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const effectiveVm: DocumentViewModel = quoteDecision
    ? { ...viewModel, status: quoteDecision }
    : viewModel;

  return (
    <div className="min-h-screen bg-surface-frame px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-4xl space-y-5">
        {/* Top Portal Action Bar */}
        <header className="flex flex-col gap-3 rounded-2xl border border-border-subtle bg-surface-card p-5 shadow-[var(--shadow-card)] sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-avelonn-violet text-xs font-bold text-white">
              A
            </span>
            <div>
              <p className="text-sm font-bold text-text-primary">
                {viewModel.seller.legalName}
              </p>
              <p className="text-xs text-text-secondary">
                {isFr ? "Portail client sécurisé" : "Secure client portal"}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href={`/api/portal/${encodeURIComponent(token)}/pdf`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-border-subtle bg-surface-card px-3.5 py-2 text-xs font-semibold text-text-primary hover:bg-surface-hover"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{isFr ? "Télécharger PDF" : "Download PDF"}</span>
            </a>

            {viewModel.docType !== "QUOTE" &&
              viewModel.balanceDueCents > 0 &&
              paymentLinkUrl && (
                <a
                  href={paymentLinkUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-avelonn-violet px-4 py-2 text-xs font-semibold text-white hover:bg-avelonn-violet-deep"
                >
                  <span>{isFr ? "Payer en ligne" : "Pay online"}</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}

            {canRespondQuote && !quoteDecision && (
              <>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleDecision("DECLINED")}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-status-overdue/30 bg-status-overdue-bg px-3.5 py-2 text-xs font-semibold text-status-overdue disabled:opacity-50"
                >
                  <XCircle className="h-3.5 w-3.5" />
                  <span>{isFr ? "Refuser" : "Decline"}</span>
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleDecision("ACCEPTED")}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-avelonn-ink px-4 py-2 text-xs font-semibold text-white hover:bg-avelonn-ink/90 disabled:opacity-50"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>{isFr ? "Accepter le devis" : "Accept quote"}</span>
                </button>
              </>
            )}
          </div>
        </header>

        {quoteDecision && (
          <div
            className={`rounded-2xl border p-4 text-sm font-semibold ${
              quoteDecision === "ACCEPTED"
                ? "border-status-paid/30 bg-status-paid-bg text-status-paid"
                : "border-status-overdue/30 bg-status-overdue-bg text-status-overdue"
            }`}
          >
            {quoteDecision === "ACCEPTED"
              ? isFr
                ? "Merci ! Votre acceptation horodatée a bien été enregistrée."
                : "Thank you! Your timestamped quote acceptance has been recorded."
              : isFr
                ? "Votre refus a bien été transmis."
                : "Your decision has been recorded."}
          </div>
        )}

        <LivePreview vm={effectiveVm} />
      </div>
    </div>
  );
}
