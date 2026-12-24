import { fraunces, jakarta } from "@/app/fonts";
import { AuthProvider } from "@/components/auth-provider";
import { SiteFooter } from "@/components/site-footer";

export default function LoginLayout({ children }: LayoutProps<"/login">) {
  return (
    <AuthProvider>
      <div className={`brand ${fraunces.variable} ${jakarta.variable} flex flex-1 flex-col font-jakarta`}>
        {children}
        <SiteFooter compact />
      </div>
    </AuthProvider>
  );
}
