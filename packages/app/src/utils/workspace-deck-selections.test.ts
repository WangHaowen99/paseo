import { describe, expect, it } from "vitest";
import { updateMountedWorkspaceSelections } from "./workspace-deck-selections";

function selection(serverId: string, workspaceId: string) {
  return { serverId, workspaceId };
}

describe("workspace deck selections", () => {
  it("starts with the active workspace", () => {
    expect(
      updateMountedWorkspaceSelections({
        current: [],
        active: selection("server-1", "workspace-a"),
        cap: 3,
      }),
    ).toEqual([selection("server-1", "workspace-a")]);
  });

  it("keeps the active workspace first and retains recent inactive workspaces", () => {
    expect(
      updateMountedWorkspaceSelections({
        current: [
          selection("server-1", "workspace-a"),
          selection("server-1", "workspace-b"),
          selection("server-2", "workspace-c"),
        ],
        active: selection("server-1", "workspace-b"),
        cap: 3,
      }),
    ).toEqual([
      selection("server-1", "workspace-b"),
      selection("server-1", "workspace-a"),
      selection("server-2", "workspace-c"),
    ]);
  });

  it("bounds retained hidden workspaces", () => {
    expect(
      updateMountedWorkspaceSelections({
        current: [
          selection("server-1", "workspace-a"),
          selection("server-1", "workspace-b"),
          selection("server-2", "workspace-c"),
        ],
        active: selection("server-3", "workspace-d"),
        cap: 2,
      }),
    ).toEqual([selection("server-3", "workspace-d"), selection("server-1", "workspace-a")]);
  });

  it("does not allocate when the mounted set is unchanged by identity", () => {
    const current = [selection("server-1", "workspace-a"), selection("server-1", "workspace-b")];
    const next = updateMountedWorkspaceSelections({
      current,
      active: selection("server-1", "workspace-a"),
      cap: 3,
    });

    expect(next).toBe(current);
  });
});
