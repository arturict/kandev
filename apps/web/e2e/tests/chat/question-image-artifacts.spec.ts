import fs from "node:fs";
import path from "node:path";
import { expect, test } from "../../fixtures/test-base";
import { openImageQuestions, taskArtifactQuestionScript } from "./question-image-helpers";

test("shows question images saved in task artifacts", async ({ testPage, apiClient, seedData }) => {
  test.setTimeout(180_000);

  const { session } = await openImageQuestions(
    testPage,
    apiClient,
    seedData,
    seedData.worktreeExecutorProfileId,
    {
      script: taskArtifactQuestionScript(),
      afterPending: async (taskId) => {
        const environment = await apiClient.getTaskEnvironment(taskId);
        const repositoryPath = environment?.repos?.[0]?.worktree_path;
        if (!repositoryPath) {
          throw new Error("Task repository is unavailable after the question is pending");
        }
        const taskRoot = path.dirname(repositoryPath);
        const artifactDirectory = path.join(taskRoot, ".kandev-artifacts");
        fs.mkdirSync(artifactDirectory, { recursive: true });
        fs.copyFileSync(
          path.resolve(__dirname, "../../fixtures/rich-output-image.png"),
          path.join(artifactDirectory, "question-preview.png"),
        );
      },
    },
  );

  const image = session
    .clarificationOverlay()
    .getByRole("img", { name: "Proposed layout", exact: true });
  await expect(image).toBeVisible();
  await expect
    .poll(() => image.evaluate((element) => (element as HTMLImageElement).naturalWidth))
    .toBeGreaterThan(0);
});
