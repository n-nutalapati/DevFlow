/**
 * @license
 * Copyright (c) 2014, 2026, Oracle and/or its affiliates.
 * Licensed under The Universal Permissive License (UPL), Version 1.0
 * as shown at https://oss.oracle.com/licenses/upl/
 * @ignore
 */
import { h } from "preact";
import { useMemo, useState } from "preact/hooks";
import "oj-c/input-search";
import type { Todo } from "../content/types";
import type {
  BookmarkGroup,
  CreatorNote,
  Idea,
  Project,
  StudioTab
} from "./types";

type Props = Readonly<{
  projects: Project[];
  tasks: Todo[];
  ideas: Idea[];
  notes: CreatorNote[];
  bookmarkGroups: BookmarkGroup[];
  onNavigate: (tab: StudioTab) => void;
}>;

type SearchResult = {
  id: string;
  kind: string;
  title: string;
  detail: string;
  tab: StudioTab;
};

export function GlobalSearch({
  projects,
  tasks,
  ideas,
  notes,
  bookmarkGroups,
  onNavigate
}: Props) {
  const [query, setQuery] = useState("");

  const results = useMemo(() => {
    const search = query.trim().toLowerCase();
    if (!search) return [];

    const matches = (...values: string[]) =>
      values.join(" ").toLowerCase().includes(search);
    const found: SearchResult[] = [];

    projects.forEach((project) => {
      if (
        matches(
          project.name,
          project.description,
          project.deliverables,
          project.assignee
        )
      ) {
        found.push({
          id: `project:${project.id}`,
          kind: "Project",
          title: project.name,
          detail: project.description || project.deliverables || "Engineering project",
          tab: "projects"
        });
      }
    });

    tasks.forEach((task) => {
      if (matches(task.text, task.description)) {
        found.push({
          id: `task:${task.id}`,
          kind: "Task",
          title: task.text,
          detail: task.description || "Task",
          tab: "tasks"
        });
      }
    });

    ideas.forEach((idea) => {
      if (matches(idea.title, idea.hook, idea.notes, ...idea.tags)) {
        found.push({
          id: `idea:${idea.id}`,
          kind: "Idea",
          title: idea.title,
          detail: idea.hook || idea.notes || idea.tags.join(", ") || "Engineering idea",
          tab: "ideas"
        });
      }
    });

    notes.forEach((note) => {
      if (matches(note.title, note.content, ...note.tags)) {
        found.push({
          id: `note:${note.id}`,
          kind: "Note",
          title: note.title,
          detail: note.content || note.tags.join(", ") || "Note",
          tab: "notes"
        });
      }
    });

    bookmarkGroups.forEach((group) => {
      if (matches(group.name)) {
        found.push({
          id: `bookmark-group:${group.id}`,
          kind: "Bookmark Group",
          title: group.name,
          detail: `${group.links.length} ${
            group.links.length === 1 ? "bookmark" : "bookmarks"
          }`,
          tab: "bookmarks"
        });
      }
      group.links.forEach((bookmark) => {
        if (matches(bookmark.title, bookmark.url)) {
          found.push({
            id: `bookmark:${group.id}:${bookmark.id}`,
            kind: `Bookmark · ${group.name}`,
            title: bookmark.title,
            detail: bookmark.url,
            tab: "bookmarks"
          });
        }
      });
    });

    return found;
  }, [query, projects, tasks, ideas, notes, bookmarkGroups]);

  const openResult = (tab: StudioTab) => {
    setQuery("");
    onNavigate(tab);
  };

  return (
    <section class="devflow-global-search" aria-label="Search workspace">
      <oj-c-input-search
        aria-label="Search projects, tasks, ideas, notes, and bookmarks"
        placeholder="Search projects, tasks, ideas, notes, and bookmarks..."
        value={query}
        onrawValueChanged={(event) => setQuery(event.detail.value ?? "")}
        onvalueChanged={(event) => setQuery(event.detail.value ?? "")}
      />
      {query.trim() && (
        <div
          class="oj-panel devflow-search-results"
          role="region"
          aria-label="Search results"
          aria-live="polite"
        >
          <p class="oj-typography-body-xs oj-text-color-secondary">
            {results.length === 0
              ? "No matching items."
              : `${results.length} ${results.length === 1 ? "result" : "results"}`}
          </p>
          {results.map((result) => (
            <button
              key={result.id}
              type="button"
              class="devflow-search-result"
              aria-label={`Open ${result.kind}: ${result.title}`}
              onClick={() => openResult(result.tab)}
            >
              <span class="devflow-search-result-title">
                <span class="oj-typography-body-xs oj-text-color-secondary">
                  {result.kind}
                </span>
                <strong class="oj-typography-body-md">{result.title}</strong>
              </span>
              <span class="oj-typography-body-xs oj-text-color-secondary devflow-search-result-detail">
                {result.detail}
              </span>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
