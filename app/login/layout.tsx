import type { Metadata } from "next";
import { fraunces, jakarta } from "@/app/fonts";
import { AuthProvider } from "@/components/auth-provider";
import { FloatingWhatsapp } from "@/components/floating-whatsapp";
import { SiteFooter } from "@/components/site-footer";
import { COMPANY } from "@/lib/company";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function LoginLayout({ children }: LayoutProps<"/login">) {
  return (
    <AuthProvider>
      <div className={`brand ${fraunces.variable} ${jakarta.variable} flex flex-1 flex-col font-jakarta`}>
        {children}
        <SiteFooter compact />
        <FloatingWhatsapp message={`Halo CS ${COMPANY.brandName}, saya butuh bantuan saat masuk ke akun`} />
      </div>
    </AuthProvider>
  );
}
