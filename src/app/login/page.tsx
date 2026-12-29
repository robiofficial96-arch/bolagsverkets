import { redirect } from "next/navigation";
import { LoginForm } from "@/components/LoginForm";
import { getAuthenticatedAdmin } from "@/lib/auth";
import { getPortalSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ redirectTo?: string }>;
}) {
  const [{ redirectTo }, auth, settings] = await Promise.all([
    searchParams,
    getAuthenticatedAdmin(),
    getPortalSettings(),
  ]);

  if (auth.configured && auth.user && auth.isAdmin) {
    redirect(redirectTo && redirectTo.startsWith("/admin") ? redirectTo : "/admin");
  }

  return (
    <LoginForm
      configured={auth.configured}
      brandName={settings.brand_name}
      redirectTo={redirectTo && redirectTo.startsWith("/admin") ? redirectTo : "/admin"}
    />
  );
}
