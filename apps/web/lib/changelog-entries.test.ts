import changelogData from "@/generated/changelog.json";
import { describe, expect, it } from "vitest";
import { parseChangelogEntries } from "./changelog-entries";

const pullRequest = (number: number) =>
  `([#${number}](https://github.com/kdlbs/kandev/pull/${number}))`;
const author = (name: string) => `by [@${name}](https://github.com/${name})`;
const featuresMarkdownHeading = "### Features";

function entryCount(markdown: string) {
  return markdown.split(/\r?\n/).filter((line) => /^-\s+/.test(line)).length;
}

function findGroup(
  groups: NonNullable<ReturnType<typeof parseChangelogEntries>>["highlights"],
  name: string,
) {
  return groups.find((group) => group.name === name);
}

describe("parseChangelogEntries", () => {
  // @covers AC-RELEASE-PR-CHANGELOG-006.1 AC-RELEASE-PR-CHANGELOG-006.2 AC-RELEASE-PR-CHANGELOG-006.4
  it("moves titled highlights into their commit group and keeps unmatched severity entries", () => {
    const parsed = parseChangelogEntries(
      [
        "### Breaking Changes",
        `- **Breaking change** · Keep saved work after reconnect. ${pullRequest(42)} ${author("ada")}`,
        "  ![Recovery panel](https://example.com/recovery.png)",
        "### Warnings",
        `- **Warning** · Check the workspace before restoring. ${pullRequest(99)} ${author("grace")}`,
      ].join("\n"),
      [
        "### Features",
        `- feat(settings): add scoped recovery ${pullRequest(70)} ${pullRequest(42)} ${author("ada")}`,
        "### Bug Fixes",
        `- fix(workspace): guard restore operation ${pullRequest(7)} ${author("linus")}`,
      ].join("\n"),
    );

    expect(parsed).not.toBeNull();
    if (!parsed) return;
    const feature = findGroup(parsed.highlights, "Features");
    const warning = findGroup(parsed.highlights, "Warnings");
    expect(feature?.entries).toEqual([
      {
        headline: "Add scoped recovery",
        details: "Keep saved work after reconnect.",
        media: ["![Recovery panel](https://example.com/recovery.png)"],
        category: "breaking",
        prs: [
          { number: "70", url: "https://github.com/kdlbs/kandev/pull/70" },
          { number: "42", url: "https://github.com/kdlbs/kandev/pull/42" },
        ],
        author: { name: "ada", url: "https://github.com/ada" },
        expandable: true,
      },
    ]);
    expect(warning?.entries).toEqual([
      {
        headline: "Check the workspace before restoring.",
        details: "",
        media: [],
        category: "warning",
        prs: [{ number: "99", url: "https://github.com/kdlbs/kandev/pull/99" }],
        author: { name: "grace", url: "https://github.com/grace" },
        expandable: false,
      },
    ]);
    expect(parsed.commits[0]?.entries[0]).toMatchObject({
      headline: "Add scoped recovery",
      category: "breaking",
      expandable: true,
    });
    expect(parsed.commits[1]?.entries[0]).toMatchObject({
      headline: "Guard restore operation",
      expandable: false,
    });
    expect(parsed.commits[1]?.entries[0]).not.toHaveProperty("category");
  });
});

describe("all-commits and fallback parsing", () => {
  // @covers AC-RELEASE-PR-CHANGELOG-006.3
  it("preserves every matching highlight detail and media in the all-commits view", () => {
    const parsed = parseChangelogEntries(
      [
        featuresMarkdownHeading,
        `- Add scoped restore. ${pullRequest(42)} ${author("ada")}`,
        "  ![Restore settings](https://example.com/restore.png)",
        `- Add restore warnings. ${pullRequest(42)} ${author("ada")}`,
        "  ![Restore warning](https://example.com/warning.png)",
      ].join("\n"),
      [
        featuresMarkdownHeading,
        `- feat(settings): add restore support ${pullRequest(42)} ${author("ada")}`,
      ].join("\n"),
    );

    expect(parsed?.commits[0]?.entries[0]).toMatchObject({
      headline: "Add restore support",
      details: "Add scoped restore.\n\nAdd restore warnings.",
      media: [
        "![Restore settings](https://example.com/restore.png)",
        "![Restore warning](https://example.com/warning.png)",
      ],
      expandable: true,
    });
  });

  // @covers AC-RELEASE-PR-CHANGELOG-006.1
  it("cleans titles of a commit-only release without recasing identifiers", () => {
    const parsed = parseChangelogEntries(
      [
        featuresMarkdownHeading,
        "- feat(ios): wire the \\`proxy\\` adapters",
        "- iOS composer keeps drafts",
        "- gRPC streams reconnect",
      ].join("\n"),
    );
    expect(parsed?.highlights[0]?.entries.map((entry) => entry.headline)).toEqual([
      "Wire the `proxy` adapters",
      "iOS composer keeps drafts",
      "gRPC streams reconnect",
    ]);
  });

  // @covers AC-RELEASE-PR-CHANGELOG-006.4
  it("returns null when the Markdown contains content outside groups and entries", () => {
    expect(parseChangelogEntries("Release summary\n\n### Features\n- Keep going")).toBeNull();
  });

  // @covers AC-RELEASE-PR-CHANGELOG-006.1 AC-RELEASE-PR-CHANGELOG-006.2 AC-RELEASE-PR-CHANGELOG-006.4
  it("retains every row in the generated release history", () => {
    for (const release of changelogData) {
      const parsed = parseChangelogEntries(release.notes, release.commits);
      expect(parsed, `release ${release.version}`).not.toBeNull();
      if (!parsed) continue;
      const highlights = parsed.highlights.flatMap((group) => group.entries);
      const commits = parsed.commits.flatMap((group) => group.entries);
      expect(highlights, `highlight rows for ${release.version}`).toHaveLength(
        entryCount(release.notes),
      );
      expect(commits, `commit rows for ${release.version}`).toHaveLength(
        entryCount(release.commits ?? ""),
      );
    }
  });
});
