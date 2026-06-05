import DiffMatchPatch from 'diff-match-patch';

const dmp = new DiffMatchPatch();

export interface DiffLine {
  type: 'add' | 'remove' | 'equal';
  line: string;
}

export function computeTextDiff(oldText: string, newText: string): DiffLine[] {
  const diffs = dmp.diff_main(oldText, newText);
  dmp.diff_cleanupSemantic(diffs);

  const lines: DiffLine[] = [];
  for (const [op, text] of diffs) {
    const type = op === -1 ? 'remove' : op === 1 ? 'add' : 'equal';
    const splitLines = text.split('\n');
    for (let i = 0; i < splitLines.length; i++) {
      const line = splitLines[i];
      // Don't add empty trailing line from split
      if (i === splitLines.length - 1 && line === '' && text.endsWith('\n')) continue;
      lines.push({ type, line });
    }
  }
  return lines;
}

export function computeJsonDiff(
  oldObj: Record<string, unknown>,
  newObj: Record<string, unknown>
): { added: string[]; removed: string[]; modified: string[]; unchanged: string[] } {
  const oldKeys = Object.keys(oldObj);
  const newKeys = Object.keys(newObj);
  const allKeys = Array.from(new Set([...oldKeys, ...newKeys]));

  const added: string[] = [];
  const removed: string[] = [];
  const modified: string[] = [];
  const unchanged: string[] = [];

  for (const key of allKeys) {
    const inOld = oldKeys.includes(key);
    const inNew = newKeys.includes(key);

    if (!inOld && inNew) {
      added.push(key);
    } else if (inOld && !inNew) {
      removed.push(key);
    } else if (JSON.stringify(oldObj[key]) !== JSON.stringify(newObj[key])) {
      modified.push(key);
    } else {
      unchanged.push(key);
    }
  }

  return { added, removed, modified, unchanged };
}

export function prettyJson(obj: unknown): string {
  return JSON.stringify(obj, null, 2);
}
