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
import "oj-c/badge";
import "oj-c/button";
import "oj-c/buttonset-single";
import "oj-c/dialog";
import "oj-c/form-layout";
import "oj-c/input-search";
import "oj-c/input-text";
import "oj-c/list-item-layout";
import "oj-c/list-view";
import "oj-c/select-single";
import "oj-c/text-area";
import type { CListViewElement } from "oj-c/list-view";
import {
  IDEA_CATEGORIES,
  IDEA_CATEGORY_DP,
  IDEA_STATUSES,
  IDEA_STATUS_DP,
  NO_PROJECT_KEY,
  createProjectSelectDP,
  type StudioOption
} from "./studioOptions";
import type {
  ExportScope,
  Idea,
  IdeaCategory,
  IdeaStatus,
  Project
} from "./types";

type Props = Readonly<{
  ideas: Idea[];
  projects: Project[];
  onAdd: (payload: Omit<Idea, "id" | "createdAt" | "updatedAt">) => void;
  onUpdate: (
    id: string,
    patch: Partial<Omit<Idea, "id" | "createdAt">>
  ) => void;
  onRemove: (id: string) => void;
  linkedTaskIdeaIds: Set<string>;
  onCreateTask: (idea: Idea) => void;
  onCreateProject: (idea: Idea) => void;
  onExport: (scope: ExportScope) => void;
}>;

const STATUS_BADGE_VARIANT: Record<
  IdeaStatus,
  "neutralSubtle" | "infoSubtle" | "successSubtle" | "warningSubtle"
> = {
  spark: "warningSubtle",
  researching: "infoSubtle",
  ready: "successSubtle",
  scripted: "infoSubtle",
  production: "infoSubtle",
  review: "warningSubtle",
  scheduled: "warningSubtle",
  published: "successSubtle",
  archived: "neutralSubtle"
};

export function IdeasView({
  ideas,
  projects,
  onAdd,
  onUpdate,
  onRemove,
  linkedTaskIdeaIds,
  onCreateTask,
  onCreateProject,
  onExport
}: Props) {
  const [newDialogOpen, setNewDialogOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<IdeaCategory>("Video");
  const [status, setStatus] = useState<IdeaStatus>("spark");
  const [tagsRaw, setTagsRaw] = useState("");
  const [hook, setHook] = useState("");
  const [notes, setNotes] = useState("");
  const [linkedProjectKey, setLinkedProjectKey] = useState(NO_PROJECT_KEY);

  const [statusFilter, setStatusFilter] = useState<"all" | IdeaStatus>("all");
  const [searchQuery, setSearchQuery] = useState("");

  const [editingIdea, setEditingIdea] = useState<Idea | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editCategory, setEditCategory] = useState<IdeaCategory>("Video");
  const [editStatus, setEditStatus] = useState<IdeaStatus>("spark");
  const [editTagsRaw, setEditTagsRaw] = useState("");
  const [editHook, setEditHook] = useState("");
  const [editNotes, setEditNotes] = useState("");
  const [editProjectKey, setEditProjectKey] = useState(NO_PROJECT_KEY);

  const projectSelectDP = useMemo(
    () => createProjectSelectDP(projects),
    [projects]
  );

  const projectMap = useMemo(
    () => new Map(projects.map((p) => [p.id, p.name])),
    [projects]
  );

  const parseTags = (raw: string) =>
    raw
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

  const handleAdd = () => {
    if (!title.trim()) return;
    onAdd({
      title: title.trim(),
      category,
      status,
      tags: parseTags(tagsRaw),
      hook: hook.trim(),
      notes: notes.trim(),
      linkedProjectId:
        linkedProjectKey === NO_PROJECT_KEY ? null : linkedProjectKey
    });
    setTitle("");
    setCategory("Video");
    setTagsRaw("");
    setHook("");
    setNotes("");
    setStatus("spark");
    setLinkedProjectKey(NO_PROJECT_KEY);
    setNewDialogOpen(false);
  };

  const openNewIdea = () => {
    setTitle("");
    setCategory("Video");
    setStatus("spark");
    setTagsRaw("");
    setHook("");
    setNotes("");
    setLinkedProjectKey(NO_PROJECT_KEY);
    setNewDialogOpen(true);
  };

  const closeNewIdea = () => {
    setNewDialogOpen(false);
    setTitle("");
    setCategory("Video");
    setStatus("spark");
    setTagsRaw("");
    setHook("");
    setNotes("");
    setLinkedProjectKey(NO_PROJECT_KEY);
  };

  const openEdit = (idea: Idea) => {
    setEditingIdea(idea);
    setEditTitle(idea.title);
    setEditCategory(idea.category);
    setEditStatus(idea.status);
    setEditTagsRaw(idea.tags.join(", "));
    setEditHook(idea.hook);
    setEditNotes(idea.notes);
    setEditProjectKey(idea.linkedProjectId ?? NO_PROJECT_KEY);
  };

  const handleSaveEdit = () => {
    if (!editingIdea || !editTitle.trim()) return;
    onUpdate(editingIdea.id, {
      title: editTitle.trim(),
      category: editCategory,
      status: editStatus,
      tags: parseTags(editTagsRaw),
      hook: editHook.trim(),
      notes: editNotes.trim(),
      linkedProjectId:
        editProjectKey === NO_PROJECT_KEY ? null : editProjectKey
    });
    setEditingIdea(null);
  };

  const filteredIdeas = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ideas.filter((idea) => {
      if (statusFilter !== "all" && idea.status !== statusFilter) return false;
      if (!q) return true;
      return (
        idea.title.toLowerCase().includes(q) ||
        idea.hook.toLowerCase().includes(q) ||
        idea.notes.toLowerCase().includes(q) ||
        idea.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [ideas, statusFilter, searchQuery]);

  const ideasDP = useMemo(
    () =>
      new ArrayDataProvider<string, Idea>(filteredIdeas, {
        keyAttributes: "id"
      }),
    [filteredIdeas]
  );

  const statusFilterItems = useMemo(
    () => [
      { value: "all", label: `All (${ideas.length})` },
      ...IDEA_STATUSES.map((s) => ({
        value: s.value,
        label: s.label
      }))
    ],
    [ideas.length]
  );

  return (
    <div class="creator-stack">
      <section class="oj-panel taskflow-card" aria-label="Capture engineering idea">
        <div class="oj-flex oj-sm-justify-content-space-between oj-sm-align-items-center creator-section-header">
          <div>
            <h2 class="oj-typography-heading-sm taskflow-section-title">
              Engineering Ideas
            </h2>
            <p class="oj-typography-body-xs oj-text-color-secondary taskflow-summary-subtitle">
              Capture feature ideas, improvements, and technical approaches; link them to projects as they mature.
            </p>
          </div>
          <oj-c-button
            label="Create Idea"
            chroming="callToAction"
            size="sm"
            onojAction={openNewIdea}
          />
          <oj-c-button
            label="Export Ideas"
            chroming="outlined"
            size="sm"
            disabled={ideas.length === 0}
            onojAction={() => onExport({ kind: "ideas" })}
          />
        </div>
      </section>

      <section class="oj-panel taskflow-card creator-toolbar">
        <div class="oj-flex oj-sm-justify-content-space-between oj-sm-align-items-center taskflow-toolbar-row">
          <div class="taskflow-search">
            <oj-c-input-search
              aria-label="Search ideas"
              placeholder="Search ideas by title, summary, or tag..."
              value={searchQuery}
              onrawValueChanged={(e) => setSearchQuery(e.detail.value ?? "")}
              onvalueChanged={(e) => setSearchQuery(e.detail.value ?? "")}
            />
          </div>
          <oj-c-buttonset-single
            aria-label="Filter ideas by status"
            chroming="outlined"
            size="sm"
            items={statusFilterItems}
            value={statusFilter}
            onvalueChanged={(e) => {
              if (e.detail.value) {
                setStatusFilter(e.detail.value as "all" | IdeaStatus);
              }
            }}
          />
        </div>
      </section>

      <section class="oj-panel taskflow-card taskflow-list-panel">
        <oj-c-list-view
          aria-label="Engineering ideas list"
          data={ideasDP}
          selectionMode="none"
          gridlines={{ item: "visible", top: "hidden", bottom: "hidden" }}
        >
          <template
            slot="itemTemplate"
            render={(ctx: CListViewElement.ItemTemplateContext<string, Idea>) => {
              const item = ctx.data;
              const projName = item.linkedProjectId
                ? projectMap.get(item.linkedProjectId)
                : null;
              return (
                <oj-c-list-item-layout>
                  <span class="oj-typography-body-md oj-text-color-primary">
                    {item.title}
                  </span>
                  {(item.hook || item.notes) && (
                    <span
                      slot="secondary"
                      class="oj-typography-body-sm oj-text-color-secondary"
                    >
                      {item.hook || item.notes}
                    </span>
                  )}
                  {(projName || item.tags.length > 0) && (
                    <span
                      slot="tertiary"
                      class="oj-typography-body-xs oj-text-color-secondary"
                    >
                      {[
                        projName ? `Project: ${projName}` : "",
                        item.tags.length > 0
                          ? `Tags: ${item.tags.join(", ")}`
                          : ""
                      ]
                        .filter(Boolean)
                        .join(" • ")}
                    </span>
                  )}
                  <div slot="trailing" class="oj-flex creator-item-badges">
                    <oj-c-badge
                      label={
                        IDEA_CATEGORIES.find(
                          (categoryOption) =>
                            categoryOption.value === item.category
                        )?.label ?? item.category
                      }
                      variant="neutralSubtle"
                      size="sm"
                    />
                    <oj-c-badge
                      label={
                        IDEA_STATUSES.find((s) => s.value === item.status)
                          ?.label ?? item.status
                      }
                      variant={STATUS_BADGE_VARIANT[item.status]}
                      size="sm"
                    />
                  </div>
                  <div slot="action" class="oj-flex creator-item-actions">
                    {item.status === "scripted" && (
                      <>
                        <oj-c-button
                          label={
                            linkedTaskIdeaIds.has(item.id)
                              ? "Task Created"
                              : "Create Task"
                          }
                          chroming="outlined"
                          size="sm"
                          disabled={linkedTaskIdeaIds.has(item.id)}
                          onojAction={() => onCreateTask(item)}
                        />
                        <oj-c-button
                          label={
                            item.linkedProjectId
                              ? "Project Linked"
                              : "Create Project"
                          }
                          chroming="outlined"
                          size="sm"
                          disabled={Boolean(item.linkedProjectId)}
                          onojAction={() => onCreateProject(item)}
                        />
                      </>
                    )}
                    <oj-c-button
                      label="Edit"
                      chroming="borderless"
                      size="sm"
                      onojAction={() => openEdit(item)}
                    />
                    <oj-c-button
                      label="Export"
                      chroming="borderless"
                      size="sm"
                      onojAction={() =>
                        onExport({ kind: "idea", ideaId: item.id })
                      }
                    />
                    <oj-c-button
                      label="Delete"
                      chroming="borderless"
                      size="sm"
                      onojAction={() => onRemove(item.id)}
                    />
                  </div>
                </oj-c-list-item-layout>
              );
            }}
          />
          <template
            slot="noData"
            render={() => (
              <div class="taskflow-empty">
                <p class="oj-typography-body-md oj-text-color-secondary">
                  {ideas.length === 0
                    ? "No ideas yet. Create one to capture a feature, improvement, or technical approach."
                    : "No ideas match the active filter or search."}
                </p>
              </div>
            )}
          />
        </oj-c-list-view>
      </section>

      <oj-c-dialog
        opened={newDialogOpen}
        dialogTitle="Create Engineering Idea"
        cancelBehavior="icon"
        modality="modal"
        width="560px"
        maxWidth="94vw"
        onojClose={closeNewIdea}
      >
        <div slot="body">
          <div class="creator-form-grid">
            <div class="creator-span-2">
              <oj-c-input-text
                labelHint="Idea title"
                labelEdge="top"
                userAssistanceDensity="compact"
                placeholder="e.g. Add offline support to the mobile client"
                clearIcon="conditional"
                value={title}
                onrawValueChanged={(e) => setTitle(e.detail.value ?? "")}
                onvalueChanged={(e) => setTitle(e.detail.value ?? "")}
              />
            </div>
            <oj-c-select-single
              labelHint="Idea type"
              labelEdge="top"
              userAssistanceDensity="compact"
              data={IDEA_CATEGORY_DP}
              itemText={(ctx) =>
                (ctx.data as StudioOption<IdeaCategory>).label
              }
              value={category}
              onvalueChanged={(e) =>
                setCategory((e.detail.value as IdeaCategory) ?? "Video")
              }
            />
            <oj-c-select-single
              labelHint="Status"
              labelEdge="top"
              userAssistanceDensity="compact"
              data={IDEA_STATUS_DP}
              itemText={(ctx) => (ctx.data as StudioOption<IdeaStatus>).label}
              value={status}
              onvalueChanged={(e) =>
                setStatus((e.detail.value as IdeaStatus) ?? "spark")
              }
            />
            <oj-c-select-single
              labelHint="Link to project"
              labelEdge="top"
              userAssistanceDensity="compact"
              data={projectSelectDP}
              itemText={(ctx) => (ctx.data as StudioOption).label}
              value={linkedProjectKey}
              onvalueChanged={(e) =>
                setLinkedProjectKey((e.detail.value as string) ?? NO_PROJECT_KEY)
              }
            />
            <oj-c-input-text
              labelHint="Tags (comma separated)"
              labelEdge="top"
              userAssistanceDensity="compact"
              placeholder="performance, reliability, developer-experience"
              value={tagsRaw}
              onrawValueChanged={(e) => setTagsRaw(e.detail.value ?? "")}
              onvalueChanged={(e) => setTagsRaw(e.detail.value ?? "")}
            />
            <div class="creator-span-full">
              <oj-c-input-text
                labelHint="Problem / opportunity"
                labelEdge="top"
                userAssistanceDensity="compact"
                placeholder="What problem does this solve, or what could be improved?"
                value={hook}
                onrawValueChanged={(e) => setHook(e.detail.value ?? "")}
                onvalueChanged={(e) => setHook(e.detail.value ?? "")}
              />
            </div>
            <div class="creator-span-full">
              <oj-c-text-area
                labelHint="Technical approach / notes"
                labelEdge="top"
                userAssistanceDensity="compact"
                rows={3}
                placeholder="Possible implementation, tradeoffs, dependencies, or references..."
                value={notes}
                onrawValueChanged={(e) => setNotes(e.detail.value ?? "")}
                onvalueChanged={(e) => setNotes(e.detail.value ?? "")}
              />
            </div>
          </div>
        </div>
        <div slot="footer" class="oj-flex oj-sm-justify-content-flex-end creator-dialog-actions">
          <oj-c-button
            label="Cancel"
            chroming="outlined"
            onojAction={closeNewIdea}
          />
          <oj-c-button
            label="Save Idea"
            chroming="callToAction"
            disabled={!title.trim()}
            onojAction={handleAdd}
          />
        </div>
      </oj-c-dialog>

      <oj-c-dialog
        opened={editingIdea !== null}
        dialogTitle="Edit Engineering Idea"
        cancelBehavior="icon"
        modality="modal"
        width="540px"
        maxWidth="94vw"
        onojClose={() => setEditingIdea(null)}
      >
        <div slot="body">
          <oj-c-form-layout maxColumns={1} direction="column">
            <oj-c-input-text
              labelHint="Idea title"
              labelEdge="top"
              required={true}
              value={editTitle}
              onrawValueChanged={(e) => setEditTitle(e.detail.value ?? "")}
              onvalueChanged={(e) => setEditTitle(e.detail.value ?? "")}
            />
            <oj-c-select-single
              labelHint="Idea type"
              labelEdge="top"
              data={IDEA_CATEGORY_DP}
              itemText={(ctx) =>
                (ctx.data as StudioOption<IdeaCategory>).label
              }
              value={editCategory}
              onvalueChanged={(e) =>
                setEditCategory(
                  (e.detail.value as IdeaCategory) ??
                    IDEA_CATEGORIES[0].value
                )
              }
            />
            <oj-c-select-single
              labelHint="Status"
              labelEdge="top"
              data={IDEA_STATUS_DP}
              itemText={(ctx) => (ctx.data as StudioOption<IdeaStatus>).label}
              value={editStatus}
              onvalueChanged={(e) =>
                setEditStatus((e.detail.value as IdeaStatus) ?? "spark")
              }
            />
            <oj-c-select-single
              labelHint="Linked project"
              labelEdge="top"
              data={projectSelectDP}
              itemText={(ctx) => (ctx.data as StudioOption).label}
              value={editProjectKey}
              onvalueChanged={(e) =>
                setEditProjectKey((e.detail.value as string) ?? NO_PROJECT_KEY)
              }
            />
            <oj-c-input-text
              labelHint="Tags"
              labelEdge="top"
              value={editTagsRaw}
              onrawValueChanged={(e) => setEditTagsRaw(e.detail.value ?? "")}
              onvalueChanged={(e) => setEditTagsRaw(e.detail.value ?? "")}
            />
            <oj-c-input-text
              labelHint="Problem / opportunity"
              labelEdge="top"
              value={editHook}
              onrawValueChanged={(e) => setEditHook(e.detail.value ?? "")}
              onvalueChanged={(e) => setEditHook(e.detail.value ?? "")}
            />
            <oj-c-text-area
              labelHint="Notes"
              labelEdge="top"
              rows={4}
              value={editNotes}
              onrawValueChanged={(e) => setEditNotes(e.detail.value ?? "")}
              onvalueChanged={(e) => setEditNotes(e.detail.value ?? "")}
            />
          </oj-c-form-layout>
        </div>
        <div slot="footer" class="oj-flex oj-sm-justify-content-flex-end creator-dialog-actions">
          <oj-c-button
            label="Cancel"
            chroming="outlined"
            onojAction={() => setEditingIdea(null)}
          />
          <oj-c-button
            label="Save Idea"
            chroming="callToAction"
            disabled={!editTitle.trim()}
            onojAction={handleSaveEdit}
          />
        </div>
      </oj-c-dialog>
    </div>
  );
}
