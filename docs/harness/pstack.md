# Run pstack on Capy, Pi Roam, and T3 Code

Use the original [playbooks](../../skills/poteto-mode/SKILL.md#playbooks), [Poteto delegate](../../agents/poteto-agent.md) and [comment reviewer](../../agents/comment-sicko.md). This adapter translates their operations. For an [rstack issue run](../../skills/issue-worker/SKILL.md), the issue workflow owns the draft PR, verification and handoff.

## Start a session

Open a session with shell and checkout access. Give it the path to `skills/poteto-mode/SKILL.md` in this checkout and this adapter. Read a linked skill yourself when the host cannot resolve or invoke its name. For a direct skill invocation, read its `SKILL.md` in the same checkout. Paths for delegated agents must exist in their checkout. Pass the commit and repo when they cannot see your filesystem.

| Operation | [Capy](capy.md) | [Pi Roam](pi-roam.md) | [T3 Code](t3-code.md) |
| --- | --- | --- | --- |
| Start a delegate | Open a thread on an allowed device. Send its role file and checkout coordinates. | Open a session with `start`. Use the configured placement and name the checkout in the assignment. | Use `delegate_task` with the selected connection. Use `isolation: worktree` when the playbook needs a separate checkout. |
| Read and resume | Read the thread with `tools.thread.get`, resume by thread ID. | Read or send to the session using the adapter operations. | Read with `t3_thread_read`, resume with `t3_thread_send`. |
| Wait and wake | Thread completion, subscription or `wait` as configured. | Use the configured session or PR notifications. | Use delegated-task completion, PR watch or `schedule_task` when available and authorized. |
| Ask a person | Use the session question channel, or Agent Notifications if configured. | Use `show` for a decision. Send the supporting context separately if needed. | Use the question channel. Use the secure prompt for secrets. |
| Repo and PR operations | Use the shell and installed forge CLI. | Use the shell and installed forge CLI. | Use the thread’s forge tools where available. |

For a pstack `Task`, preserve its kickoff, parallelism and model choice. Start a fresh context for a verifier and each independent candidate. Use a read-only session if the host offers one. If only a separate writable checkout is available, keep it isolated, instruct the reviewer to leave it untouched and check the tree before accepting its report. A separate writable checkout is not a permission boundary. For a PR review, use the actual PR HEAD and a separate checkout, and preserve the playbook’s criteria and verdict. For visual parity and bug fixes that need a live app, use the browser, terminal or app-control surface the host exposes. Keep the evidence the playbook requires.

## Model selection

Keep the original `setup-pstack` role names, budget and candidate lists. On these three hosts, use `~/.config/rstack/pstack-models.md` for that table. Keep the table format from [setup-pstack](../../skills/setup-pstack/SKILL.md). Read it explicitly when selecting a model. It is not an automatically loaded rule on these hosts. On setup, detect models from the host and validate each entry before writing the table. When the original default names an unavailable variant, leave that role unset and report which explicit selection it needs. Resolve that role before opening a delegate. To use a different supported variant, choose it explicitly and record the choice in the table. The Cursor slug migration and its mandatory fast suffix apply to the Cursor rule only. Existing Cursor and Claude Code rules have their own locations.

For each entry selected by pstack, translate it at launch:

```sh
node scripts/model.mjs --role implementation --harness pi-roam \
  --pstack-model gemini-4-neon-high --catalog /path/to/host-catalog.json
```

Use the intended rstack role when recording the selection. In T3 Code this path checks delegation capability, including whether it can launch a child from the current provider. The supplied pstack model determines the profile and requested effort. `auto` and `inherit-parent` return `{"inherit":true}`. Omit the model override only when the client really can inherit it. For T3 Code, use the native catalog and `--instance` when required. Follow [Models and platforms](../models.md) to collect a catalog or configure DeepSeek using the exact native ID. An unknown model, missing effort, ambiguous match, disabled instance or unsupported variant stops that model selection.

A pstack slug ending in `-fast` requests a variant. An entry in `pstack_aliases` in the user model config maps an exact slug to a named profile. Use an alias only after verifying the corresponding variant, or after the user explicitly authorizes the different selection. The suffix is never removed automatically. If an exact native model is already in the host catalog, choose it directly with `--model` and pass only its supported effort. For a native ID used to open a T3 Code delegate, add `--delegate`. Record which IDs and efforts actually executed. Judge panels and cross-model evals need independent eligible participants as required by their playbooks.

## Capabilities used by the playbooks

| pstack capability | Adaptation |
| --- | --- |
| Task modes, worktrees and files | Apply the delegate rules above. For a textual attachment the delegate cannot open, provide an authorized path or the needed excerpt. An external cloud dispatcher is interchangeable only when it preserves isolation, evidence and context boundaries. |
| Tasks, Project work, workspace inventory and transcripts | Keep the playbook’s plan in the host task list or a local plan. Use available session history, current checkout and forge records for Recall, Reflect and Session pickup. Limit transcript reads to this workspace. Mark any history the host cannot access. |
| Tests, checkpoints and formal verification | Run the same commands against the same tree. Keep before and after evidence. Formal verification is conditional on the project. Use the project's installed toolchain and dependencies. |
| Opening, babysitting and shipping PRs | Use the available forge tools and the shared `watch-pr` if installed. Read existing Bugbot findings from the forge. Starting Bugbot requires a configured Cursor integration. Work that depended on starting it reports that limitation. |
| Runtime forensics, trace forensics, control-cli and control-ui | Use the app’s actual process, traces, and browser or terminal tools. Keep the same evidence requirements. Use local project equivalents for lint and verification. An unobserved surface stays unverified. |
| Autonomous runs, loops and Automations | Use native wakes only where available. A timer or callback cannot stand in for a missing event source. Record where the host cannot keep the loop alive or access the original automation. |

When the host lacks a capability, name the affected step and its evidence. Continue independent steps. If the unavailable capability is required for a verdict, completion or merge, leave that gate pending. Use the [original guide](../guide/README.md) for the workflow and this file for those platform decisions.

[Claude Desktop](claude-desktop.md) can load the same workflow and role documents through a local read-only MCP server.
