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
import { useTodos } from "./useTodos";
import { TodoSummary } from "./TodoSummary";
import { TodoInput } from "./TodoInput";
import { TodoFilters } from "./TodoFilters";
import { TodoList } from "./TodoList";
import { TodoEditDialog } from "./TodoEditDialog";
import type { ToastItem, Todo, TodoLinkOption } from "./types";
import "oj-c/button";
import { DashboardView } from "../studio/DashboardView";
import { ExportDialog } from "../studio/ExportDialog";
import { IdeasView } from "../studio/IdeasView";
import { CalendarView } from "../studio/CalendarView";
import { NotesView } from "../studio/NotesView";
import { PlanningView } from "../studio/PlanningView";
import { PipelineView } from "../studio/PipelineView";
import { ReferencesView } from "../studio/ReferencesView";
import { ScheduleView } from "../studio/ScheduleView";
import { ScriptsView } from "../studio/ScriptsView";
import { useStudio } from "../studio/useStudio";
import type {
  ExportScope,
  LinkedEntity,
  StudioTab
} from "../studio/types";

const STUDIO_TABS: { value: StudioTab; label: string }[] = [
  { value: "dashboard", label: "Dashboard" },
  { value: "pipeline", label: "Pipeline" },
  { value: "ideas", label: "Ideas" },
  { value: "scripts", label: "Scripts" },
  { value: "schedule", label: "Schedule" },
  { value: "calendar", label: "Calendar" },
  { value: "planning", label: "Planning" },
  { value: "notes", label: "Notes" },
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
    update,
    remove,
    unlinkEntity,
    clearCompleted,
    toggleAll
  } = useTodos();

  const studio = useStudio(notify);
  const todoLinkOptions = useMemo<TodoLinkOption[]>(() => {
    const linkedItems: LinkedEntity[] = [
      ...studio.projects.map((item) => ({
        type: "project" as const,
        id: item.id,
        label: `Project: ${item.name}`
      })),
      ...studio.ideas.map((item) => ({
        type: "idea" as const,
        id: item.id,
        label: `Idea: ${item.title}`
      })),
      ...studio.scripts.map((item) => ({
        type: "script" as const,
        id: item.id,
        label: `Script: ${item.title}`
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
  }, [
    studio.ideas,
    studio.notes,
    studio.projects,
    studio.schedule,
    studio.scripts
  ]);
  const [editingTodo, setEditingTodo] = useState<Todo | null>(null);
  const [activeTab, setActiveTab] = useState<StudioTab>("dashboard");
  const [activeScriptId, setActiveScriptId] = useState<string | null>(null);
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
      <nav class="creator-navigation" aria-label="Creator Studio sections">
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

      {activeTab === "dashboard" && (
        <DashboardView
          ideas={studio.ideas}
          scripts={studio.scripts}
          schedule={studio.schedule}
          projects={studio.projects}
          notes={studio.notes}
          publications={studio.publications}
          references={studio.references}
          taskStats={stats}
          onNavigate={setActiveTab}
          onOpenExport={openExport}
          onLoadSampleData={studio.loadSampleData}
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
          onConvertToScript={studio.convertIdeaToScript}
          onExport={openExport}
        />
      )}
      {activeTab === "pipeline" && (
        <PipelineView
          ideas={studio.ideas}
          onUpdate={studio.updateIdea}
          onNavigateIdeas={() => setActiveTab("ideas")}
          onExport={openExport}
        />
      )}
      {activeTab === "scripts" && (
        <ScriptsView
          scripts={studio.scripts}
          projects={studio.projects}
          activeScriptId={activeScriptId}
          onSelectScript={setActiveScriptId}
          onAddScript={studio.addScript}
          onUpdateScript={studio.updateScript}
          onRemoveScript={(id) => {
            unlinkEntity("script", id);
            studio.removeScript(id);
          }}
          onExport={openExport}
        />
      )}
      {activeTab === "schedule" && (
        <ScheduleView
          schedule={studio.schedule}
          projects={studio.projects}
          onAdd={studio.addScheduleEvent}
          onUpdate={studio.updateScheduleEvent}
          onRemove={(id) => {
            unlinkEntity("schedule", id);
            studio.removeScheduleEvent(id);
          }}
          onExport={openExport}
        />
      )}
      {activeTab === "calendar" && (
        <CalendarView
          schedule={studio.schedule}
          projects={studio.projects}
          publications={studio.publications}
          onNavigateSchedule={() => setActiveTab("schedule")}
          onExport={openExport}
        />
      )}
      {activeTab === "planning" && (
        <PlanningView
          projects={studio.projects}
          ideas={studio.ideas}
          scripts={studio.scripts}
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
        <>
          <NotesView
            notes={studio.notes}
            ideas={studio.ideas}
            scripts={studio.scripts}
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
          <ReferencesView
            references={studio.references}
            ideas={studio.ideas}
            scripts={studio.scripts}
            projects={studio.projects}
            schedule={studio.schedule}
            notes={studio.notes}
            onAdd={studio.addReference}
            onUpdate={studio.updateReference}
            onRemove={studio.removeReference}
            onExport={openExport}
          />
        </>
      )}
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
