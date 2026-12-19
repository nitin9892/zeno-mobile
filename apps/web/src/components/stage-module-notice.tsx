import Link from "next/link";
import { ArrowRight, Layers } from "lucide-react";
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle, buttonVariants } from "@platform/ui";

export interface StageModuleNoticeProps {
  title: string;
  description: string;
  stageLabel: string;
  primaryCta?: { label: string; href: string };
}

export function StageModuleNotice({
  title,
  description,
  stageLabel,
  primaryCta,
}: StageModuleNoticeProps) {
  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Badge variant="champagne">
            <Layers className="h-3 w-3" aria-hidden="true" />
            {stageLabel}
          </Badge>
          <span className="font-mono text-xs text-[var(--text-muted)]">No simulated data</span>
        </div>
        <CardTitle className="mt-2 text-xl">{title}</CardTitle>
        <CardDescription className="max-w-2xl">{description}</CardDescription>
      </CardHeader>
      {primaryCta ? (
        <CardContent>
          <Link
            href={primaryCta.href}
            className={buttonVariants({ variant: "outline", size: "md" })}
          >
            {primaryCta.label}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </CardContent>
      ) : null}
    </Card>
  );
}
