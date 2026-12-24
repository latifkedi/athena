// When each content file was first added and last changed, read once from git at build time.
// The deploy workflow checks out the full history (fetch-depth: 0) so these dates are real;
// without history (a shallow clone) every file simply gets the date of the latest commit.
import { execFileSync } from 'node:child_process';

export interface FileDates {
  created: string; // YYYY-MM-DD
  changed: string; // YYYY-MM-DD
}

/**
 * Reads `git log --format=%x00%cs --name-status -M`, newest commit first: the first date seen for a file is its last
 * change, the last one its creation. A file moved to another folder is still the same page, so it keeps its older dates.
 */
export function parseLog(log: string): Map<string, FileDates> {
  const map = new Map<string, FileDates>();
  const movedTo = new Map<string, string>();
  for (const block of log.split('\0').slice(1)) {
    const [date, ...lines] = block.trim().split('\n');
    for (const line of lines.filter(Boolean)) {
      const paths = line.split('\t').slice(1); // M <path>, or R098 <old> <new>
      const path = paths.at(-1)!;
      const now = movedTo.get(path) ?? path;
      const d = map.get(now);
      if (d) d.created = date;
      else map.set(now, { created: date, changed: date });
      if (paths.length > 1) movedTo.set(paths[0], now);
    }
  }
  return map;
}

let cache: Map<string, FileDates> | null = null;

function load(): Map<string, FileDates> {
  try {
    return parseLog(
      execFileSync('git', ['log', '--format=%x00%cs', '--name-status', '-M', '--', 'content/nodes'], {
        encoding: 'utf8',
        maxBuffer: 64 * 1024 * 1024,
      }),
    );
  } catch {
    return new Map();
  }
}

/** Dates for a repository-relative path such as "content/nodes/fizik/fizik.yaml". */
export function datesOf(file: string): FileDates | undefined {
  cache ??= load();
  return cache.get(file.replace(/^\//, ''));
}
