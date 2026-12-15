"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

export function CopyButton({ value, label = "Salin" }: { value: string; label?: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard diblokir (mis. bukan HTTPS): biarkan user menyalin manual.
      window.prompt("Salin link ini:", value);
    }
  }

  return (
    <Button type="button" variant="outline" onClick={copy} aria-live="polite">
      {copied ? "Tersalin" : label}
    </Button>
  );
}
