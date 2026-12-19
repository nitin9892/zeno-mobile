import { defaultBrandConfig } from "@platform/config";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@platform/ui";

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">Branches &amp; Support — {defaultBrandConfig.name}</CardTitle>
          <CardDescription>
            Live branch directory and hours populate dynamically once Branches &amp; RLS (Stage 2) are configured.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-[var(--text-secondary)]">
          <p>Support Email: {defaultBrandConfig.contact.supportEmail}</p>
          <p>Support Phone: {defaultBrandConfig.contact.supportPhone}</p>
        </CardContent>
      </Card>
    </div>
  );
}
