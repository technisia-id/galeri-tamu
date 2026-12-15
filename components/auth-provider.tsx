import { ClerkProvider } from "@clerk/nextjs";
import { idID } from "@clerk/localizations";

/**
 * Clerk hanya dipasang di area organizer (dashboard + /login), bukan di root layout, supaya
 * halaman tamu dan landing tidak ikut memuat script Clerk.
 */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  return (
    <ClerkProvider
      localization={idID}
      signInUrl="/login"
      signUpUrl="/login"
      signInFallbackRedirectUrl="/events"
      signUpFallbackRedirectUrl="/events"
      afterSignOutUrl="/"
      appearance={{ variables: { colorPrimary: "#221c18", borderRadius: "0.75rem" } }}
    >
      {children}
    </ClerkProvider>
  );
}
