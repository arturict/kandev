"use client";

import { useState } from "react";
import ReactMarkdown from "react-markdown";
import { useTranslation } from "react-i18next";
import { IconChevronRight } from "@tabler/icons-react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@kandev/ui/collapsible";
import {
  markdownComponents,
  rehypePlugins,
  remarkPlugins,
} from "@/components/shared/markdown-components";
import type { ReleaseEntry, ReleaseEntryGroup } from "@/lib/changelog-entries";
import { EntryCategoryLabel } from "./entry-category";

const metadataLinkClassName =
  "group/meta inline-flex min-h-11 items-center gap-1.5 text-xs text-muted-foreground underline-offset-4 hover:text-foreground max-md:items-start max-md:pt-1 md:min-h-7 [@media(pointer:coarse)]:min-h-11";
// On phones the headline sits at the bottom of its touch target and the links at
// the top of theirs, so the pair reads as one row.
const headlineClassName =
  "flex min-h-11 w-full min-w-0 items-center gap-2 px-1 text-sm max-md:items-end max-md:pb-1 md:min-h-7 [@media(pointer:coarse)]:min-h-11";

const GROUP_DOT_CLASS_NAMES: Record<string, string> = {
  Features: "bg-primary",
  "Bug Fixes": "bg-success",
  "Breaking Changes": "bg-destructive",
  Warnings: "bg-warning",
};

function EntryDetails({ entry }: { entry: ReleaseEntry }) {
  const markdown = [entry.details, ...entry.media].filter(Boolean).join("\n\n");
  if (!markdown) return null;

  return (
    <div className="markdown-body min-w-0 text-sm text-muted-foreground [&_ul]:my-2!">
      <ReactMarkdown
        remarkPlugins={remarkPlugins}
        rehypePlugins={rehypePlugins}
        components={markdownComponents}
      >
        {markdown}
      </ReactMarkdown>
    </div>
  );
}

function EntryHeadlineText({ headline }: { headline: string }) {
  return (
    <ReactMarkdown
      remarkPlugins={remarkPlugins}
      rehypePlugins={rehypePlugins}
      allowedElements={["p", "strong", "em", "del", "code", "a", "br"]}
      unwrapDisallowed
      components={{
        p: ({ children }) => <>{children}</>,
        a: ({ children }) => <span>{children}</span>,
      }}
    >
      {headline}
    </ReactMarkdown>
  );
}

function EntryMetadata({ entry }: { entry: ReleaseEntry }) {
  const { t } = useTranslation();
  if (!entry.prs.length && !entry.author) return null;

  return (
    <div className="ms-[1.625rem] flex shrink-0 flex-wrap items-center gap-x-3 md:ms-0">
      {entry.prs.map((pr) => (
        <a
          key={pr.number}
          href={pr.url}
          target="_blank"
          rel="noopener noreferrer"
          className={metadataLinkClassName}
        >
          <span className="group-hover/meta:underline">
            {t("github:prTaskStatusNumber", { number: pr.number })}
          </span>
        </a>
      ))}
      {entry.author && (
        <a
          href={entry.author.url}
          target="_blank"
          rel="noopener noreferrer"
          className={metadataLinkClassName}
        >
          <span
            className="flex size-4 items-center justify-center rounded-full bg-muted text-[0.625rem] font-medium uppercase max-md:-mt-px"
            aria-hidden="true"
          >
            {entry.author.name.charAt(0)}
          </span>
          <span className="group-hover/meta:underline">@{entry.author.name}</span>
        </a>
      )}
    </div>
  );
}

function EntryHeadline({ entry }: { entry: ReleaseEntry }) {
  return (
    // One flex line box keeps the chevron beside the first line of a wrapped headline.
    <span className="flex w-full min-w-0 items-start gap-2">
      {entry.expandable ? (
        <IconChevronRight
          className="mt-[3px] size-3.5 shrink-0 text-muted-foreground transition-transform group-data-[state=open]/release-row:rotate-90"
          aria-hidden="true"
        />
      ) : (
        <span className="size-3.5 shrink-0" aria-hidden="true" />
      )}
      <span className="min-w-0 flex-1 break-words text-start">
        {entry.category && (
          <span className="me-2">
            <EntryCategoryLabel category={entry.category} />
          </span>
        )}
        <EntryHeadlineText headline={entry.headline} />
      </span>
    </span>
  );
}

function ReleaseRow({ entry }: { entry: ReleaseEntry }) {
  const [open, setOpen] = useState(entry.category !== undefined);
  const staticDetails = !entry.expandable && entry.media.length > 0;

  return (
    <li data-testid="release-entry-row">
      <Collapsible
        open={entry.expandable && open}
        onOpenChange={setOpen}
        disabled={!entry.expandable}
      >
        <div className="min-w-0 md:py-1.5">
          <div className="flex min-w-0 flex-col gap-1 md:flex-row md:items-start md:justify-between md:gap-3">
            <div className="min-w-0 flex-1">
              {entry.expandable ? (
                <CollapsibleTrigger asChild>
                  <button
                    type="button"
                    className={`group/release-row cursor-pointer rounded-sm hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset ${headlineClassName}`}
                  >
                    <EntryHeadline entry={entry} />
                  </button>
                </CollapsibleTrigger>
              ) : (
                <div className={headlineClassName}>
                  <EntryHeadline entry={entry} />
                </div>
              )}
            </div>
            <EntryMetadata entry={entry} />
          </div>
          {entry.expandable && (
            <CollapsibleContent className="ms-[1.625rem] pb-2 md:pb-1 md:pt-1">
              <EntryDetails entry={entry} />
            </CollapsibleContent>
          )}
          {staticDetails && (
            <div className="ms-[1.625rem] pb-2 md:pb-1 md:pt-1">
              <EntryDetails entry={entry} />
            </div>
          )}
        </div>
      </Collapsible>
    </li>
  );
}

export function ReleaseEntryList({
  groups,
  view,
}: {
  groups: ReleaseEntryGroup[];
  view: "highlights" | "commits";
}) {
  return (
    <div className="space-y-3" data-testid="release-entry-list" data-view={view}>
      {groups.map((group, groupIndex) => (
        <section key={`${view}:${group.name}:${groupIndex}`} className="min-w-0">
          <h4 className="flex items-center gap-2 pb-2 text-[0.6875rem] font-semibold tracking-wider text-muted-foreground uppercase">
            <span
              className={`size-1.5 shrink-0 rounded-full ${GROUP_DOT_CLASS_NAMES[group.name] ?? "bg-muted-foreground"}`}
              aria-hidden="true"
            />
            {group.name} <span className="font-normal opacity-70">{group.entries.length}</span>
          </h4>
          <ul className="divide-y divide-border/70 border-y">
            {group.entries.map((entry, index) => (
              <ReleaseRow key={`${view}:${group.name}:${groupIndex}:${index}`} entry={entry} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
