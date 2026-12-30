import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { readdirSync, rmSync, utimesSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, test } from "node:test";

const ids: string[] = [];
const markers = () => readdirSync(tmpdir()).filter((file) => ids.some((id) => file.includes(id)));
after(() => markers().forEach((file) => rmSync(path.join(tmpdir(), file))));

function newSession() {
  const id = randomUUID();
  ids.push(id);
  const run = (event: object) =>
    execFileSync("node", [path.join(import.meta.dirname, "writing-hook.ts")], {
      input: JSON.stringify({ session_id: id, hook_event_name: "PreToolUse", ...event }),
      encoding: "utf8",
    });
  return {
    edit: (file: string, agent?: string) => run({ tool_input: { file_path: `/repo/${file}` }, agent_id: agent }),
    bash: (command: string) => run({ tool_input: { command } }),
    restart: () => run({ hook_event_name: "SessionStart" }),
    /** Pretend a minute went by, so Claude had time to read. */
    wait: () => markers().forEach((file) => utimesSync(path.join(tmpdir(), file), 0, 0)),
  };
}

test("the first lesson edit is refused and shows both guides", () => {
  const { edit, wait } = newSession();
  const answer = JSON.parse(edit("src/lessons/New.tsx")).hookSpecificOutput;
  assert.equal(answer.permissionDecision, "deny");
  assert.match(answer.permissionDecisionReason, /# How the site talks/);
  assert.match(answer.permissionDecisionReason, /# Write a lesson/);
  assert.match(edit("src/lessons/Other.tsx"), /deny/, "a second edit sent along with the first is refused too");
  wait();
  assert.equal(edit("src/lessons/New.tsx"), "");
});

test("other site text only shows the writing guide", () => {
  const answer = newSession().edit("src/components/RevealPanel.tsx");
  assert.match(answer, /How the site talks/);
  assert.doesNotMatch(answer, /# Write a lesson/);
});

test("a script that names a lesson is refused too", () => {
  assert.match(newSession().bash("sed -i '' s/a/b/ src/lessons/WinterWoods.tsx"), /deny/);
});

test("a shortened conversation and a new agent get the guides again", () => {
  const { edit, wait, restart } = newSession();
  edit("src/lessons/New.tsx");
  wait();
  assert.match(edit("src/lessons/New.tsx", "agent-1"), /deny/);
  restart();
  assert.match(edit("src/lessons/New.tsx"), /deny/);
});

test("files without site text go through", () => {
  const { edit, bash } = newSession();
  assert.equal(edit("src/lessons/Crop.module.css"), "");
  assert.equal(edit("worker/index.ts"), "");
  assert.equal(bash("npm test"), "");
});
