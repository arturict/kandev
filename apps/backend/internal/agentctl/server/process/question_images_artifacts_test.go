package process

import (
	"os"
	"path/filepath"
	"testing"

	"github.com/kandev/kandev/internal/agentctl/server/config"
	"github.com/kandev/kandev/internal/common/imagepreview"
	"github.com/kandev/kandev/internal/common/logger"
	storageworkspaces "github.com/kandev/kandev/internal/system/storage/workspaces"
	"github.com/stretchr/testify/require"
)

// @covers AC-TASKS-QUESTION-IMAGES-002.7
func TestQuestionImageTaskArtifacts(t *testing.T) {
	t.Run("reads from task root with checkout workspace", func(t *testing.T) {
		_, repo, want := questionImageTaskArtifactsFixture(t, true)
		manager := NewManager(&config.InstanceConfig{WorkDir: repo}, logger.Default())
		t.Cleanup(manager.stopWorkspaceTrackers)

		content, err := manager.ReadQuestionImage(t.Context(), ".kandev-artifacts/screen.png", "")

		require.NoError(t, err)
		require.Equal(t, want, content.Bytes)
	})

	t.Run("reads from task root workspace", func(t *testing.T) {
		_, taskRoot, want := questionImageTaskArtifactsFixture(t, false)
		manager := NewManager(&config.InstanceConfig{WorkDir: taskRoot}, logger.Default())
		t.Cleanup(manager.stopWorkspaceTrackers)

		content, err := manager.ReadQuestionImage(t.Context(), ".kandev-artifacts/screen.png", "")

		require.NoError(t, err)
		require.Equal(t, want, content.Bytes)
	})

	t.Run("workspace file takes precedence", func(t *testing.T) {
		_, repo, artifact := questionImageTaskArtifactsFixture(t, true)
		workspacePath := filepath.Join(repo, storageworkspaces.TaskArtifactsDirName, "screen.png")
		require.NoError(t, os.MkdirAll(filepath.Dir(workspacePath), 0o700))
		workspace := writeQuestionImageFixture(t, filepath.Dir(workspacePath), 3)
		manager := NewManager(&config.InstanceConfig{WorkDir: repo}, logger.Default())
		t.Cleanup(manager.stopWorkspaceTrackers)

		content, err := manager.ReadQuestionImage(t.Context(), ".kandev-artifacts/screen.png", "")

		require.NoError(t, err)
		require.NotEqual(t, artifact, workspace)
		require.Equal(t, workspace, content.Bytes)
	})

	t.Run("explicit repository scope does not use task artifacts", func(t *testing.T) {
		_, taskRoot, _ := questionImageTaskArtifactsFixture(t, false)
		manager := NewManager(&config.InstanceConfig{WorkDir: taskRoot}, logger.Default())
		t.Cleanup(manager.stopWorkspaceTrackers)

		content, err := manager.ReadQuestionImage(t.Context(), ".kandev-artifacts/screen.png", "repo")

		require.Nil(t, content)
		require.ErrorIs(t, err, imagepreview.NotFound)
	})

	t.Run("reads through a symlinked workspace path", func(t *testing.T) {
		_, taskRoot, want := questionImageTaskArtifactsFixture(t, false)
		link := filepath.Join(t.TempDir(), "workspace-link")
		if err := os.Symlink(taskRoot, link); err != nil {
			t.Skipf("symlink unavailable: %v", err)
		}
		manager := NewManager(&config.InstanceConfig{WorkDir: link}, logger.Default())
		t.Cleanup(manager.stopWorkspaceTrackers)

		content, err := manager.ReadQuestionImage(t.Context(), ".kandev-artifacts/screen.png", "")

		require.NoError(t, err)
		require.Equal(t, want, content.Bytes)
	})

	t.Run("workspace folder alias does not use task artifacts", func(t *testing.T) {
		_, repo, _ := questionImageTaskArtifactsFixture(t, true)
		require.NoError(t, os.Mkdir(filepath.Join(repo, ".git"), 0o700))
		_ = writeQuestionImageFixture(t, repo, 2)
		manager := NewManager(&config.InstanceConfig{WorkDir: repo}, logger.Default())
		t.Cleanup(manager.stopWorkspaceTrackers)

		_, err := manager.ReadQuestionImage(t.Context(), "screen.png", "repo")
		require.NoError(t, err, "the alias must select the workspace root")
		require.NoError(t, os.Remove(filepath.Join(repo, "screen.png")))
		content, err := manager.ReadQuestionImage(t.Context(), ".kandev-artifacts/screen.png", "repo")

		require.Nil(t, content)
		require.ErrorIs(t, err, imagepreview.NotFound)
	})

	t.Run("missing ownership marker does not enable fallback", func(t *testing.T) {
		taskRoot := t.TempDir()
		repo := filepath.Join(taskRoot, "repo")
		require.NoError(t, os.Mkdir(repo, 0o700))
		artifacts := filepath.Join(taskRoot, storageworkspaces.TaskArtifactsDirName)
		require.NoError(t, os.Mkdir(artifacts, 0o700))
		_ = writeQuestionImageFixture(t, artifacts, 2)
		manager := NewManager(&config.InstanceConfig{WorkDir: repo}, logger.Default())
		t.Cleanup(manager.stopWorkspaceTrackers)

		content, err := manager.ReadQuestionImage(t.Context(), ".kandev-artifacts/screen.png", "")

		require.Nil(t, content)
		require.ErrorIs(t, err, imagepreview.NotFound)
	})

	t.Run("symlinked artifacts folder is rejected", func(t *testing.T) {
		taskRoot, repo, _ := questionImageTaskArtifactsFixture(t, true)
		artifacts := filepath.Join(taskRoot, storageworkspaces.TaskArtifactsDirName)
		require.NoError(t, os.RemoveAll(artifacts))
		outside := t.TempDir()
		_ = writeQuestionImageFixture(t, outside, 2)
		if err := os.Symlink(outside, artifacts); err != nil {
			t.Skipf("symlink unavailable: %v", err)
		}
		manager := NewManager(&config.InstanceConfig{WorkDir: repo}, logger.Default())
		t.Cleanup(manager.stopWorkspaceTrackers)

		content, err := manager.ReadQuestionImage(t.Context(), ".kandev-artifacts/screen.png", "")

		require.Nil(t, content)
		require.Error(t, err)
	})

	t.Run("symlink that leaves artifacts folder is rejected", func(t *testing.T) {
		_, repo, _ := questionImageTaskArtifactsFixture(t, true)
		artifacts := filepath.Join(filepath.Dir(repo), storageworkspaces.TaskArtifactsDirName)
		outside := t.TempDir()
		_ = writeQuestionImageFixture(t, outside, 2)
		if err := os.Symlink(filepath.Join(outside, "screen.png"), filepath.Join(artifacts, "escape.png")); err != nil {
			t.Skipf("symlink unavailable: %v", err)
		}
		manager := NewManager(&config.InstanceConfig{WorkDir: repo}, logger.Default())
		t.Cleanup(manager.stopWorkspaceTrackers)

		content, err := manager.ReadQuestionImage(t.Context(), ".kandev-artifacts/escape.png", "")

		require.Nil(t, content)
		require.Error(t, err)
	})

	t.Run("path traversal remains unsupported", func(t *testing.T) {
		_, repo, _ := questionImageTaskArtifactsFixture(t, true)
		manager := NewManager(&config.InstanceConfig{WorkDir: repo}, logger.Default())
		t.Cleanup(manager.stopWorkspaceTrackers)

		content, err := manager.ReadQuestionImage(t.Context(), ".kandev-artifacts/../screen.png", "")

		require.Nil(t, content)
		require.ErrorIs(t, err, imagepreview.Unsupported)
	})
}

func questionImageTaskArtifactsFixture(t *testing.T, checkoutWorkspace bool) (string, string, []byte) {
	t.Helper()
	taskRoot := t.TempDir()
	repo := filepath.Join(taskRoot, "repo")
	require.NoError(t, os.Mkdir(repo, 0o700))
	require.NoError(t, storageworkspaces.WriteOwnershipMarker(taskRoot, storageworkspaces.OwnershipMarker{
		TaskID: "task", TaskDirName: filepath.Base(taskRoot), LayoutVersion: storageworkspaces.LayoutVersionSemantic,
	}))
	artifacts := filepath.Join(taskRoot, storageworkspaces.TaskArtifactsDirName)
	require.NoError(t, os.Mkdir(artifacts, 0o700))
	want := writeQuestionImageFixture(t, artifacts, 2)
	if checkoutWorkspace {
		return taskRoot, repo, want
	}
	return taskRoot, taskRoot, want
}
