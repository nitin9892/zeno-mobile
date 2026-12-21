"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, ChevronDown, Plus } from "lucide-react";

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export function HomeFaqAccordion({ items }: { items: FaqItem[] }) {
  // Multiple questions can stay open at once; first item starts expanded per layout spec
  const [openIds, setOpenIds] = React.useState<string[]>(() =>
    items[0] ? [items[0].id] : []
  );

  function toggleItem(id: string) {
    setOpenIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  return (
    <div className="grid gap-10 lg:grid-cols-12 lg:gap-16">
      <div className="lg:col-span-4">
        <h2 className="text-[32px] leading-[1.12] font-medium tracking-[-0.025em] text-[#201f20] sm:text-[36px]">
          Before you order
        </h2>
        <p className="mt-4 max-w-xs text-[15px] leading-[1.6] text-[#494949]">
          Clear answers on delivery, certified warranties, repair quotes, and our Mumbai branches.
        </p>
        <Link
          href="/contact"
          className="mt-6 inline-flex items-center gap-1.5 text-[14px] font-medium text-[#201f20] underline-offset-4 transition-colors hover:text-[#2e5bff] hover:underline"
        >
          <span>Contact us</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>

      <div className="border-t border-[#e0e0df] lg:col-span-8">
        {items.map((item) => {
          const isOpen = openIds.includes(item.id);
          return (
            <div key={item.id} className="border-b border-[#e0e0df]">
              <button
                type="button"
                onClick={() => toggleItem(item.id)}
                aria-expanded={isOpen}
                aria-controls={`faq-panel-${item.id}`}
                id={`faq-trigger-${item.id}`}
                className="flex w-full items-center justify-between gap-4 py-6 text-left transition-colors hover:text-[#2e5bff] cursor-pointer"
              >
                <span className="text-[17px] leading-[1.35] font-medium text-[#201f20]">
                  {item.question}
                </span>
                <span
                  aria-hidden="true"
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#e0e0df] text-[#494949] transition-colors"
                >
                  {isOpen ? (
                    <ChevronDown className="h-4 w-4" />
                  ) : (
                    <Plus className="h-4 w-4" />
                  )}
                </span>
              </button>

              {isOpen ? (
                <div
                  id={`faq-panel-${item.id}`}
                  role="region"
                  aria-labelledby={`faq-trigger-${item.id}`}
                  className="pb-6 pr-12 text-[15px] leading-[1.65] text-[#494949]"
                >
                  {item.answer}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}
