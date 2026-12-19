import { defaultBrandConfig } from "@platform/config";
import { Card, CardDescription, CardHeader, CardTitle } from "@platform/ui";

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">About {defaultBrandConfig.name}</CardTitle>
          <CardDescription className="text-base leading-relaxed">
            {defaultBrandConfig.legalName} connects multi-branch physical retail stores, certified refurbishment labs, and online Pan-India customers under one auditable platform.
          </CardDescription>
        </CardHeader>
      </Card>
    </div>
  );
}
