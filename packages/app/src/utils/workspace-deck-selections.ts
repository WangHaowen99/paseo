export interface WorkspaceDeckSelection {
  serverId: string;
  workspaceId: string;
}

export function workspaceSelectionsEqual(
  left: WorkspaceDeckSelection | null | undefined,
  right: WorkspaceDeckSelection | null | undefined,
): boolean {
  return left?.serverId === right?.serverId && left?.workspaceId === right?.workspaceId;
}

function normalizeMountCap(cap: number): number {
  if (!Number.isFinite(cap)) {
    return 1;
  }
  return Math.max(1, Math.floor(cap));
}

export function updateMountedWorkspaceSelections<T extends WorkspaceDeckSelection>(input: {
  current: T[];
  active: T | null | undefined;
  cap: number;
}): T[] {
  if (!input.active) {
    return [];
  }

  const cap = normalizeMountCap(input.cap);
  const nextSelections: T[] = [input.active];
  for (const selection of input.current) {
    if (workspaceSelectionsEqual(selection, input.active)) {
      continue;
    }
    if (nextSelections.some((mounted) => workspaceSelectionsEqual(mounted, selection))) {
      continue;
    }
    nextSelections.push(selection);
    if (nextSelections.length >= cap) {
      break;
    }
  }

  if (
    nextSelections.length === input.current.length &&
    nextSelections.every((selection, index) =>
      workspaceSelectionsEqual(selection, input.current[index]),
    )
  ) {
    return input.current;
  }

  return nextSelections;
}
