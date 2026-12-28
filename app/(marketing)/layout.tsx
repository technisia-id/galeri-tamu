import { caveat, fraunces, jakarta } from "@/app/fonts";
import { FloatingWhatsapp } from "@/components/floating-whatsapp";

export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div
      className={`landing ${fraunces.variable} ${jakarta.variable} ${caveat.variable} flex flex-1 flex-col bg-paper font-jakarta text-ink`}
    >
      <noscript>
        <style>{`.reveal{opacity:1;transform:none}`}</style>
      </noscript>
      {children}
      <FloatingWhatsapp />
    </div>
  );
}
