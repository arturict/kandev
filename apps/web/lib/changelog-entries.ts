export type ReleaseEntryCategory = "breaking" | "warning";

export type ReleaseEntry = {
  headline: string;
  details: string;
  media: string[];
  category?: ReleaseEntryCategory;
  prs: Array<{ number: string; url: string }>;
  author?: { name: string; url: string };
  expandable: boolean;
};

export type ReleaseEntryGroup = {
  name: string;
  entries: ReleaseEntry[];
};

export type ParsedChangelogEntries = {
  highlights: ReleaseEntryGroup[];
  commits: ReleaseEntryGroup[];
};

type ParsedEntry = {
  group: string;
  content: string;
  continuation: string[];
  category?: ReleaseEntryCategory;
  prs: ReleaseEntry["prs"];
  author?: ReleaseEntry["author"];
};

type ParsedSection = {
  groups: Array<{ name: string; entries: ParsedEntry[] }>;
  entries: ParsedEntry[];
};

const pullRequestPattern = /\[#([1-9]\d*)\]\((https:\/\/github\.com\/kdlbs\/kandev\/pull\/\1)\)/g;
const authorPattern = /\s+by \[@((?:\\.|[^\]])+)\]\((https:\/\/github\.com\/[^)]+)\)$/;
const severityPattern = /^\*\*(Breaking change|Warning)\*\*\s+·\s+/;
const conventionalPrefixPattern =
  /^(?:feat|fix|perf|refactor|docs|style|test|build|chore|ci|revert)(?:\([^)]*\))?!?:\s+/i;

function parseSection(markdown: string): ParsedSection | null {
  const groups = new Map<string, ParsedEntry[]>();
  const entries: ParsedEntry[] = [];
  let groupName: string | undefined;
  let currentEntry: ParsedEntry | undefined;

  for (const line of markdown.split(/\r?\n/)) {
    if (!line.trim()) continue;
    const heading = /^###\s+(.+?)\s*$/.exec(line);
    if (heading) {
      groupName = heading[1];
      if (!groups.has(groupName)) groups.set(groupName, []);
      currentEntry = undefined;
      continue;
    }

    const bullet = /^-\s+(.+)$/.exec(line);
    if (bullet && groupName) {
      currentEntry = parseEntry(groupName, bullet[1]);
      groups.get(groupName)?.push(currentEntry);
      entries.push(currentEntry);
      continue;
    }

    if (/^(?: {2,}|\t)\S/.test(line) && currentEntry) {
      currentEntry.continuation.push(line.trimStart());
      continue;
    }

    return null;
  }

  return {
    groups: [...groups].map(([name, groupEntries]) => ({ name, entries: groupEntries })),
    entries,
  };
}

function parseEntry(group: string, content: string): ParsedEntry {
  const authorMatch = authorPattern.exec(content);
  const withNoAuthor = authorMatch ? content.slice(0, authorMatch.index) : content;
  const prs = [...withNoAuthor.matchAll(pullRequestPattern)].map((match) => ({
    number: match[1],
    url: match[2],
  }));
  const categoryMatch = severityPattern.exec(withNoAuthor);
  let category: ReleaseEntryCategory | undefined;
  if (categoryMatch?.[1] === "Breaking change") category = "breaking";
  else if (categoryMatch?.[1] === "Warning") category = "warning";
  const withoutSeverity = categoryMatch
    ? withNoAuthor.slice(categoryMatch[0].length)
    : withNoAuthor;
  const withoutPullRequests = withoutSeverity
    .replace(/\s*\(\[#([1-9]\d*)\]\(https:\/\/github\.com\/kdlbs\/kandev\/pull\/\1\)\)/g, "")
    .trim();
  const author = authorMatch
    ? {
        name: unescapeMarkdown(authorMatch[1]).replace(/^@/, ""),
        url: authorMatch[2],
      }
    : undefined;

  return {
    group,
    content: withoutPullRequests,
    continuation: [],
    category,
    prs: uniquePullRequests(prs),
    author,
  };
}

function uniquePullRequests(prs: ReleaseEntry["prs"]): ReleaseEntry["prs"] {
  const seen = new Set<string>();
  return prs.filter((pr) => {
    if (seen.has(pr.number)) return false;
    seen.add(pr.number);
    return true;
  });
}

function unescapeMarkdown(value: string): string {
  return value.replace(/\\([^\p{L}\p{N}\s])/gu, "$1");
}

function cleanHeadline(content: string): string {
  const title = content.replace(conventionalPrefixPattern, "").trim();
  return unescapeMarkdown(
    title.replace(
      // Only plain words: "iOS", "gRPC" and identifiers keep their casing.
      /^(\s*(?:\*\*|__|`|'|")*)(\p{Ll})(?=[\p{Ll}-]*(?:[\s:,.'"`*_]|$))/u,
      (_match, prefix, letter: string) => `${prefix}${letter.toLocaleUpperCase()}`,
    ),
  );
}

function rowFromHighlights(
  highlight: ParsedEntry,
  additional: ParsedEntry[],
  commit?: ParsedEntry,
): ReleaseEntry {
  const highlights = [highlight, ...additional];
  const details = highlights
    .map((item) => item.content)
    .filter(Boolean)
    .join("\n\n");
  const media = highlights.flatMap((item) => item.continuation);
  return {
    headline: commit ? cleanHeadline(commit.content) : unescapeMarkdown(highlight.content),
    details: commit ? details : "",
    media,
    category: highlight.category,
    prs: commit?.prs.length ? commit.prs : highlight.prs,
    author: highlight.author ?? commit?.author,
    expandable: Boolean(commit && (details || media.length)),
  };
}

function rowFromHighlight(highlight: ParsedEntry, commit?: ParsedEntry): ReleaseEntry {
  return rowFromHighlights(highlight, [], commit);
}

function rowFromTitle(entry: ParsedEntry): ReleaseEntry {
  return {
    headline: cleanHeadline(entry.content),
    details: "",
    media: entry.continuation,
    ...(entry.category && { category: entry.category }),
    prs: entry.prs,
    author: entry.author,
    expandable: false,
  };
}

function titleGroups(section: ParsedSection): ReleaseEntryGroup[] {
  return section.groups
    .map((group) => ({ name: group.name, entries: group.entries.map(rowFromTitle) }))
    .filter((group) => group.entries.length > 0);
}

function findCommit(highlight: ParsedEntry, commits: ParsedSection): ParsedEntry | undefined {
  const ids = new Set(highlight.prs.map((pr) => pr.number));
  return commits.entries.find((commit) => commit.prs.some((pr) => ids.has(pr.number)));
}

function groupsForHighlights(notes: ParsedSection, commits: ParsedSection): ReleaseEntryGroup[] {
  const matchedByCommit = new Map<ParsedEntry, ParsedEntry[]>();
  const unmatchedByGroup = new Map<string, ParsedEntry[]>();
  for (const highlight of notes.entries) {
    const matchingCommit = findCommit(highlight, commits);
    if (matchingCommit) {
      const current = matchedByCommit.get(matchingCommit) ?? [];
      current.push(highlight);
      matchedByCommit.set(matchingCommit, current);
    } else {
      const current = unmatchedByGroup.get(highlight.group) ?? [];
      current.push(highlight);
      unmatchedByGroup.set(highlight.group, current);
    }
  }

  const output: ReleaseEntryGroup[] = [];
  for (const group of commits.groups) {
    const entries = group.entries.flatMap((commit) =>
      (matchedByCommit.get(commit) ?? []).map((highlight) => rowFromHighlight(highlight, commit)),
    );
    if (entries.length) output.push({ name: group.name, entries });
  }
  for (const group of notes.groups) {
    const unmatched = unmatchedByGroup.get(group.name);
    if (unmatched?.length) {
      output.push({ name: group.name, entries: unmatched.map((entry) => rowFromHighlight(entry)) });
    }
  }
  return output;
}

export function parseChangelogEntries(notes: string, commits = ""): ParsedChangelogEntries | null {
  const parsedNotes = parseSection(notes);
  const parsedCommits = parseSection(commits);
  if (!parsedNotes || !parsedCommits) return null;
  // A release without a separate commit list is itself a list of commit titles.
  if (!parsedCommits.entries.length) return { highlights: titleGroups(parsedNotes), commits: [] };

  const highlightsByCommit = new Map<ParsedEntry, ParsedEntry[]>();
  for (const highlight of parsedNotes.entries) {
    const matchingCommit = findCommit(highlight, parsedCommits);
    if (matchingCommit) {
      const current = highlightsByCommit.get(matchingCommit) ?? [];
      current.push(highlight);
      highlightsByCommit.set(matchingCommit, current);
    }
  }

  return {
    highlights: groupsForHighlights(parsedNotes, parsedCommits),
    commits: parsedCommits.groups
      .map((group) => ({
        name: group.name,
        entries: group.entries.map((commit) => {
          const [highlight, ...additional] = highlightsByCommit.get(commit) ?? [];
          return highlight
            ? rowFromHighlights(highlight, additional, commit)
            : rowFromTitle(commit);
        }),
      }))
      .filter((group) => group.entries.length > 0),
  };
}
