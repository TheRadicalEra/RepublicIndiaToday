import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getCurrentProfile } from "@/lib/auth";
import { ResetPasswordForm } from "@/components/AuthForms";
import { Notice } from "@/components/ui";

export default async function ResetPasswordPage({ params }: PageProps<"/[locale]/reset-password">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const profile = await getCurrentProfile();
  const t = await getTranslations("auth");
  return (
    <div className="mx-auto max-w-md rounded-2xl border border-line bg-surface p-6 shadow-sm sm:p-8">
      <h1 className="font-head mb-5 text-2xl font-bold text-ink">{t("resetTitle")}</h1>
      {profile ? (
        <>
          <p className="mb-4 text-sm text-muted">{profile.email}</p>
          <ResetPasswordForm />
        </>
      ) : (
        <div className="space-y-4">
          <Notice tone="error">{t("resetExpired")}</Notice>
          <Link href="/forgot-password" className="inline-block font-semibold text-brand hover:underline">{t("sendResetLink")}</Link>
        </div>
      )}
    </div>
  );
}
