// Claude Code runs this by itself before Claude edits a file or runs a command (.claude/settings.json).
// The first time Claude touches text that people read on the site, the edit is refused and Claude gets
// WRITING.md instead. For a lesson it also gets the steps in the write-lesson skill. Then it can try again.
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const GUIDES = [
  {
    name: "text",
    file: "WRITING.md",
    // Files with text for people, and the prompt that writes the daily explanation at night.
    paths: /src\/(lessons|components|pages)(\/(.*\.tsx|lessons\.ts)?)?$|catalog\/photos|scripts\/judge\.ts/,
    inCommand: /src\/(lessons|components|pages)\b|catalog\/photos|scripts\/judge\.ts/,
  },
  {
    name: "lesson",
    file: ".claude/skills/write-lesson/SKILL.md",
    paths: /src\/lessons\/(.*\.tsx|lessons\.ts)$/,
    inCommand: /src\/lessons\b/,
  },
];

/** Several edits can arrive together. Within this time, Claude can't have read the guide yet. */
const TOO_SOON_MS = 2000;

const root = path.join(import.meta.dirname, "..");
const input = JSON.parse(readFileSync(0, "utf8"));
const session = `dailycomposition-guide-${input.session_id}`;

if (input.hook_event_name === "SessionStart") {
  // A new or shortened conversation may not have the guides anymore, so show them again.
  for (const file of readdirSync(tmpdir())) {
    if (file.startsWith(session)) rmSync(path.join(tmpdir(), file));
  }
} else {
  const unread = GUIDES.filter(isTouched).filter((guide) => !wasShown(guide.name));
  if (unread.length > 0) {
    const guides = unread.map((guide) => `# From ${guide.file}\n\n${readFileSync(path.join(root, guide.file), "utf8")}`);
    const reason = [
      "This touches text that people read on the site, so nothing was changed yet. These are the project's",
      "guides for it. The same edit works after this, once the text follows them.\n\n",
    ].join(" ");
    console.log(
      JSON.stringify({
        hookSpecificOutput: {
          hookEventName: "PreToolUse",
          permissionDecision: "deny",
          permissionDecisionReason: reason + guides.join("\n\n"),
        },
      }),
    );
  }
}

function isTouched(guide: (typeof GUIDES)[number]): boolean {
  const { file_path: filePath, command } = input.tool_input;
  if (filePath) return guide.paths.test(filePath);
  if (!command) return false;
  if (guide.inCommand.test(command)) return true;
  // A script can change files without naming them, so look at what's about to be committed too.
  return /\bgit\b.*\bcommit\b/.test(command) && changedFiles().some((file) => guide.paths.test(file));
}

function changedFiles(): string[] {
  const git = (...args: string[]) => execFileSync("git", args, { cwd: root, encoding: "utf8" }).split("\n");
  return [...git("diff", "HEAD", "--name-only"), ...git("ls-files", "--others", "--exclude-standard")];
}

/** Every agent has its own conversation, so each one gets the guides. */
function wasShown(name: string): boolean {
  const marker = path.join(tmpdir(), `${session}-${input.agent_id ?? "main"}-${name}`);
  if (existsSync(marker)) return Date.now() - statSync(marker).mtimeMs > TOO_SOON_MS;
  writeFileSync(marker, "");
  return false;
}
