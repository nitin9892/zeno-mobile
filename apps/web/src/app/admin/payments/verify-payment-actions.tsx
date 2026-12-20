"use client";

import { useState, useTransition } from "react";
import { CheckCircle2, ExternalLink, Image as ImageIcon, XCircle } from "lucide-react";
import { Button, Modal, buttonVariants } from "@platform/ui";
import { verifyManualPaymentAction } from "@/features/commerce/actions";

export function PaymentProofPreviewButton({
  proofUrl,
  utrRef,
}: {
  proofUrl: string;
  utrRef: string | null;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="mt-1 inline-flex items-center gap-1 rounded border border-[var(--accent-champagne)]/40 bg-[var(--accent-champagne)]/10 px-2 py-0.5 text-[11px] font-medium text-[var(--accent-champagne)] hover:bg-[var(--accent-champagne)]/20"
      >
        <ImageIcon className="h-3 w-3" aria-hidden="true" />
        View Proof
      </button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Customer Payment Proof"
        description={utrRef ? `Submitted UTR / Reference: ${utrRef}` : "Uploaded payment screenshot"}
      >
        <div className="space-y-4">
          <div className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-black/40 p-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={proofUrl}
              alt="Customer uploaded payment screenshot"
              className="mx-auto max-h-[65vh] w-auto rounded object-contain"
            />
          </div>
          <div className="flex items-center justify-between gap-3">
            <a
              href={proofUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              Open Full Resolution
            </a>
            <Button type="button" size="sm" variant="primary" onClick={() => setOpen(false)}>
              Close
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}

export function ManualPaymentVerifyActions({
  paymentId,
  currentRef,
}: {
  paymentId: string;
  currentRef: string | null;
}) {
  const [isPending, startTransition] = useTransition();
  const [err, setErr] = useState<string | null>(null);

  function decide(decision: "captured" | "failed") {
    setErr(null);
    startTransition(async () => {
      const res = await verifyManualPaymentAction({
        paymentId,
        decision,
        verifiedRef: currentRef ?? undefined,
      });
      if (res.error) setErr(res.error);
    });
  }

  return (
    <div className="inline-flex flex-col items-end gap-1">
      <div className="inline-flex items-center gap-1.5">
        <Button
          type="button"
          size="sm"
          variant="primary"
          disabled={isPending}
          onClick={() => decide("captured")}
        >
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
          Verify Paid
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={isPending}
          onClick={() => decide("failed")}
          title="Reject invalid UTR"
        >
          <XCircle className="h-3.5 w-3.5 text-red-400" aria-hidden="true" />
        </Button>
      </div>
      {err ? <span className="text-[11px] text-red-400">{err}</span> : null}
    </div>
  );
}
