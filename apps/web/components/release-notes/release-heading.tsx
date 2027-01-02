"use client";

import type { ReactNode } from "react";
import { IconExternalLink } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { formatDate } from "@/lib/i18n/formats";

function formattedReleaseDate(date: string): string {
  if (!date) return "";
  const value = /^\d{4}-\d{2}-\d{2}$/.test(date) ? `${date}T00:00:00.000Z` : date;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime())
    ? date
    : formatDate(parsed, { dateStyle: "medium", timeZone: "UTC" });
}

export function ReleaseHeading({
  title,
  date,
  releaseUrl,
  actions,
  nested = false,
  metadata,
  inlineLink = false,
}: {
  title: string;
  date?: string;
  releaseUrl: string;
  actions?: ReactNode;
  nested?: boolean;
  metadata?: ReactNode;
  /** Keeps the GitHub link beside the date, leaving the far side to actions. */
  inlineLink?: boolean;
}) {
  const { t } = useTranslation("system");
  const Heading = nested ? "h4" : "h3";
  const formattedDate = date ? formattedReleaseDate(date) : "";
  const link = (
    <a
      href={releaseUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex min-h-11 cursor-pointer items-center gap-1 text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline md:min-h-7 [@media(pointer:coarse)]:min-h-11"
    >
      {t("changelogViewOnGitHub")}
      <IconExternalLink className="size-3" aria-hidden="true" />
    </a>
  );
  return (
    <header className="flex flex-wrap items-baseline justify-between gap-x-4">
      <div className="min-w-0">
        <Heading className="text-base leading-snug font-semibold break-words">{title}</Heading>
        {(formattedDate || metadata || inlineLink) && (
          <div
            className={`flex flex-wrap gap-x-3 text-xs text-muted-foreground ${inlineLink ? "items-center" : "items-baseline"}`}
          >
            {formattedDate && <time dateTime={date}>{formattedDate}</time>}
            {metadata}
            {inlineLink && link}
          </div>
        )}
      </div>
      <div
        className={`flex flex-wrap items-center gap-x-3 ${actions ? "max-md:w-full max-md:items-start" : ""}`}
      >
        {actions}
        {!inlineLink && link}
      </div>
    </header>
  );
}
