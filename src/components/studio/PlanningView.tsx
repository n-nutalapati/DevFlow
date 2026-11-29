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
import "oj-c/avatar";
import "oj-c/badge";
import "oj-c/button";
import "oj-c/buttonset-single";
import "oj-c/dialog";
import "oj-c/form-layout";
import "oj-c/input-date-picker";
import "oj-c/input-search";
import "oj-c/input-text";
import "oj-c/list-item-layout";
import "oj-c/list-view";
import "oj-c/select-single";
import "oj-c/text-area";
import type { CListViewElement } from "oj-c/list-view";
import { getInitials } from "./storage";
import { PROJECT_TEMPLATE_DP, PROJECT_TEMPLATES } from "./templates";
import { PROJECT_STATUSES, PROJECT_STATUS_DP, type StudioOption } from "./studioOptions";
import type {
  ExportScope,
  Idea,
  Project,
  ProjectStatus,
  ScheduleEvent,
  Script
} from "./types";

type Props = Readonly<{
  projects: Project[];
  ideas: Idea[];
  scripts: Script[];
  schedule: ScheduleEvent[];
  onAdd: (payload: Omit<Project, "id" | "createdAt" | "updatedAt">) => void;
  onUpdate: (
    id: string,
    patch: Partial<Omit<Project, "id" | "createdAt">>
  ) => void;
  onRemove: (id: string) => void;
  onExport: (scope: ExportScope) => void;
}>;

const PROJECT_BADGE: Record<
  ProjectStatus,
  "infoSubtle" | "warningSubtle" | "successSubtle"
> = {
  ongoing: "infoSubtle",
  future: "warningSubtle",
  completed: "successSubtle"
};

export function PlanningView({
  projects,
  ideas,
  scripts,
  schedule,
  onAdd,
  onUpdate,
  onRemove,
  onExport
}: Props) {
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [name, setName] = useState("");
  const [status, setStatus] = useState<ProjectStatus>("ongoing");
  const [assignee, setAssignee] = useState("");
  const [targetDate, setTargetDate] = useState<string | null>(null);
  const [deliverables, setDeliverables] = useState("");
  const [description, setDescription] = useState("");
  const [templateKey, setTemplateKey] = useState("blank");

  const [statusFilter, setStatusFilter] = useState<"all" | ProjectStatus>("all");
  const [searchQuery, setSearchQuery] = useState("");

  const [editing, setEditing] = useState<Project | null>(null);
  const [editName, setEditName] = useState("");
  const [editStatus, setEditStatus] = useState<ProjectStatus>("ongoing");
  const [editAssignee, setEditAssignee] = useState("");
  const [editTargetDate, setEditTargetDate] = useState<string | null>(null);
  const [editDeliverables, setEditDeliverables] = useState("");
  const [editDescription, setEditDescription] = useState("");

  const handleAdd = () => {
    if (!name.trim()) return;
    onAdd({
      name: name.trim(),
      status,
      assignee: assignee.trim() || "Unassigned",
      targetDate,
      deliverables: deliverables.trim(),
      description: description.trim()
    });
    setName("");
    setStatus("ongoing");
    setAssignee("");
    setTargetDate(null);
    setDeliverables("");
    setDescription("");
    setTemplateKey("blank");
    setCreateDialogOpen(false);
  };

  const openCreate = () => {
    setName("");
    setStatus("ongoing");
    setAssignee("");
    setTargetDate(null);
    setDeliverables("");
    setDescription("");
    setTemplateKey("blank");
    setCreateDialogOpen(true);
  };

  const closeCreate = () => {
    setCreateDialogOpen(false);
    setName("");
    setStatus("ongoing");
    setAssignee("");
    setTargetDate(null);
    setDeliverables("");
    setDescription("");
    setTemplateKey("blank");
  };

  const openEdit = (project: Project) => {
    setEditing(project);
    setEditName(project.name);
    setEditStatus(project.status);
    setEditAssignee(project.assignee);
    setEditTargetDate(project.targetDate);
    setEditDeliverables(project.deliverables);
    setEditDescription(project.description);
  };

  const handleSaveEdit = () => {
    if (!editing || !editName.trim()) return;
    onUpdate(editing.id, {
      name: editName.trim(),
      status: editStatus,
      assignee: editAssignee.trim() || "Unassigned",
      targetDate: editTargetDate,
      deliverables: editDeliverables.trim(),
      description: editDescription.trim()
    });
    setEditing(null);
  };

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return projects.filter((p) => {
      if (statusFilter !== "all" && p.status !== statusFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.assignee.toLowerCase().includes(q) ||
        p.deliverables.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
      );
    });
  }, [projects, statusFilter, searchQuery]);

  const projectsDP = useMemo(
    () =>
      new ArrayDataProvider<string, Project>(filteredProjects, {
        keyAttributes: "id"
      }),
    [filteredProjects]
  );

  const filterItems = useMemo(
    () => [
      { value: "all", label: `All (${projects.length})` },
      {
        value: "ongoing",
        label: `Ongoing (${
          projects.filter((p) => p.status === "ongoing").length
        })`
      },
      {
        value: "future",
        label: `Future (${
          projects.filter((p) => p.status === "future").length
        })`
      },
      {
        value: "completed",
        label: `Completed (${
          projects.filter((p) => p.status === "completed").length
        })`
      }
    ],
    [projects]
  );

  return (
    <div class="creator-stack">
      <section class="oj-panel taskflow-card" aria-label="Create project">
        <div class="oj-flex oj-sm-justify-content-space-between oj-sm-align-items-center creator-section-header">
          <div>
            <h2 class="oj-typography-heading-sm taskflow-section-title">
              Project Planning
            </h2>
            <p class="oj-typography-body-xs oj-text-color-secondary taskflow-summary-subtitle">
              Organize ongoing and future content projects, deliverables, and
              assignees.
            </p>
          </div>
          <oj-c-button
            label="Create Project"
            chroming="callToAction"
            size="sm"
            onojAction={openCreate}
          />
          <oj-c-button
            label="Export All Projects"
            chroming="outlined"
            size="sm"
            disabled={projects.length === 0}
            onojAction={() => onExport({ kind: "projects" })}
          />
        </div>
      </section>

      <section class="oj-panel taskflow-card creator-toolbar">
        <div class="oj-flex oj-sm-justify-content-space-between oj-sm-align-items-center taskflow-toolbar-row">
          <div class="taskflow-search">
            <oj-c-input-search
              aria-label="Search projects"
              placeholder="Search by project name or assignee..."
              value={searchQuery}
              onrawValueChanged={(e) => setSearchQuery(e.detail.value ?? "")}
              onvalueChanged={(e) => setSearchQuery(e.detail.value ?? "")}
            />
          </div>
          <oj-c-buttonset-single
            aria-label="Filter projects by stage"
            chroming="outlined"
            size="sm"
            items={filterItems}
            value={statusFilter}
            onvalueChanged={(e) => {
              if (e.detail.value) {
                setStatusFilter(e.detail.value as "all" | ProjectStatus);
              }
            }}
          />
        </div>
      </section>

      <section class="oj-panel taskflow-card taskflow-list-panel">
        <oj-c-list-view
          aria-label="Creator projects list"
          data={projectsDP}
          selectionMode="none"
          gridlines={{ item: "visible", top: "hidden", bottom: "hidden" }}
        >
          <template
            slot="itemTemplate"
            render={(
              ctx: CListViewElement.ItemTemplateContext<string, Project>
            ) => {
              const proj = ctx.data;
              const linkedIdeas = ideas.filter(
                (i) => i.linkedProjectId === proj.id
              ).length;
              const linkedScripts = scripts.filter(
                (s) => s.linkedProjectId === proj.id
              ).length;
              const linkedEvents = schedule.filter(
                (e) => e.linkedProjectId === proj.id
              ).length;

              return (
                <oj-c-list-item-layout>
                  <oj-c-avatar
                    slot="leading"
                    initials={getInitials(proj.assignee)}
                    background="purple"
                    size="sm"
                    aria-label={proj.assignee}
                  />
                  <span class="oj-typography-body-md oj-text-color-primary">
                    {proj.name}
                  </span>
                  <span
                    slot="secondary"
                    class="oj-typography-body-sm oj-text-color-secondary"
                  >
                    {proj.deliverables || proj.description || "No deliverables specified"}
                  </span>
                  <span
                    slot="tertiary"
                    class="oj-typography-body-xs oj-text-color-secondary"
                  >
                    {[
                      `Assignee: ${proj.assignee}`,
                      proj.targetDate ? `Target: ${proj.targetDate}` : "",
                      `Linked: ${linkedIdeas} ideas, ${linkedScripts} scripts, ${linkedEvents} events`
                    ]
                      .filter(Boolean)
                      .join(" • ")}
                  </span>
                  <oj-c-badge
                    slot="trailing"
                    label={
                      PROJECT_STATUSES.find((s) => s.value === proj.status)
                        ?.label ?? proj.status
                    }
                    variant={PROJECT_BADGE[proj.status]}
                    size="sm"
                  />
                  <div slot="action" class="oj-flex creator-item-actions">
                    {proj.status === "future" && (
                      <oj-c-button
                        label="Start Project"
                        chroming="outlined"
                        size="sm"
                        onojAction={() =>
                          onUpdate(proj.id, { status: "ongoing" })
                        }
                      />
                    )}
                    {proj.status === "ongoing" && (
                      <oj-c-button
                        label="Mark Complete"
                        chroming="outlined"
                        size="sm"
                        onojAction={() =>
                          onUpdate(proj.id, { status: "completed" })
                        }
                      />
                    )}
                    <oj-c-button
                      label="Edit"
                      chroming="borderless"
                      size="sm"
                      onojAction={() => openEdit(proj)}
                    />
                    <oj-c-button
                      label="Export"
                      chroming="borderless"
                      size="sm"
                      onojAction={() =>
                        onExport({ kind: "project", projectId: proj.id })
                      }
                    />
                    <oj-c-button
                      label="Delete"
                      chroming="borderless"
                      size="sm"
                      onojAction={() => onRemove(proj.id)}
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
                  No projects match the current filter.
                </p>
              </div>
            )}
          />
        </oj-c-list-view>
      </section>

      <oj-c-dialog
        opened={createDialogOpen}
        dialogTitle="Create Project"
        cancelBehavior="icon"
        modality="modal"
        width="560px"
        maxWidth="94vw"
        onojClose={closeCreate}
      >
        <div slot="body">
          <div class="creator-form-grid">
            <oj-c-select-single
              labelHint="Project brief template"
              data={PROJECT_TEMPLATE_DP}
              itemText={(ctx) => ctx.data.label}
              value={templateKey}
              onvalueChanged={(e) => {
                const key = (e.detail.value as string) ?? "blank";
                const template =
                  PROJECT_TEMPLATES.find((item) => item.value === key) ??
                  PROJECT_TEMPLATES[0];
                setTemplateKey(key);
                setStatus(template.status);
                setDeliverables(template.deliverables);
                setDescription(template.description);
              }}
            />
            <div class="creator-span-2">
              <oj-c-input-text
                labelHint="Project name"
                required={true}
                placeholder="e.g. Summer Vlog Series"
                clearIcon="conditional"
                value={name}
                onrawValueChanged={(e) => setName(e.detail.value ?? "")}
                onvalueChanged={(e) => setName(e.detail.value ?? "")}
              />
            </div>
            <oj-c-select-single
              labelHint="Stage"
              data={PROJECT_STATUS_DP}
              itemText={(ctx) =>
                (ctx.data as StudioOption<ProjectStatus>).label
              }
              value={status}
              onvalueChanged={(e) =>
                setStatus((e.detail.value as ProjectStatus) ?? "ongoing")
              }
            />
            <oj-c-input-text
              labelHint="Assignee"
              placeholder="e.g. Maya / Editor"
              value={assignee}
              onrawValueChanged={(e) => setAssignee(e.detail.value ?? "")}
              onvalueChanged={(e) => setAssignee(e.detail.value ?? "")}
            />
            <oj-c-input-date-picker
              labelHint="Target date"
              value={targetDate ?? undefined}
              onvalueChanged={(e) => setTargetDate(e.detail.value ?? null)}
            />
            <oj-c-input-text
              labelHint="Deliverables"
              placeholder="e.g. 1 main video + 3 shorts"
              value={deliverables}
              onrawValueChanged={(e) => setDeliverables(e.detail.value ?? "")}
              onvalueChanged={(e) => setDeliverables(e.detail.value ?? "")}
            />
            <div class="creator-span-full">
              <oj-c-text-area
                labelHint="Project brief / description"
                rows={3}
                placeholder="Goals, audience, and production scope..."
                value={description}
                onrawValueChanged={(e) => setDescription(e.detail.value ?? "")}
                onvalueChanged={(e) => setDescription(e.detail.value ?? "")}
              />
            </div>
          </div>
        </div>
        <div slot="footer" class="oj-flex oj-sm-justify-content-flex-end creator-dialog-actions">
          <oj-c-button
            label="Cancel"
            chroming="outlined"
            onojAction={closeCreate}
          />
          <oj-c-button
            label="Create Project"
            chroming="callToAction"
            disabled={!name.trim()}
            onojAction={handleAdd}
          />
        </div>
      </oj-c-dialog>

      <oj-c-dialog
        opened={editing !== null}
        dialogTitle="Edit Project"
        cancelBehavior="icon"
        modality="modal"
        width="520px"
        maxWidth="94vw"
        onojClose={() => setEditing(null)}
      >
        <div slot="body">
          <oj-c-form-layout maxColumns={1} direction="column">
            <oj-c-input-text
              labelHint="Project name"
              labelEdge="top"
              required={true}
              value={editName}
              onrawValueChanged={(e) => setEditName(e.detail.value ?? "")}
              onvalueChanged={(e) => setEditName(e.detail.value ?? "")}
            />
            <oj-c-select-single
              labelHint="Stage"
              labelEdge="top"
              data={PROJECT_STATUS_DP}
              itemText={(ctx) =>
                (ctx.data as StudioOption<ProjectStatus>).label
              }
              value={editStatus}
              onvalueChanged={(e) =>
                setEditStatus((e.detail.value as ProjectStatus) ?? "ongoing")
              }
            />
            <oj-c-input-text
              labelHint="Assignee"
              labelEdge="top"
              value={editAssignee}
              onrawValueChanged={(e) => setEditAssignee(e.detail.value ?? "")}
              onvalueChanged={(e) => setEditAssignee(e.detail.value ?? "")}
            />
            <oj-c-input-date-picker
              labelHint="Target date"
              labelEdge="top"
              value={editTargetDate ?? undefined}
              onvalueChanged={(e) => setEditTargetDate(e.detail.value ?? null)}
            />
            <oj-c-input-text
              labelHint="Deliverables"
              labelEdge="top"
              value={editDeliverables}
              onrawValueChanged={(e) =>
                setEditDeliverables(e.detail.value ?? "")
              }
              onvalueChanged={(e) =>
                setEditDeliverables(e.detail.value ?? "")
              }
            />
            <oj-c-text-area
              labelHint="Description"
              labelEdge="top"
              rows={3}
              value={editDescription}
              onrawValueChanged={(e) =>
                setEditDescription(e.detail.value ?? "")
              }
              onvalueChanged={(e) =>
                setEditDescription(e.detail.value ?? "")
              }
            />
          </oj-c-form-layout>
        </div>
        <div
          slot="footer"
          class="oj-flex oj-sm-justify-content-flex-end creator-dialog-actions"
        >
          <oj-c-button
            label="Cancel"
            chroming="outlined"
            onojAction={() => setEditing(null)}
          />
          <oj-c-button
            label="Save Project"
            chroming="callToAction"
            disabled={!editName.trim()}
            onojAction={handleSaveEdit}
          />
        </div>
      </oj-c-dialog>
    </div>
  );
}
