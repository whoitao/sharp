"use client";

import { Button } from "@/components/ui/button";
import { useLocale } from "@/lib/i18n";
import Link from "next/link";

export default function PrivacyPolicy() {
  const { t, dict } = useLocale();

  return (
    <div className="py-4 md:py-6 lg:py-6">
      <div className="mx-auto flex max-w-[58rem] flex-col items-center gap-3 text-center">
        <h1 className="text-3xl font-bold leading-tight tracking-tighter md:text-5xl">
          {t("privacy.title")}
        </h1>
        <p className="max-w-[750px] text-lg text-foreground-secondary">
          {t("privacy.subtitle")}
        </p>
        <p className="text-sm text-foreground-secondary">{t("privacy.updated")}</p>
      </div>

      <div className="mx-auto mt-10 max-w-[58rem] space-y-4">
        <p className="rounded-lg border border-border bg-surface p-6 text-sm leading-6 text-foreground-secondary card-shadow">
          {t("privacy.intro")}
        </p>

        {dict.privacy.sections.map((section) => (
          <section
            key={section.title}
            className="rounded-lg border border-border bg-surface p-6 card-shadow"
          >
            <h2 className="mb-3 text-xl font-bold tracking-tight">{section.title}</h2>
            {section.body.map((paragraph) => (
              <p
                key={paragraph}
                className="text-sm leading-6 text-foreground-secondary [&+&]:mt-2"
              >
                {paragraph}
              </p>
            ))}
            {section.list && (
              <ul className="mt-3 space-y-2 text-sm leading-6">
                {section.list.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <span
                      aria-hidden="true"
                      className="mt-[0.5rem] h-1.5 w-1.5 shrink-0 rounded-full bg-primary"
                    />
                    <span className="min-w-0 text-foreground-secondary">{item}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>

      <div className="mx-auto mt-8 flex max-w-[58rem] justify-center">
        <Link href="/">
          <Button variant="outline">{t("common.backHome")}</Button>
        </Link>
      </div>
    </div>
  );
}
