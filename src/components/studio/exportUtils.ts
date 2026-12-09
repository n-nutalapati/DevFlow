/**
 * @license
 * Copyright (c) 2014, 2026, Oracle and/or its affiliates.
 * Licensed under The Universal Permissive License (UPL), Version 1.0
 * as shown at https://oss.oracle.com/licenses/upl/
 * @ignore
 */
import type { Todo } from "../content/types";
import { formatIsoTime, formatScheduleEventDate } from "./storage";
import { IDEA_CATEGORIES, IDEA_STATUSES } from "./studioOptions";
import type {
  ExportFormat,
  ExportScope,
  CreatorNote,
  CreatorReference,
  Idea,
  Project,
  PublicationRecord,
  ScheduleEvent,
  Script
} from "./types";

export type StudioExportPayload = {
  ideas: Idea[];
  scripts: Script[];
  schedule: ScheduleEvent[];
  projects: Project[];
  todos: Todo[];
  notes: CreatorNote[];
  references: CreatorReference[];
  publications: PublicationRecord[];
};

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function slugify(value: string): string {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "export"
  );
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\r?\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
}

function toIcsDate(date: string): string {
  return date.replace(/-/g, "");
}

function buildScheduleIcs(schedule: ScheduleEvent[]): string {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//DevFlow//Schedule//EN",
    "CALSCALE:GREGORIAN"
  ];

  schedule.forEach((event) => {
    const endDate = event.endDate ?? event.date;
    const icsEnd = toIcsDate(
      addIsoDaysForIcs(endDate, 1)
    );
    lines.push(
      "BEGIN:VEVENT",
      `UID:${event.id}@devflow.local`,
      `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z")}`,
      `DTSTART;VALUE=DATE:${toIcsDate(event.date)}`
    );
    if (event.endDate && event.endDate !== event.date) {
      lines.push(`DTEND;VALUE=DATE:${icsEnd}`);
    }
    lines.push(`SUMMARY:${escapeIcsText(event.title)}`);
    if (event.notes) {
      lines.push(`DESCRIPTION:${escapeIcsText(event.notes)}`);
    }
    if (event.recurrence && event.recurrence !== "none") {
      const frequency =
        event.recurrence === "monthly"
          ? "MONTHLY"
          : event.recurrence === "weekly"
            ? "WEEKLY"
            : "DAILY";
      const until = event.recurrenceUntil
        ? `;UNTIL=${toIcsDate(event.recurrenceUntil)}`
        : "";
      lines.push(`RRULE:FREQ=${frequency}${until}`);
    }
    lines.push("END:VEVENT");
  });

  lines.push("END:VCALENDAR");
  return lines.join("\r\n") + "\r\n";
}

function addIsoDaysForIcs(iso: string, days: number): string {
  const [year, month, day] = iso.split("-").map(Number);
  const date = new Date(year, month - 1, day + days);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function scriptToText(script: Script, projectMap: Map<string, string>): string {
  const lines: string[] = [];
  lines.push(`SCRIPT: ${script.title.toUpperCase()}`);
  lines.push(`Format: ${script.format}`);
  if (script.linkedProjectId && projectMap.has(script.linkedProjectId)) {
    lines.push(`Project: ${projectMap.get(script.linkedProjectId)}`);
  }
  if (script.characters.length > 0) {
    lines.push(`Characters: ${script.characters.join(", ")}`);
  }
  if (script.summary.trim()) {
    lines.push("", "SUMMARY", script.summary.trim());
  }
  lines.push("", "=".repeat(60));

  script.scenes.forEach((scene, index) => {
    lines.push("");
    lines.push(
      `SCENE ${index + 1}: ${scene.title || "Untitled Scene"}${
        scene.location ? ` [${scene.location}]` : ""
      }`
    );
    if (scene.scenario.trim()) {
      lines.push(`Scenario: ${scene.scenario.trim()}`);
    }
    lines.push("");
    scene.dialogues.forEach((dlg) => {
      const speaker = (dlg.speaker || "SPEAKER").toUpperCase();
      lines.push(`  ${speaker}${dlg.direction ? ` (${dlg.direction})` : ""}`);
      lines.push(`    ${dlg.line}`);
      lines.push("");
    });
    lines.push("-".repeat(48));
  });

  return lines.join("\n");
}

function ideasToText(ideas: Idea[], projectMap: Map<string, string>): string {
  const lines: string[] = ["ENGINEERING IDEAS", "=".repeat(60)];
  if (ideas.length === 0) {
    lines.push("No ideas recorded.");
    return lines.join("\n");
  }
  ideas.forEach((idea, idx) => {
    lines.push("");
    const category =
      IDEA_CATEGORIES.find((option) => option.value === idea.category)?.label ??
      idea.category;
    const status =
      IDEA_STATUSES.find((option) => option.value === idea.status)?.label ??
      idea.status;
    lines.push(`${idx + 1}. ${idea.title} [${category} | ${status}]`);
    if (idea.linkedProjectId && projectMap.has(idea.linkedProjectId)) {
      lines.push(`   Project: ${projectMap.get(idea.linkedProjectId)}`);
    }
    if (idea.tags.length > 0) {
      lines.push(`   Tags: ${idea.tags.join(", ")}`);
    }
    if (idea.hook) {
      lines.push(`   Problem / opportunity: ${idea.hook}`);
    }
    if (idea.notes) {
      lines.push(`   Technical approach: ${idea.notes}`);
    }
  });
  return lines.join("\n");
}

function scheduleToText(
  schedule: ScheduleEvent[],
  projectMap: Map<string, string>
): string {
  const lines: string[] = ["SCHEDULE & REMINDERS", "=".repeat(60)];
  if (schedule.length === 0) {
    lines.push("No scheduled events.");
    return lines.join("\n");
  }
  schedule.forEach((ev) => {
    const timeStr = ev.time ? ` at ${formatIsoTime(ev.time)}` : "";
    const status = ev.completed ? "Done" : "Upcoming";
    const reminder = ev.reminderEnabled
      ? `Reminder: ${ev.reminderMinutesBefore}m before`
      : "No reminder";
    lines.push("");
    lines.push(`- [${status}] ${formatScheduleEventDate(ev)}${timeStr} — ${ev.title} (${ev.type})`);
    lines.push(`  ${reminder}`);
    if (ev.linkedProjectId && projectMap.has(ev.linkedProjectId)) {
      lines.push(`  Project: ${projectMap.get(ev.linkedProjectId)}`);
    }
    if (ev.notes) {
      lines.push(`  Notes: ${ev.notes}`);
    }
  });
  return lines.join("\n");
}

function projectsToText(projects: Project[]): string {
  const lines: string[] = ["PROJECTS", "=".repeat(60)];
  if (projects.length === 0) {
    lines.push("No projects planned.");
    return lines.join("\n");
  }
  projects.forEach((proj, idx) => {
    lines.push("");
    lines.push(
      `${idx + 1}. ${proj.name} [${proj.status.toUpperCase()}] — Owner: ${
        proj.assignee || "Unassigned"
      }`
    );
    if (proj.targetDate) {
      lines.push(`   Target Date: ${proj.targetDate}`);
    }
    if (proj.deliverables) {
      lines.push(`   Technical scope: ${proj.deliverables}`);
    }
    if (proj.description) {
      lines.push(`   Description: ${proj.description}`);
    }
  });
  return lines.join("\n");
}

function tasksToText(todos: Todo[]): string {
  const lines: string[] = ["TASKS", "=".repeat(60)];
  if (todos.length === 0) {
    lines.push("No tasks recorded.");
    return lines.join("\n");
  }
  todos.forEach((todo) => {
    const status = todo.done ? "Done" : "Active";
    const dueDate = todo.dueDate ? ` — Due: ${todo.dueDate}` : "";
    lines.push(`- [${status}] ${todo.text} (${todo.priority})${dueDate}`);
    if (todo.description) lines.push(`  ${todo.description}`);
    todo.subtasks.forEach((subtask) => {
      lines.push(`  - [${subtask.done ? "Done" : "Active"}] ${subtask.text}`);
    });
  });
  return lines.join("\n");
}

function notesToText(notes: CreatorNote[]): string {
  const lines = ["NOTES", "=".repeat(60)];
  if (notes.length === 0) lines.push("No notes recorded.");
  notes.forEach((note) => {
    lines.push("", note.title);
    if (note.linkedEntity) lines.push(`Linked to: ${note.linkedEntity.label}`);
    if (note.tags.length > 0) lines.push(`Tags: ${note.tags.join(", ")}`);
    if (note.content) lines.push(note.content);
  });
  return lines.join("\n");
}

function referencesToText(references: CreatorReference[]): string {
  const lines = ["REFERENCE LIBRARY", "=".repeat(60)];
  if (references.length === 0) lines.push("No references saved.");
  references.forEach((reference) => {
    lines.push("", `${reference.title} (${reference.kind})`, reference.url);
    if (reference.linkedEntity) {
      lines.push(`Linked to: ${reference.linkedEntity.label}`);
    }
    if (reference.notes) lines.push(`Notes: ${reference.notes}`);
  });
  return lines.join("\n");
}

function publicationsToText(publications: PublicationRecord[]): string {
  const lines = ["POST-PUBLISH PERFORMANCE", "=".repeat(60)];
  if (publications.length === 0) lines.push("No publication metrics recorded.");
  publications.forEach((item) => {
    lines.push(
      "",
      `${item.title} | ${item.platform} | ${item.publishedAt}`,
      `Views: ${item.views} | Likes: ${item.likes} | Comments: ${item.comments} | Shares: ${item.shares}`
    );
    if (item.linkedEntity) lines.push(`Linked to: ${item.linkedEntity.label}`);
    if (item.notes) lines.push(`Notes: ${item.notes}`);
  });
  return lines.join("\n");
}

function wrapWordDoc(title: string, bodyHtml: string): string {
  return `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:w="urn:schemas-microsoft-com:office:word"
      xmlns="http://www.w3.org/TR/REC-html40">
<head>
<meta charset="UTF-8" />
<title>${escapeHtml(title)}</title>
<style>
  body { font-family: Calibri, Arial, sans-serif; color: #1f2328; line-height: 1.5; margin: 36px; }
  h1 { color: #0f4c5c; border-bottom: 2px solid #0f4c5c; padding-bottom: 6px; }
  h2 { color: #1b6b7a; margin-top: 22px; }
  h3 { color: #333; margin-top: 16px; }
  .meta { color: #555; font-size: 10.5pt; margin-bottom: 12px; }
  .scene { background: #f6f8fa; border-left: 4px solid #0f4c5c; padding: 10px 14px; margin: 14px 0; }
  .dialogue { margin: 8px 0 8px 24px; }
  .speaker { font-weight: bold; text-transform: uppercase; color: #0f4c5c; }
  .direction { font-style: italic; color: #666; }
  table { border-collapse: collapse; width: 100%; margin: 12px 0; }
  th, td { border: 1px solid #d0d7de; padding: 6px 10px; text-align: left; font-size: 10pt; }
  th { background: #eef3f5; }
</style>
</head>
<body>
${bodyHtml}
</body>
</html>`;
}

function scriptToHtml(script: Script, projectMap: Map<string, string>): string {
  const projectLabel =
    script.linkedProjectId && projectMap.has(script.linkedProjectId)
      ? ` | Project: ${escapeHtml(projectMap.get(script.linkedProjectId) ?? "")}`
      : "";
  const charactersHtml =
    script.characters.length > 0
      ? `<p class="meta"><strong>Characters:</strong> ${escapeHtml(
          script.characters.join(", ")
        )}</p>`
      : "";
  const summaryHtml = script.summary.trim()
    ? `<p>${escapeHtml(script.summary.trim())}</p>`
    : "";

  const scenesHtml = script.scenes
    .map((scene, idx) => {
      const dialoguesHtml = scene.dialogues
        .map(
          (d) => `<div class="dialogue">
  <div><span class="speaker">${escapeHtml(d.speaker || "Speaker")}</span>${
            d.direction
              ? ` <span class="direction">(${escapeHtml(d.direction)})</span>`
              : ""
          }</div>
  <div>${escapeHtml(d.line).replace(/\n/g, "<br/>")}</div>
</div>`
        )
        .join("");

      return `<div class="scene">
  <h3>Scene ${idx + 1}: ${escapeHtml(scene.title || "Untitled Scene")}${
        scene.location ? ` — ${escapeHtml(scene.location)}` : ""
      }</h3>
  ${
    scene.scenario.trim()
      ? `<p><em>${escapeHtml(scene.scenario.trim())}</em></p>`
      : ""
  }
  ${dialoguesHtml}
</div>`;
    })
    .join("");

  return `<h1>${escapeHtml(script.title)}</h1>
<p class="meta"><strong>Format:</strong> ${escapeHtml(
    script.format
  )}${projectLabel}</p>
${charactersHtml}
${summaryHtml}
${scenesHtml}`;
}

export function buildExportOutput(
  scope: ExportScope,
  format: ExportFormat,
  data: StudioExportPayload
): { filename: string; content: string; mimeType: string; previewText: string } {
  const projectMap = new Map(data.projects.map((p) => [p.id, p.name]));

  let title = "DevFlow Workspace Export";
  let textContent = "";
  let htmlBody = "";

  if (scope.kind === "script") {
    const script = data.scripts.find((s) => s.id === scope.scriptId);
    if (script) {
      title = script.title;
      textContent = scriptToText(script, projectMap);
      htmlBody = scriptToHtml(script, projectMap);
    }
  } else if (scope.kind === "idea") {
    const idea = data.ideas.find((i) => i.id === scope.ideaId);
    if (idea) {
      title = idea.title;
      textContent = ideasToText([idea], projectMap);
      const category =
        IDEA_CATEGORIES.find((option) => option.value === idea.category)
          ?.label ?? idea.category;
      const status =
        IDEA_STATUSES.find((option) => option.value === idea.status)?.label ??
        idea.status;
      htmlBody = `<h1>${escapeHtml(idea.title)}</h1>
<p class="meta"><strong>Type:</strong> ${escapeHtml(
        category
      )} | <strong>Status:</strong> ${escapeHtml(status)}</p>
${idea.hook ? `<p><strong>Problem / opportunity:</strong> ${escapeHtml(idea.hook)}</p>` : ""}
${idea.notes ? `<p><strong>Technical approach:</strong> ${escapeHtml(idea.notes)}</p>` : ""}`;
    }
  } else if (scope.kind === "project") {
    const project = data.projects.find((p) => p.id === scope.projectId);
    if (project) {
      title = project.name;
      const projSched = data.schedule.filter(
        (e) => e.linkedProjectId === project.id
      );
      const projIdeas = data.ideas.filter(
        (idea) => idea.linkedProjectId === project.id
      );
      textContent = [
        projectsToText([project]),
        projIdeas.length ? ideasToText(projIdeas, projectMap) : "",
        projSched.length ? scheduleToText(projSched, projectMap) : ""
      ]
        .filter(Boolean)
        .join("\n\n");
      htmlBody = `<h1>${escapeHtml(project.name)}</h1>
<p class="meta"><strong>Status:</strong> ${escapeHtml(
        project.status
      )} | <strong>Owner:</strong> ${escapeHtml(
        project.assignee || "Unassigned"
      )}${
        project.targetDate
          ? ` | <strong>Target:</strong> ${escapeHtml(project.targetDate)}`
          : ""
      }</p>
${
  project.deliverables
    ? `<p><strong>Technical scope:</strong> ${escapeHtml(project.deliverables)}</p>`
    : ""
}
${
  project.description
    ? `<p>${escapeHtml(project.description)}</p>`
    : ""
}`;
      if (projIdeas.length > 0) {
        htmlBody += `<h2>Linked Ideas</h2>${projIdeas
          .map((idea) => {
            const category =
              IDEA_CATEGORIES.find(
                (option) => option.value === idea.category
              )?.label ?? idea.category;
            const status =
              IDEA_STATUSES.find((option) => option.value === idea.status)
                ?.label ?? idea.status;
            return `<section><h3>${escapeHtml(idea.title)}</h3><p class="meta">${escapeHtml(
              category
            )} | ${escapeHtml(status)}</p>${
              idea.hook
                ? `<p><strong>Problem / opportunity:</strong> ${escapeHtml(
                    idea.hook
                  )}</p>`
                : ""
            }${
              idea.notes
                ? `<p><strong>Technical approach:</strong> ${escapeHtml(
                    idea.notes
                  )}</p>`
                : ""
            }</section>`;
          })
          .join("")}`;
      }
      if (projSched.length > 0) {
        htmlBody += `<h2>Linked Schedule</h2><table><tr><th>Date</th><th>Time</th><th>Event</th><th>Type</th><th>Reminder</th></tr>${projSched
          .map(
            (event) =>
              `<tr><td>${escapeHtml(formatScheduleEventDate(event))}</td><td>${escapeHtml(
                formatIsoTime(event.time)
              )}</td><td>${escapeHtml(event.title)}</td><td>${escapeHtml(
                event.type
              )}</td><td>${
                event.reminderEnabled
                  ? `${event.reminderMinutesBefore}m before`
                  : "Off"
              }</td></tr>`
          )
          .join("")}</table>`;
      }
    }
  } else if (scope.kind === "ideas") {
    title = "DevFlow Ideas";
    textContent = ideasToText(data.ideas, projectMap);
    htmlBody = `<h1>Engineering Ideas</h1><table><tr><th>Title</th><th>Type</th><th>Status</th><th>Problem / Opportunity</th></tr>${data.ideas
      .map(
        (idea) => {
          const category =
            IDEA_CATEGORIES.find(
              (option) => option.value === idea.category
            )?.label ?? idea.category;
          const status =
            IDEA_STATUSES.find((option) => option.value === idea.status)
              ?.label ?? idea.status;
          return `<tr><td>${escapeHtml(idea.title)}</td><td>${escapeHtml(
            category
          )}</td><td>${escapeHtml(status)}</td><td>${escapeHtml(
            idea.hook
          )}</td></tr>`;
        }
      )
      .join("")}</table>`;
  } else if (scope.kind === "schedule" || scope.kind === "holidays") {
    const exportSchedule =
      scope.kind === "holidays"
        ? data.schedule.filter((event) => event.type === "Holiday")
        : data.schedule;
    title = scope.kind === "holidays" ? "DevFlow Holidays" : "DevFlow Schedule";
    textContent = scheduleToText(exportSchedule, projectMap);
    htmlBody = `<h1>${scope.kind === "holidays" ? "Holidays" : "Schedule & Reminders"}</h1><table><tr><th>Date</th><th>Time</th><th>Event</th><th>Type</th><th>Reminder</th></tr>${exportSchedule
      .map(
        (e) =>
          `<tr><td>${escapeHtml(formatScheduleEventDate(e))}</td><td>${escapeHtml(
            formatIsoTime(e.time)
          )}</td><td>${escapeHtml(e.title)}</td><td>${escapeHtml(
            e.type
          )}</td><td>${
            e.reminderEnabled ? `${e.reminderMinutesBefore}m before` : "Off"
          }</td></tr>`
      )
      .join("")}</table>`;
  } else if (scope.kind === "projects") {
    title = "DevFlow Projects";
    textContent = projectsToText(data.projects);
    htmlBody = `<h1>Projects</h1><table><tr><th>Project</th><th>Status</th><th>Owner</th><th>Target Date</th><th>Technical Scope</th></tr>${data.projects
      .map(
        (p) =>
          `<tr><td>${escapeHtml(p.name)}</td><td>${escapeHtml(
            p.status
          )}</td><td>${escapeHtml(
            p.assignee || "Unassigned"
          )}</td><td>${escapeHtml(p.targetDate ?? "-")}</td><td>${escapeHtml(
            p.deliverables
          )}</td></tr>`
      )
      .join("")}</table>`;
  } else if (scope.kind === "notes") {
    title = "DevFlow Notes";
    textContent = notesToText(data.notes);
    htmlBody = `<h1>Notes</h1>${data.notes
      .map(
        (note) => `<section><h2>${escapeHtml(note.title)}</h2>${
          note.linkedEntity
            ? `<p class="meta">Linked to: ${escapeHtml(note.linkedEntity.label)}</p>`
            : ""
        }${
          note.tags.length > 0
            ? `<p><strong>Tags:</strong> ${escapeHtml(note.tags.join(", "))}</p>`
            : ""
        }<p>${escapeHtml(note.content).replace(/\n/g, "<br/>")}</p></section>`
      )
      .join("")}`;
  } else if (scope.kind === "references") {
    title = "DevFlow References";
    textContent = referencesToText(data.references);
    htmlBody = `<h1>Reference Library</h1><table><tr><th>Title</th><th>Type</th><th>URL</th><th>Linked item</th><th>Notes</th></tr>${data.references
      .map(
        (item) =>
          `<tr><td>${escapeHtml(item.title)}</td><td>${escapeHtml(
            item.kind
          )}</td><td>${escapeHtml(item.url)}</td><td>${escapeHtml(
            item.linkedEntity?.label ?? "-"
          )}</td><td>${escapeHtml(item.notes)}</td></tr>`
      )
      .join("")}</table>`;
  } else if (scope.kind === "performance") {
    title = "DevFlow Performance";
    textContent = publicationsToText(data.publications);
    htmlBody = `<h1>Post-publish Performance</h1><table><tr><th>Content</th><th>Platform</th><th>Published</th><th>Views</th><th>Likes</th><th>Comments</th><th>Shares</th><th>Linked item</th></tr>${data.publications
      .map(
        (item) =>
          `<tr><td>${escapeHtml(item.title)}</td><td>${escapeHtml(
            item.platform
          )}</td><td>${escapeHtml(item.publishedAt)}</td><td>${item.views}</td><td>${item.likes}</td><td>${item.comments}</td><td>${item.shares}</td><td>${escapeHtml(
            item.linkedEntity?.label ?? "-"
          )}</td></tr>`
      )
      .join("")}</table>`;
  } else {
    title = "DevFlow Workspace Export";
    textContent = [
      "DEVFLOW WORKSPACE EXPORT",
      `Generated: ${new Date().toLocaleString()}`,
      "",
      projectsToText(data.projects),
      "",
      ideasToText(data.ideas, projectMap),
      "",
      scheduleToText(data.schedule, projectMap),
      "",
      tasksToText(data.todos),
      "",
      notesToText(data.notes)
    ].join("\n");

    htmlBody = `<h1>DevFlow Workspace Export</h1>
<p class="meta">Generated on ${escapeHtml(new Date().toLocaleString())}</p>
<h2>Projects (${data.projects.length})</h2>
<table><tr><th>Project</th><th>Status</th><th>Owner</th><th>Target</th></tr>${data.projects
      .map(
        (p) =>
          `<tr><td>${escapeHtml(p.name)}</td><td>${escapeHtml(
            p.status
          )}</td><td>${escapeHtml(p.assignee || "Unassigned")}</td><td>${escapeHtml(
            p.targetDate ?? "-"
          )}</td></tr>`
      )
      .join("")}</table>
<h2>Ideas (${data.ideas.length})</h2>
<table><tr><th>Title</th><th>Type</th><th>Status</th><th>Problem / Opportunity</th></tr>${data.ideas
      .map((idea) => {
        const category =
          IDEA_CATEGORIES.find(
            (option) => option.value === idea.category
          )?.label ?? idea.category;
        const status =
          IDEA_STATUSES.find((option) => option.value === idea.status)?.label ??
          idea.status;
        return `<tr><td>${escapeHtml(idea.title)}</td><td>${escapeHtml(
          category
        )}</td><td>${escapeHtml(status)}</td><td>${escapeHtml(
          idea.hook
        )}</td></tr>`;
      })
      .join("")}</table>
<h2>Schedule (${data.schedule.length})</h2>
<table><tr><th>Date</th><th>Time</th><th>Event</th><th>Type</th></tr>${data.schedule
      .map(
        (e) =>
          `<tr><td>${escapeHtml(formatScheduleEventDate(e))}</td><td>${escapeHtml(
            formatIsoTime(e.time)
          )}</td><td>${escapeHtml(e.title)}</td><td>${escapeHtml(
            e.type
          )}</td></tr>`
      )
      .join("")}</table>
<h2>Tasks (${data.todos.length})</h2>
<table><tr><th>Task</th><th>Description</th><th>Subtasks</th><th>Status</th><th>Priority</th><th>Due Date</th></tr>${data.todos
      .map(
        (todo) => {
          const subtasks = todo.subtasks
            .map(
              (subtask) =>
                `<li>[${subtask.done ? "Done" : "Active"}] ${escapeHtml(
                  subtask.text
                )}</li>`
            )
            .join("");
          return `<tr><td>${escapeHtml(todo.text)}</td><td>${escapeHtml(
            todo.description
          )}</td><td><ul>${subtasks}</ul></td><td>${todo.done ? "Done" : "Active"}</td><td>${escapeHtml(
            todo.priority
          )}</td><td>${escapeHtml(todo.dueDate ?? "-")}</td></tr>`;
        }
      )
      .join("")}</table>
<h2>Notes (${data.notes.length})</h2>
${data.notes
      .map(
        (note) =>
          `<section><h3>${escapeHtml(note.title)}</h3><p>${escapeHtml(
            note.content
          ).replace(/\n/g, "<br/>")}</p></section>`
      )
      .join("")}`;
  }
  const baseName = slugify(title);
  if (format === "ics") {
    const scheduleForIcs =
      scope.kind === "holidays"
        ? data.schedule.filter((event) => event.type === "Holiday")
        : scope.kind === "schedule" || scope.kind === "all"
          ? data.schedule
          : [];
    const content = buildScheduleIcs(scheduleForIcs);
    return {
      filename: `${baseName}.ics`,
      content,
      mimeType: "text/calendar;charset=utf-8",
      previewText: content
    };
  }
  if (format === "doc") {
    return {
      filename: `${baseName}.doc`,
      content: wrapWordDoc(title, htmlBody),
      mimeType: "application/msword;charset=utf-8",
      previewText: textContent
    };
  }
  return {
    filename: `${baseName}.txt`,
    content: textContent,
    mimeType: "text/plain;charset=utf-8",
    previewText: textContent
  };
}

export function triggerFileDownload(
  filename: string,
  content: string,
  mimeType: string
): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
