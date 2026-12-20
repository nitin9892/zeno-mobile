"use client";

import { useState, useTransition } from "react";
import { CheckCircle2, XCircle } from "lucide-react";
import { Button } from "@platform/ui";
import { verifyManualPaymentAction } from "@/features/commerce/actions";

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
