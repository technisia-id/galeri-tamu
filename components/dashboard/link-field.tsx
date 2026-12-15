import { ExternalLink } from "lucide-react";
import { CopyButton } from "@/components/copy-button";
import { buttonVariants } from "@/components/ui/button";

/** Baris link publik (tamu/album/slideshow): URL + tombol salin + buka di tab baru. */
export function LinkField({ url, openLabel = "Buka" }: { url: string; openLabel?: string }) {
  return (
    <div className="flex flex-col gap-2">
      <code className="block truncate rounded-lg bg-paper px-3 py-2 font-mono text-xs text-ink-soft ring-1 ring-ink/5">
        {url}
      </code>
      <div className="grid grid-cols-2 gap-2">
        <CopyButton value={url} />
        <a href={url} target="_blank" rel="noreferrer" className={buttonVariants({ variant: "outline" })}>
          {openLabel}
          <ExternalLink aria-hidden />
        </a>
      </div>
    </div>
  );
}
