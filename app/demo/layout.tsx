import { fraunces, jakarta } from "@/app/fonts";
import { FloatingWhatsapp } from "@/components/floating-whatsapp";
import { SiteFooter } from "@/components/site-footer";

export default function DemoLayout({ children }: LayoutProps<"/demo">) {
  return (
    <div className={`brand ${fraunces.variable} ${jakarta.variable} flex flex-1 flex-col font-jakarta`}>
      {children}
      <SiteFooter compact />
      <FloatingWhatsapp />
    </div>
  );
}
