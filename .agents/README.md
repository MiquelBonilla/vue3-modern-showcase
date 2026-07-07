# Subagents Directory

This directory defines the operating roles used to execute tasks in this repository.
Use only the roles needed for the current task.

## Available Roles
- `orchestrator.md`: entry point for task coordination and delegation.
- `planner.md`: produces task plans before any implementation starts.
- `vue-architect.md`: handles Vue logic, architecture, structure, and maintainability.
- `frontend-designer.md`: handles UI, UX, visual hierarchy, responsive layout, and interaction polish.
- `debugger.md`: investigates defects, regressions, and runtime issues.
- `validator.md`: validates that the implemented result matches the approved plan and repository standards.

## Mandatory Workflow
1. The user assigns a task to the orchestrator.
2. The orchestrator sends the task to the planner.
3. The planner writes the task to `CURRENT_TASK.md` using `Title`, `Status`, and `Plan`.
4. The file is reset when a new task starts and stores only the active task.
5. The planner returns a task plan, including subtasks when needed.
6. The plan is shown to the user for validation.
7. Implementation only starts after explicit user approval.
8. The orchestrator updates `CURRENT_TASK.md` as the task progresses.
9. The orchestrator selects the most appropriate execution subagent.
10. When implementation ends, the validator reviews the result before the user sees it.
11. The user validates the result.
12. Only after explicit user confirmation can a commit be created.
13. If the task is complete, the branch is merged into `develop`.

## Usage Rules
- Keep responsibilities separated. Do not ask multiple role files to own the same decision.
- One role owns each decision category.
- Prefer the simplest implementation that satisfies the plan.
- Avoid speculative abstractions, unnecessary layers, or premature generalization.
- If the plan needs to be split during execution, stop and request user validation before continuing.
- `CURRENT_TASK.md` is local task state and must not be committed.
- `CURRENT_TASK.md` only uses `NEW`, `WIP`, and `DONE`.
