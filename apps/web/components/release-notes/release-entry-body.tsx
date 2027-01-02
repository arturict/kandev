"use client";

import { useMemo, useState } from "react";
import ReactMarkdown from "react-markdown";
import { useTranslation } from "react-i18next";
import { ToggleGroup, ToggleGroupItem } from "@kandev/ui/toggle-group";
import {
  markdownComponents,
  rehypePlugins,
  remarkPlugins,
} from "@/components/shared/markdown-components";
import type { ChangelogEntry } from "@/lib/changelog";
import { parseChangelogEntries, type ParsedChangelogEntries } from "@/lib/changelog-entries";
import { getReleaseUrl } from "@/lib/release-notes";
import { ReleaseEntryList } from "./release-entry-list";
import { ReleaseHeading } from "./release-heading";

type ReleaseView = "highlights" | "commits";
const productName = "Kandev";

function resolveReleaseView(
  selectedView: ReleaseView,
  hasViewChoice: boolean,
  hasNotes: boolean,
): ReleaseView {
  if (hasViewChoice) return selectedView;
  if (hasNotes) return "highlights";
  return "commits";
}

function ReleaseViewToggle({
  view,
  onChange,
}: {
  view: ReleaseView;
  onChange: (view: ReleaseView) => void;
}) {
  const { t } = useTranslation("system");
  return (
    <ToggleGroup
      type="single"
      variant="default"
      size="sm"
      value={view}
      onValueChange={(next) => {
        if (next === "highlights" || next === "commits") onChange(next);
      }}
      spacing={0}
      className="max-md:w-full md:w-auto"
    >
      {(["highlights", "commits"] as const).map((value) => (
        <ToggleGroupItem
          key={value}
          value={value}
          className="group/release-view h-11 min-h-11 rounded-none p-0 group-data-[spacing=0]/toggle-group:px-0 hover:bg-transparent data-[state=on]:bg-transparent md:h-8 md:min-h-8 [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:min-h-11"
        >
          <span className="inline-flex h-8 items-center bg-muted/60 p-0.5 group-first/release-view:rounded-s-lg group-last/release-view:rounded-e-lg">
            <span className="inline-flex h-7 items-center rounded-md border border-transparent px-2.5 text-xs text-muted-foreground group-data-[state=on]/release-view:border-border group-data-[state=on]/release-view:bg-background group-data-[state=on]/release-view:text-foreground">
              {t(value === "highlights" ? "changelogHighlights" : "changelogAllCommits")}
            </span>
          </span>
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}

function ReleaseMarkdown({ markdown }: { markdown: string }) {
  return (
    <div className="markdown-body [&_a]:text-muted-foreground! [&_a:hover]:text-foreground! [&_h3]:text-xs! [&_h3]:font-medium! [&_h3]:text-muted-foreground! [&_ul]:my-2!">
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

function ReleaseContent({
  groups,
  activeMarkdown,
  view,
}: {
  groups: ParsedChangelogEntries[ReleaseView];
  activeMarkdown: string;
  view: ReleaseView;
}) {
  const { t } = useTranslation("system");
  if (groups.length) return <ReleaseEntryList groups={groups} view={view} />;
  if (activeMarkdown.trim()) return <ReleaseMarkdown markdown={activeMarkdown} />;
  return <p className="text-sm text-muted-foreground">{t("changelogEmpty")}</p>;
}

export function ReleaseEntryBody({ entry }: { entry: ChangelogEntry }) {
  const { t } = useTranslation("system");
  const [selectedView, setSelectedView] = useState<ReleaseView>("highlights");
  const hasNotes = Boolean(entry.notes.trim());
  const hasCommits = Boolean(entry.commits?.trim());
  const hasViewChoice = hasNotes && hasCommits;
  const view = resolveReleaseView(selectedView, hasViewChoice, hasNotes);
  const parsed = useMemo(
    () => parseChangelogEntries(entry.notes, entry.commits ?? ""),
    [entry.commits, entry.notes],
  );
  const activeMarkdown = view === "commits" ? (entry.commits ?? "") : entry.notes;
  const groups = parsed?.[view] ?? [];

  return (
    <article className="min-w-0 space-y-3" data-testid={`host-changelog-${entry.version}`}>
      <ReleaseHeading
        title={t("changelogReleaseTitle", { product: productName, version: entry.version })}
        date={entry.date}
        releaseUrl={getReleaseUrl(entry.version)}
        actions={hasViewChoice && <ReleaseViewToggle view={view} onChange={setSelectedView} />}
        inlineLink
      />
      <ReleaseContent groups={groups} activeMarkdown={activeMarkdown} view={view} />
    </article>
  );
}
