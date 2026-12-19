import { loadPortalDocument } from "@/lib/portal/load-portal-document";
import {
  PortalDocumentView,
  PortalErrorView,
} from "@/components/portal/PortalClientShell";

export const dynamic = "force-dynamic";

export default async function PublicQuotePortalPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const result = await loadPortalDocument(token, "QUOTE", { trackView: true });

  if (result.status !== "OK") {
    return <PortalErrorView status={result.status} />;
  }

  return (
    <PortalDocumentView
      token={token}
      viewModel={result.viewModel}
      paymentLinkUrl={result.paymentLinkUrl}
      canRespondQuote={result.canRespondQuote}
    />
  );
}
