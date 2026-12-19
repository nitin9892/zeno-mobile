"use client";

import * as React from "react";
import { Camera, CheckCircle2, Cpu, PackagePlus } from "lucide-react";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Field,
  Input,
  Select,
  Textarea,
} from "@platform/ui";
import {
  requestTechnicianPartAction,
  submitDiagnosisAction,
  submitRepairForQcAction,
  uploadRepairPhotoAction,
} from "@/features/repairs/actions";
import type { TechnicianJobRow } from "@/features/repairs/types";

export function TechnicianBenchWorkspace({
  job,
  branchParts,
}: {
  job: TechnicianJobRow;
  branchParts: {
    id: string;
    partSku: string;
    name: string;
    compatibleModels: string | null;
    availableQty: number;
  }[];
}) {
  const [diagState, diagAction, diagPending] = React.useActionState(submitDiagnosisAction, {});
  const [partState, partAction, partPending] = React.useActionState(requestTechnicianPartAction, {});
  const [photoState, photoAction, photoPending] = React.useActionState(uploadRepairPhotoAction, {});
  const [qcState, qcAction, qcPending] = React.useActionState(submitRepairForQcAction, {});

  const canDiagnose = ["device_received", "under_diagnosis"].includes(job.status);
  const canWorkRepair = job.status === "repair_in_progress" && job.hasApprovedQuote;

  return (
    <div className="space-y-6">
      {job.jobStatus === "qc_rework" && job.qcNotes ? (
        <Alert variant="warning">
          <strong>Quality Rework Requested:</strong> {job.qcNotes}
        </Alert>
      ) : null}

      {!job.hasApprovedQuote ? (
        <Alert variant="info">
          Waiting for branch counter quotation &amp; customer approval before repair work or component replacement begins. You may record initial diagnostics and request spare checks now.
        </Alert>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* 1. Diagnosis Form */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Cpu className="h-4 w-4 text-[var(--accent-champagne)]" />
              1. Technical Diagnostics
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {diagState.error ? <Alert variant="danger">{diagState.error}</Alert> : null}
            {diagState.success ? <Alert variant="success">{diagState.success}</Alert> : null}

            <form action={diagAction} className="space-y-3">
              <input type="hidden" name="ticketId" value={job.id} />
              <Field label="Clinical Findings" htmlFor="diag-find" required>
                <Textarea
                  id="diag-find"
                  name="findings"
                  rows={2}
                  placeholder="Describe logic board, connector, battery, or display test results..."
                  required
                />
              </Field>
              <Field label="Recommended Repair Scope" htmlFor="diag-rec">
                <Input
                  id="diag-rec"
                  name="recommendedAction"
                  placeholder="e.g. Replace OEM OLED assembly + seal"
                />
              </Field>
              <div className="grid gap-3 sm:grid-cols-3">
                <Field label="Est. Hours" htmlFor="diag-hrs">
                  <Input
                    id="diag-hrs"
                    name="estimatedHours"
                    type="number"
                    step="0.5"
                    defaultValue="2.0"
                  />
                </Field>
                <label className="flex items-center gap-2 pt-6 text-xs text-[var(--text-secondary)]">
                  <input type="checkbox" name="isLiquidDamaged" className="h-4 w-4 rounded" />
                  <span>Liquid Damage</span>
                </label>
                <label className="flex items-center gap-2 pt-6 text-xs text-[var(--text-secondary)]">
                  <input type="checkbox" name="isPowerOn" defaultChecked value="on" className="h-4 w-4 rounded" />
                  <span>Powers On</span>
                </label>
              </div>
              <Button type="submit" variant="primary" size="md" disabled={diagPending || !canDiagnose}>
                {diagPending ? "Saving..." : canDiagnose ? "Save Diagnosis Report" : "Diagnosis Locked in Current State"}
              </Button>
            </form>

            {job.diagnostics.length > 0 ? (
              <div className="space-y-2 border-t border-[var(--border-subtle)] pt-3 text-xs">
                <p className="font-medium text-[var(--text-muted)] uppercase">Logged Findings</p>
                {job.diagnostics.map((d) => (
                  <div key={d.id} className="rounded-lg bg-[var(--surface-elevated)] p-2.5">
                    <p className="font-medium text-[var(--text-primary)]">{d.findings}</p>
                    {d.recommendedAction ? (
                      <p className="mt-0.5 text-[var(--text-secondary)]">
                        Scope: {d.recommendedAction}
                      </p>
                    ) : null}
                  </div>
                ))}
              </div>
            ) : null}
          </CardContent>
        </Card>

        {/* 2. Spare Part Requests */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <PackagePlus className="h-4 w-4 text-[var(--accent-champagne)]" />
              2. Spare Part Requests
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {partState.error ? <Alert variant="danger">{partState.error}</Alert> : null}
            {partState.success ? <Alert variant="success">{partState.success}</Alert> : null}

            <form action={partAction} className="space-y-3">
              <input type="hidden" name="ticketId" value={job.id} />
              <div className="grid gap-3 sm:grid-cols-4">
                <Field label="Branch Spare Part" htmlFor="req-part" className="sm:col-span-3" required>
                  <Select id="req-part" name="sparePartId" required>
                    {branchParts.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.partSku}) — {p.availableQty} in store
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Qty" htmlFor="req-qty" required>
                  <Input id="req-qty" name="quantity" type="number" min={1} max={10} defaultValue={1} required />
                </Field>
              </div>
              <Button type="submit" variant="outline" size="md" disabled={partPending || branchParts.length === 0}>
                {partPending ? "Requesting..." : "Request Part from Store"}
              </Button>
            </form>

            {job.partUsages.length > 0 ? (
              <div className="space-y-2 border-t border-[var(--border-subtle)] pt-3 text-xs">
                <p className="font-medium text-[var(--text-muted)] uppercase">Part Requisitions</p>
                {job.partUsages.map((pu) => (
                  <div key={pu.id} className="flex items-center justify-between rounded-lg bg-[var(--surface-elevated)] px-3 py-2">
                    <div>
                      <span className="font-medium text-[var(--text-primary)]">{pu.partName}</span>
                      <span className="ml-2 font-mono text-[var(--text-muted)]">×{pu.quantity}</span>
                    </div>
                    <Badge
                      variant={
                        pu.status === "issued" || pu.status === "consumed" ? "success" : "warning"
                      }
                      className="capitalize"
                    >
                      {pu.status}
                    </Badge>
                  </div>
                ))}
              </div>
            ) : null}
          </CardContent>
        </Card>

        {/* 3. Repair Progress & Submit QC */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <CheckCircle2 className="h-4 w-4 text-[var(--accent-champagne)]" />
              3. Bench Progress &amp; Quality Inspection
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {qcState.error ? <Alert variant="danger">{qcState.error}</Alert> : null}
            {qcState.success ? <Alert variant="success">{qcState.success}</Alert> : null}

            <form action={qcAction} className="space-y-3">
              <input type="hidden" name="ticketId" value={job.id} />
              <Field label="Completion & Bench Notes" htmlFor="bench-notes" required>
                <Textarea
                  id="bench-notes"
                  name="benchNotes"
                  rows={3}
                  defaultValue={job.benchNotes ?? ""}
                  placeholder="Document calibration, thermal seal check, speaker/camera/charging tests..."
                  required
                />
              </Field>
              <Button type="submit" variant="signal" size="md" disabled={qcPending || !canWorkRepair}>
                {qcPending
                  ? "Submitting..."
                  : canWorkRepair
                    ? "Submit Job for Quality Check"
                    : job.hasApprovedQuote
                      ? `Current Status: ${job.status.replace(/_/g, " ")}`
                      : "Blocked Until Quote Approval"}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* 4. Private Bench Photography */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Camera className="h-4 w-4 text-[var(--accent-champagne)]" />
              4. Repair Verification Photos
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {photoState.error ? <Alert variant="danger">{photoState.error}</Alert> : null}
            {photoState.success ? <Alert variant="success">{photoState.success}</Alert> : null}

            <form action={photoAction} className="space-y-3">
              <input type="hidden" name="ticketId" value={job.id} />
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Stage" htmlFor="ph-stage">
                  <Select id="ph-stage" name="photoStage" defaultValue="repair">
                    <option value="diagnosis">Diagnosis</option>
                    <option value="repair">Repair Work</option>
                    <option value="qc">Post-Assembly QC</option>
                  </Select>
                </Field>
                <Field label="Caption" htmlFor="ph-cap">
                  <Input id="ph-cap" name="caption" placeholder="e.g. Gasket & flex connected" />
                </Field>
              </div>
              <Field label="Image File (Private Storage)" htmlFor="ph-file" required>
                <Input id="ph-file" name="file" type="file" accept="image/*" required />
              </Field>
              <Button type="submit" variant="outline" size="md" disabled={photoPending}>
                {photoPending ? "Uploading..." : "Upload Verification Photo"}
              </Button>
            </form>

            {job.photos.length > 0 ? (
              <div className="grid grid-cols-3 gap-2 border-t border-[var(--border-subtle)] pt-3">
                {job.photos.map((ph) => (
                  <div key={ph.id} className="overflow-hidden rounded-lg border border-[var(--border-subtle)] p-1 text-[10px]">
                    {ph.signedUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={ph.signedUrl} alt={ph.caption || ph.photoStage} className="h-20 w-full rounded object-cover" />
                    ) : null}
                    <p className="mt-1 truncate text-[var(--text-muted)] capitalize">
                      {ph.photoStage}{ph.caption ? `: ${ph.caption}` : ""}
                    </p>
                  </div>
                ))}
              </div>
            ) : null}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
