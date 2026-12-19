import { defaultBrandConfig } from "@platform/config";
import { formatInrFromPaise } from "@platform/business-logic";

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-4xl flex-col justify-center px-6 py-16">
      <span className="inline-flex w-fit items-center gap-2 rounded-full border border-[#C9A96E]/40 bg-[#F4F0E8] px-3 py-1 text-xs font-medium tracking-wide text-[#15171B]">
        Stage 0 Workspace Verified
      </span>
      <h1 className="mt-6 text-4xl font-semibold tracking-tight text-[#15171B]">
        {defaultBrandConfig.name}
      </h1>
      <p className="mt-3 text-lg text-[#15171B]/75">{defaultBrandConfig.tagline}</p>
      <p className="mt-6 font-mono text-sm text-[#15171B]/60">
        Sample integer-paise formatting check: {formatInrFromPaise(7999900)}
      </p>
    </main>
  );
}
