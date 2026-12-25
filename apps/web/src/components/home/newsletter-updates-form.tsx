"use client";

import * as React from "react";
import { MessageCircle } from "lucide-react";

export function NewsletterUpdatesForm({
  brandName,
  supportPhone,
}: {
  brandName: string;
  supportPhone: string;
}) {
  const [contact, setContact] = React.useState("");
  const [notice, setNotice] = React.useState<string | null>(null);

  const digits = supportPhone.replace(/\D/g, "");
  const waNumber = digits.length === 10 ? `91${digits}` : digits;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const value = contact.trim();
    if (!value || value.length < 5) {
      setNotice("Enter your WhatsApp number or email address.");
      return;
    }

    const message = encodeURIComponent(
      `Hi ${brandName}, please send me Daily Deals & new stock alerts. My contact: ${value}`
    );
    window.open(`https://wa.me/${waNumber}?text=${message}`, "_blank", "noopener,noreferrer");
    setNotice("WhatsApp opened — send the message to start receiving deal alerts.");
    setContact("");
  }

  return (
    <div className="space-y-2">
      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-2 sm:flex-row sm:items-center"
      >
        <input
          type="text"
          value={contact}
          onChange={(e) => {
            setContact(e.target.value);
            if (notice) setNotice(null);
          }}
          placeholder="WhatsApp no. or email for daily drops"
          aria-label="WhatsApp number or email for deal alerts"
          className="h-11 flex-1 rounded-full border border-[#d8d1c4] bg-white px-4 text-base text-[#15171b] placeholder:text-[#6b7280] focus:border-[#f97316] focus:outline-none sm:text-sm"
        />
        <button
          type="submit"
          className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-full bg-[#15171b] px-5 text-sm font-semibold text-[#f4f0e8] transition-colors hover:bg-[#ea580c] cursor-pointer"
        >
          <MessageCircle className="h-4 w-4" aria-hidden="true" />
          <span>Get Alerts</span>
        </button>
      </form>
      <p className="text-[11px] text-[#5d6472]">
        {notice ??
          "Opens a direct WhatsApp opt-in message with our store team — no spam."}
      </p>
    </div>
  );
}
