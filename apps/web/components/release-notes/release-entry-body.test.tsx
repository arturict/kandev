import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { StateProvider } from "@/components/state-provider";
import { ToastProvider } from "@/components/toast-provider";
import { ReleaseEntryBody } from "./release-entry-body";

afterEach(cleanup);

const pr = (number: number) => `([#${number}](https://github.com/kdlbs/kandev/pull/${number}))`;
const credit = (name: string) => `by [@${name}](https://github.com/${name})`;

// @covers AC-RELEASE-PR-CHANGELOG-006.2 AC-RELEASE-PR-CHANGELOG-006.3
it("shows highlighted rows, opens severity entries, and scopes the mode to a release", () => {
  render(
    <ToastProvider>
      <StateProvider>
        <>
          <ReleaseEntryBody
            entry={{
              version: "2.0.0",
              date: "2026-12-29",
              notes: [
                "### Features",
                `- Set a restore point before upgrading. ${pr(10)} ${credit("ada")}`,
                "### Breaking Changes",
                `- **Breaking change** · Keep old backups safe. ${pr(11)} ${credit("grace")}`,
              ].join("\n"),
              commits: [
                "### Features",
                `- feat(settings): add **restore** points ${pr(10)} ${credit("ada")}`,
                "### Bug Fixes",
                `- fix(storage): prevent unsafe restore ${pr(11)} ${credit("grace")}`,
                "### Documentation",
                `- docs(settings): explain restore limits ${pr(12)} ${credit("linus")}`,
              ].join("\n"),
            }}
          />
          <ReleaseEntryBody
            entry={{
              version: "1.0.0",
              date: "2026-10-01",
              notes: `### Features\n- Keep retries local. ${pr(30)} ${credit("ada")}`,
              commits: `### Features\n- feat(runtime): keep retry policy local ${pr(30)} ${credit("ada")}`,
            }}
          />
          <ReleaseEntryBody
            entry={{
              version: "0.9.9",
              date: "2026-09-29",
              notes: "",
              commits: `### Bug Fixes\n- fix(runtime): restore task history ${pr(29)} ${credit("ada")}`,
            }}
          />
        </>
      </StateProvider>
    </ToastProvider>,
  );

  const modern = within(screen.getByTestId("host-changelog-2.0.0"));
  const older = within(screen.getByTestId("host-changelog-1.0.0"));
  const commitOnly = within(screen.getByTestId("host-changelog-0.9.9"));
  const featureTrigger = modern.getByRole("button", { name: /Add restore points/ });
  expect(featureTrigger.querySelector("strong")?.textContent).toBe("restore");
  expect(featureTrigger.textContent).not.toContain("**");
  expect(featureTrigger.getAttribute("aria-expanded")).toBe("false");
  expect(modern.getByRole("radio", { name: "Highlights" }).getAttribute("aria-checked")).toBe(
    "true",
  );
  expect(modern.getByRole("heading", { name: "Features 1" })).toBeTruthy();
  expect(
    modern.getByRole("button", { name: /Prevent unsafe restore/ }).getAttribute("aria-expanded"),
  ).toBe("true");
  expect(modern.getByText("Keep old backups safe.")).toBeTruthy();
  expect(modern.queryByText("Explain restore limits")).toBeNull();

  fireEvent.click(modern.getByRole("radio", { name: "All commits" }));
  expect(modern.getByRole("radio", { name: "All commits" }).getAttribute("aria-checked")).toBe(
    "true",
  );
  expect(modern.getByText("Explain restore limits")).toBeTruthy();
  expect(older.getByRole("radio", { name: "Highlights" }).getAttribute("aria-checked")).toBe(
    "true",
  );
  expect(commitOnly.queryByRole("radio", { name: "Highlights" })).toBeNull();
  expect(commitOnly.getByTestId("release-entry-list").getAttribute("data-view")).toBe("commits");
  expect(commitOnly.getByText("Restore task history")).toBeTruthy();
});

// @covers AC-RELEASE-PR-CHANGELOG-006.4
it("keeps release prose as formatted Markdown when rows cannot represent it", () => {
  render(
    <ToastProvider>
      <StateProvider>
        <ReleaseEntryBody
          entry={{
            version: "0.9.0",
            date: "2026-09-01",
            notes: "### Release summary\n\n**Keep all details.**",
          }}
        />
      </StateProvider>
    </ToastProvider>,
  );

  expect(screen.getByRole("heading", { name: "Release summary" })).toBeTruthy();
  expect(screen.getByText("Keep all details.")).toBeTruthy();
});

// @covers AC-RELEASE-PR-CHANGELOG-006.4
it("keeps heading-only release Markdown readable when a parsed view has no rows", () => {
  render(
    <ToastProvider>
      <StateProvider>
        <ReleaseEntryBody
          entry={{
            version: "0.8.0",
            date: "2026-08-01",
            notes: "### Features",
          }}
        />
      </StateProvider>
    </ToastProvider>,
  );

  expect(screen.getByRole("heading", { name: "Features" })).toBeTruthy();
});
