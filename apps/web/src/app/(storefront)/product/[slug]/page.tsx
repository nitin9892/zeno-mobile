import { StageModuleNotice } from "@/components/stage-module-notice";

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <StageModuleNotice
        stageLabel="Stage 3 Module"
        title={`Product Details — ${slug}`}
        description="Variant selection, branch availability, verified pre-owned unit selector, warranty summary, and quotation requests will load from the database in Stage 3."
        primaryCta={{ label: "Browse Store", href: "/store" }}
      />
    </div>
  );
}
