import { getTranslations, setRequestLocale } from "next-intl/server";
import { getCurrentProfile } from "@/lib/auth";
import { redirect } from "@/i18n/navigation";
import { RegisterForm } from "@/components/AuthForms";

export default async function RegisterPage({ params }: PageProps<"/[locale]/register">) {
  const { locale } = await params;
  setRequestLocale(locale);
  if (await getCurrentProfile()) redirect({ href: "/account", locale });
  const t = await getTranslations("auth");
  return (
    <div className="mx-auto max-w-lg rounded-2xl border border-line bg-surface p-6 shadow-sm sm:p-8">
      <h1 className="font-head text-2xl font-bold text-ink">{t("registerTitle")}</h1>
      <p className="mt-2 mb-5 text-sm text-muted">{t("registerIntro")}</p>
      <RegisterForm />
    </div>
  );
}
