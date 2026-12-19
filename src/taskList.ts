import { App, Component, MarkdownRenderer, TFile } from "obsidian";
import type { StatusReader } from "./statuses";
import { Task, TaskHeading, buildTaskRows, isMarked, toggleTask } from "./tasks";

export interface TaskListProps {
	app: App;
	owner: Component;
	container: HTMLElement;
	file: TFile;
	tasks: Task[];
	showHeadings?: boolean;
	readStatus: StatusReader;
	followsTasksCycle: boolean;
	onTaskToggled: () => void;
}

export function renderTaskList(props: TaskListProps): void {
	for (const row of buildTaskRows(props.tasks, props.showHeadings === true)) {
		if (row.kind === "heading") {
			renderHeadingRow(props.container, row.heading);
			continue;
		}

		renderTaskRow(props, row.task);
	}
}

function renderHeadingRow(container: HTMLElement, heading: TaskHeading): void {
	const row = container.createDiv({ cls: "task-overview-heading", text: heading.text });
	row.setAttribute("data-level", String(heading.level));
}

function renderTaskRow(props: TaskListProps, task: Task): void {
	const row = props.container.createDiv({ cls: "task-overview-item" });
	row.addClass(`is-${task.status}`);
	row.style.setProperty("--task-depth", String(task.depth));
	row.dataset.task = task.statusChar;

	const checkbox = row.createEl("input", {
		cls: "task-overview-item-checkbox",
		type: "checkbox",
	});
	checkbox.dataset.task = task.statusChar;
	checkbox.checked = isMarked(task.statusChar);
	checkbox.addEventListener("click", (event) => {
		event.stopPropagation();
		void toggleTask(props.app, props.file, task, props.readStatus, props.followsTasksCycle).then(() => props.onTaskToggled());
	});

	const label = row.createDiv({ cls: "task-overview-item-label" });
	void MarkdownRenderer.render(props.app, task.text, label, props.file.path, props.owner);

	row.addEventListener("click", () => void openNote(props.app, props.file, task.line));
}

export async function openNote(app: App, file: TFile, line?: number): Promise<void> {
	const leaf = app.workspace.getMostRecentLeaf() ?? app.workspace.getLeaf(true);
	if (line === undefined) return leaf.openFile(file);
	const position = { line, ch: 0 };
	await leaf.openFile(file, { eState: { line, cursor: { from: position, to: position } } });
}
