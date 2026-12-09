/**
 * @license
 * Copyright (c) 2014, 2026, Oracle and/or its affiliates.
 * Licensed under The Universal Permissive License (UPL), Version 1.0
 * as shown at https://oss.oracle.com/licenses/upl/
 * @ignore
 */
import { h } from "preact";
import { useMemo, useState } from "preact/hooks";
import ArrayDataProvider = require("ojs/ojarraydataprovider");
import "oj-c/message-toast";
import { getLocalTodayIso, useTodos } from "./useTodos";
import { TodoSummary } from "./TodoSummary";
import { TodoInput } from "./TodoInput";
import { TodoFilters } from "./TodoFilters";
import { TodoList } from "./TodoList";
import { TodoEditDialog } from "./TodoEditDialog";
import type { ToastItem, Todo, TodoLinkOption } from "./types";
import "oj-c/button";
import { DashboardView } from "../studio/DashboardView";
import { ExportDialog } from "../studio/ExportDialog";
import { GlobalSearch } from "../studio/GlobalSearch";
import { IdeasView } from "../studio/IdeasView";
import { CalendarView } from "../studio/CalendarView";
import { NotesView } from "../studio/NotesView";
import { PlanningView } from "../studio/PlanningView";
import { ScheduleView } from "../studio/ScheduleView";
import { BookmarksView } from "../studio/BookmarksView";
import { GoalsView } from "../studio/GoalsView";
import { LearningView } from "../studio/LearningView";
import { useBookmarks } from "../studio/useBookmarks";
import { useStudio } from "../studio/useStudio";
import type {
  ExportScope,
  Idea,
  LinkedEntity,
  StudioTab
} from "../studio/types";

const STUDIO_TABS: { value: StudioTab; label: string }[] = [
  { value: "dashboard", label: "Dashboard" },
  { value: "ideas", label: "Ideas" },
  { value: "projects", label: "Projects" },
  { value: "schedule", label: "Schedule" },
  { value: "calendar", label: "Calendar" },
  { value: "notes", label: "Notes" },
  { value: "bookmarks", label: "Bookmarks" },
  { value: "goals", label: "Goals" },
  { value: "learnings", label: "Learnings" },
  { value: "tasks", label: "Tasks" }
];

export function Content() {
  const {
    todos,
    filteredTodos,
    stats,
    filterMode,
    setFilterMode,
    priorityFilter,
    setPriorityFilter,
    sortMode,
    setSortMode,
    searchQuery,
    setSearchQuery,
    toasts,
    dismissToast,
    notify,
    add,
    toggle,
    addSubtask,
    toggleSubtask,
    removeSubtask,
    update,
    remove,
    unlinkEntity,
    clearCompleted,
    toggleAll
  } = useTodos();

  const studio = useStudio(notify);
  const bookmarks = useBookmarks(notify);
  const linkedTaskIdeaIds = useMemo(
    () =>
      new Set(
        todos
          .flatMap((todo) =>
            todo.linkedEntity?.type === "idea" ? [todo.linkedEntity.id] : []
          )
      ),
    [todos]
  );
  const todoLinkOptions = useMemo<TodoLinkOption[]>(() => {
    const linkedItems: LinkedEntity[] = [
      ...studio.ideas.map((item) => ({
        type: "idea" as const,
        id: item.id,
        label: `Idea: ${item.title}`
      })),
      ...studio.projects.map((item) => ({
        type: "project" as const,
        id: item.id,
        label: `Project: ${item.name}`
      })),
      ...studio.schedule.map((item) => ({
        type: "schedule" as const,
        id: item.id,
        label: `Event: ${item.title}`
      })),
      ...studio.notes.map((item) => ({
        type: "note" as const,
        id: item.id,
        label: `Note: ${item.title}`
      }))
    ];
    return [
      { value: "none", label: "No linked item", linkedEntity: null },
      ...linkedItems.map((item) => ({
        value: `${item.type}:${item.id}`,
        label: item.label,
        linkedEntity: item
      }))
    ];
  }, [studio.ideas, studio.notes, studio.projects, studio.schedule]);
  const ideaDetails = (idea: Idea) =>
    [
      idea.hook.trim()
        ? `Problem / opportunity:\n${idea.hook.trim()}`
        : "",
      idea.notes.trim()
        ? `Technical approach:\n${idea.notes.trim()}`
        : "",
      idea.tags.length > 0 ? `Tags: ${idea.tags.join(", ")}` : ""
    ]
      .filter(Boolean)
      .join("\n\n");
  const createTaskFromIdea = (idea: Idea) => {
    add({
      text: idea.title,
      description: ideaDetails(idea),
      priority: "medium",
      dueDate: getLocalTodayIso(),
      linkedEntity: {
        type: "idea",
        id: idea.id,
        label: `Idea: ${idea.title}`
      }
    });
  };
  const createProjectFromIdea = (idea: Idea) => {
    const project = studio.addProject({
      name: idea.title,
      description: ideaDetails(idea),
      status: "future",
      assignee: "Unassigned",
      targetDate: null,
      deliverables: ""
    });
    if (project) {
      studio.updateIdea(idea.id, { linkedProjectId: project.id });
    }
  };
  const [editingTodo, setEditingTodo] = useState<Todo | null>(null);
  const [activeTab, setActiveTab] = useState<StudioTab>("dashboard");
  const [exportScope, setExportScope] = useState<ExportScope>({ kind: "all" });
  const [exportOpened, setExportOpened] = useState(false);

  const openExport = (scope: ExportScope) => {
    setExportScope(scope);
    setExportOpened(true);
  };

  const toastDataProvider = useMemo(
    () =>
      new ArrayDataProvider<string, ToastItem>(toasts, {
        keyAttributes: "id"
      }),
    [toasts]
  );

  return (
    <main
      role="main"
      class="oj-web-applayout-max-width oj-web-applayout-content taskflow-main creator-main"
    >
      <nav class="creator-navigation" aria-label="Developer workspace sections">
        {STUDIO_TABS.map((tab) => (
          <oj-c-button
            key={tab.value}
            label={tab.label}
            chroming={activeTab === tab.value ? "callToAction" : "outlined"}
            size="sm"
            onojAction={() => setActiveTab(tab.value)}
          />
        ))}
      </nav>
      <GlobalSearch
        projects={studio.projects}
        tasks={todos}
        ideas={studio.ideas}
        notes={studio.notes}
        bookmarkGroups={bookmarks.groups}
        onNavigate={setActiveTab}
      />

      {activeTab === "dashboard" && (
        <DashboardView
          schedule={studio.schedule}
          projects={studio.projects}
          notes={studio.notes}
          taskStats={stats}
          onNavigate={setActiveTab}
        />
      )}
      {activeTab === "schedule" && (
        <ScheduleView
          schedule={studio.schedule}
          projects={studio.projects}
          onAdd={studio.addScheduleEvent}
          onAddMany={studio.addScheduleEvents}
          onUpdate={studio.updateScheduleEvent}
          onRemove={(id) => {
            unlinkEntity("schedule", id);
            studio.removeScheduleEvent(id);
          }}
          onExport={openExport}
        />
      )}
      {activeTab === "ideas" && (
        <IdeasView
          ideas={studio.ideas}
          projects={studio.projects}
          onAdd={studio.addIdea}
          onUpdate={studio.updateIdea}
          onRemove={(id) => {
            unlinkEntity("idea", id);
            studio.removeIdea(id);
          }}
          linkedTaskIdeaIds={linkedTaskIdeaIds}
          onCreateTask={createTaskFromIdea}
          onCreateProject={createProjectFromIdea}
          onExport={openExport}
        />
      )}
      {activeTab === "calendar" && (
        <CalendarView
          schedule={studio.schedule}
          projects={studio.projects}
          onNavigateSchedule={() => setActiveTab("schedule")}
          onUpdateSchedule={studio.updateScheduleEvent}
          onExport={openExport}
        />
      )}
      {activeTab === "projects" && (
        <PlanningView
          projects={studio.projects}
          schedule={studio.schedule}
          onAdd={studio.addProject}
          onUpdate={studio.updateProject}
          onRemove={(id) => {
            unlinkEntity("project", id);
            studio.removeProject(id);
          }}
          onExport={openExport}
        />
      )}
      {activeTab === "notes" && (
        <NotesView
          notes={studio.notes}
          ideas={studio.ideas}
          projects={studio.projects}
          schedule={studio.schedule}
          onAdd={studio.addNote}
          onUpdate={studio.updateNote}
          onRemove={(id) => {
            unlinkEntity("note", id);
            studio.removeNote(id);
          }}
          onExport={openExport}
        />
      )}
      {activeTab === "bookmarks" && (
        <BookmarksView
          groups={bookmarks.groups}
          onAddGroup={bookmarks.addGroup}
          onRenameGroup={bookmarks.renameGroup}
          onRemoveGroup={bookmarks.removeGroup}
          onAddLink={bookmarks.addLink}
          onUpdateLink={bookmarks.updateLink}
          onRemoveLink={bookmarks.removeLink}
          onNotify={notify}
        />
      )}
      {activeTab === "learnings" && <LearningView onNotify={notify} />}
      {activeTab === "goals" && <GoalsView onNotify={notify} />}
      {activeTab === "tasks" && (
        <>
          <TodoSummary
            total={stats.total}
            remaining={stats.remaining}
            completed={stats.completed}
            highPriorityRemaining={stats.highPriorityRemaining}
            overdue={stats.overdue}
            completionPercent={stats.completionPercent}
          />
          <TodoInput onAdd={add} linkOptions={todoLinkOptions} />
          <TodoFilters
            total={stats.total}
            remaining={stats.remaining}
            completed={stats.completed}
            filterMode={filterMode}
            onFilterModeChange={setFilterMode}
            priorityFilter={priorityFilter}
            onPriorityFilterChange={setPriorityFilter}
            sortMode={sortMode}
            onSortModeChange={setSortMode}
            searchQuery={searchQuery}
            onSearchQueryChange={setSearchQuery}
            onToggleAll={toggleAll}
            onClearCompleted={clearCompleted}
          />
          <TodoList
            todos={filteredTodos}
            hasAnyTodos={todos.length > 0}
            onToggle={toggle}
            onEdit={setEditingTodo}
            onRemove={remove}
            onAddSubtask={addSubtask}
            onToggleSubtask={toggleSubtask}
            onRemoveSubtask={removeSubtask}
          />
          <TodoEditDialog
            todo={editingTodo}
            linkOptions={todoLinkOptions}
            onSave={update}
            onClose={() => setEditingTodo(null)}
          />
        </>
      )}

      <ExportDialog
        opened={exportOpened}
        initialScope={exportScope}
        data={{
          ideas: studio.ideas,
          scripts: studio.scripts,
          schedule: studio.schedule,
          projects: studio.projects,
          todos,
          notes: studio.notes,
          references: studio.references,
          publications: studio.publications
        }}
        onClose={() => setExportOpened(false)}
        onExported={(filename) => notify("confirmation", "Export downloaded", filename)}
        onExportError={(detail) =>
          notify("error", "Could not download export", detail)
        }
        onCopied={() => notify("confirmation", "Copied to clipboard")}
        onCopyError={(detail) =>
          notify("error", "Could not copy export", detail)
        }
      />

      <oj-c-message-toast
        data={toastDataProvider}
        position="bottom-end"
        onojClose={(event) => dismissToast(String(event.detail.key))}
      />
    </main>
  );
}
