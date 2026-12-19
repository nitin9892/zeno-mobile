import { Card, CardDescription, CardHeader, CardTitle } from "@platform/ui";
import { getActiveBrandConfig } from "@/lib/settings/brand";

export const dynamic = "force-dynamic";

export default async function AboutPage() {
  const brand = await getActiveBrandConfig();
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">About {brand.name}</CardTitle>
          <CardDescription className="text-base leading-relaxed">
            {brand.legalName} connects multi-branch physical retail stores, certified refurbishment labs, and online Pan-India customers under one auditable platform.
          </CardDescription>
        </CardHeader>
      </Card>
    </div>
  );
}
