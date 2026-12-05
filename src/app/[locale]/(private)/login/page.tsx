import { getTranslations, setRequestLocale } from "next-intl/server";
import { getCurrentProfile } from "@/lib/auth";
import { redirect } from "@/i18n/navigation";
import { LoginForm } from "@/components/AuthForms";

export default async function LoginPage({ params }: PageProps<"/[locale]/login">) {
  const { locale } = await params;
  setRequestLocale(locale);
  if (await getCurrentProfile()) redirect({ href: "/account", locale });
  const t = await getTranslations("auth");
  return (
    <div className="mx-auto max-w-md rounded-2xl border border-line bg-surface p-6 shadow-sm sm:p-8">
      <h1 className="font-head mb-5 text-2xl font-bold text-ink">{t("loginTitle")}</h1>
      <LoginForm />
    </div>
  );
}
