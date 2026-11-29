/**
 * @license
 * Copyright (c) 2014, 2026, Oracle and/or its affiliates.
 * Licensed under The Universal Permissive License (UPL), Version 1.0
 * as shown at https://oss.oracle.com/licenses/upl/
 * @ignore
 */
import { h } from "preact";
import { useMemo } from "preact/hooks";
import ArrayDataProvider = require("ojs/ojarraydataprovider");
import "oj-c/action-card";
import "oj-c/avatar";
import "oj-c/badge";
import "oj-c/button";
import "oj-c/list-view";
import "oj-c/list-item-layout";
import "oj-c/meter-bar";
import type { CListViewElement } from "oj-c/list-view";
import { getLocalTodayIso } from "../content/useTodos";
import { formatIsoTime, getInitials } from "./storage";
import type {
  ExportScope,
  Idea,
  Project,
  CreatorReference,
  CreatorNote,
  PublicationRecord,
  ScheduleEvent,
  Script,
  StudioTab
} from "./types";

type Props = Readonly<{
  ideas: Idea[];
  scripts: Script[];
  schedule: ScheduleEvent[];
  projects: Project[];
  notes: CreatorNote[];
  publications: PublicationRecord[];
  references: CreatorReference[];
  taskStats: {
    total: number;
    remaining: number;
    completed: number;
    completionPercent: number;
  };
  onNavigate: (tab: StudioTab) => void;
  onOpenExport: (scope: ExportScope) => void;
  onLoadSampleData: () => void;
}>;

export function DashboardView({
  ideas,
  scripts,
  schedule,
  projects,
  notes,
  publications,
  references,
  taskStats,
  onNavigate,
  onOpenExport,
  onLoadSampleData
}: Props) {
  const today = getLocalTodayIso();

  const metrics = useMemo(() => {
    const readyIdeas = ideas.filter((i) => i.status === "ready").length;
    const totalScenes = scripts.reduce((sum, s) => sum + s.scenes.length, 0);
    const totalDialogues = scripts.reduce(
      (sum, s) =>
        sum + s.scenes.reduce((scSum, sc) => scSum + sc.dialogues.length, 0),
      0
    );
    const upcomingEvents = schedule.filter((e) => !e.completed);
    const todayEvents = upcomingEvents.filter((e) => e.date === today).length;
    const remindersOn = upcomingEvents.filter((e) => e.reminderEnabled).length;
    const ongoingProjects = projects.filter(
      (p) => p.status === "ongoing"
    ).length;
    const futureProjects = projects.filter(
      (p) => p.status === "future"
    ).length;
    const totalViews = publications.reduce((sum, item) => sum + item.views, 0);

    return {
      readyIdeas,
      totalScenes,
      totalDialogues,
      upcomingEventsCount: upcomingEvents.length,
      todayEvents,
      remindersOn,
      ongoingProjects,
      futureProjects,
      totalViews
    };
  }, [ideas, scripts, schedule, projects, publications, today]);

  const upcomingSchedule = useMemo(
    () =>
      schedule
        .filter((e) => !e.completed)
        .sort((a, b) =>
          `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`)
        )
        .slice(0, 5),
    [schedule]
  );

  const activeProjects = useMemo(
    () =>
      projects
        .filter((p) => p.status !== "completed")
        .slice(0, 5),
    [projects]
  );

  const scheduleDP = useMemo(
    () =>
      new ArrayDataProvider<string, ScheduleEvent>(upcomingSchedule, {
        keyAttributes: "id"
      }),
    [upcomingSchedule]
  );

  const projectsDP = useMemo(
    () =>
      new ArrayDataProvider<string, Project>(activeProjects, {
        keyAttributes: "id"
      }),
    [activeProjects]
  );

  const isStudioEmpty =
    ideas.length === 0 &&
    scripts.length === 0 &&
    schedule.length === 0 &&
    projects.length === 0 &&
    notes.length === 0 &&
    references.length === 0 &&
    publications.length === 0;

  return (
    <div class="creator-stack">
      <section class="oj-panel taskflow-card creator-hero">
        <div class="oj-flex oj-sm-justify-content-space-between oj-sm-align-items-center creator-hero-row">
          <div>
            <h2 class="oj-typography-heading-sm taskflow-section-title">
              Creator Studio Dashboard
            </h2>
            <p class="oj-typography-body-sm oj-text-color-secondary taskflow-summary-subtitle">
              Track your ideas, multi-speaker scripts, production schedule,
              projects, and daily tasks in one place.
            </p>
          </div>
          <div class="oj-flex creator-hero-actions">
            {isStudioEmpty && (
              <oj-c-button
                label="Load Sample Data"
                chroming="outlined"
                onojAction={onLoadSampleData}
              />
            )}
            <oj-c-button
              label="Export Studio"
              chroming="callToAction"
              onojAction={() => onOpenExport({ kind: "all" })}
            />
          </div>
        </div>
      </section>

      <section class="creator-kpi-grid" aria-label="Studio KPIs">
        <oj-c-action-card
          bgColor="neutral-0"
          onojAction={() => onNavigate("ideas")}
        >
          <div class="creator-kpi-card">
            <span class="oj-typography-body-xs oj-text-color-secondary">
              Ideas
            </span>
            <strong class="oj-typography-heading-md creator-kpi-value">
              {ideas.length}
            </strong>
            <div class="oj-flex creator-kpi-meta">
              <oj-c-badge
                label={`${metrics.readyIdeas} Ready`}
                variant="successSubtle"
                size="sm"
              />
            </div>
          </div>
        </oj-c-action-card>

        <oj-c-action-card
          bgColor="neutral-0"
          onojAction={() => onNavigate("notes")}
        >
          <div class="creator-kpi-card">
            <span class="oj-typography-body-xs oj-text-color-secondary">
              Notes
            </span>
            <strong class="oj-typography-heading-md creator-kpi-value">
              {notes.length}
            </strong>
            <span class="oj-typography-body-xs oj-text-color-secondary">
              Research and production notes
            </span>
          </div>
        </oj-c-action-card>

        <oj-c-action-card
          bgColor="neutral-0"
          onojAction={() => onNavigate("scripts")}
        >
          <div class="creator-kpi-card">
            <span class="oj-typography-body-xs oj-text-color-secondary">
              Scripts
            </span>
            <strong class="oj-typography-heading-md creator-kpi-value">
              {scripts.length}
            </strong>
            <div class="oj-flex creator-kpi-meta">
              <oj-c-badge
                label={`${metrics.totalScenes} Scenes`}
                variant="infoSubtle"
                size="sm"
              />
              <oj-c-badge
                label={`${metrics.totalDialogues} Lines`}
                variant="neutralSubtle"
                size="sm"
              />
            </div>
          </div>
        </oj-c-action-card>

        <oj-c-action-card
          bgColor="neutral-0"
          onojAction={() => onNavigate("schedule")}
        >
          <div class="creator-kpi-card">
            <span class="oj-typography-body-xs oj-text-color-secondary">
              Schedule
            </span>
            <strong class="oj-typography-heading-md creator-kpi-value">
              {metrics.upcomingEventsCount}
            </strong>
            <div class="oj-flex creator-kpi-meta">
              <oj-c-badge
                label={`${metrics.todayEvents} Today`}
                variant={metrics.todayEvents > 0 ? "warningSubtle" : "neutralSubtle"}
                size="sm"
              />
              <oj-c-badge
                label={`${metrics.remindersOn} Reminders`}
                variant="infoSubtle"
                size="sm"
              />
            </div>
          </div>
        </oj-c-action-card>

        <oj-c-action-card
          bgColor="neutral-0"
          onojAction={() => onNavigate("planning")}
        >
          <div class="creator-kpi-card">
            <span class="oj-typography-body-xs oj-text-color-secondary">
              Projects
            </span>
            <strong class="oj-typography-heading-md creator-kpi-value">
              {projects.length}
            </strong>
            <div class="oj-flex creator-kpi-meta">
              <oj-c-badge
                label={`${metrics.ongoingProjects} Ongoing`}
                variant="infoSubtle"
                size="sm"
              />
              <oj-c-badge
                label={`${metrics.futureProjects} Future`}
                variant="warningSubtle"
                size="sm"
              />
            </div>
          </div>
        </oj-c-action-card>
      </section>

      <section class="oj-panel taskflow-card">
        <div class="oj-flex oj-sm-justify-content-space-between oj-sm-align-items-center creator-section-header">
          <div>
            <h3 class="oj-typography-heading-xs taskflow-section-title">
              Daily Tasks Progress
            </h3>
            <span class="oj-typography-body-xs oj-text-color-secondary">
              {taskStats.total === 0
                ? "No checklist tasks added yet."
                : `${taskStats.completed} of ${taskStats.total} tasks completed (${taskStats.completionPercent}%)`}
            </span>
          </div>
          <oj-c-button
            label="Open Tasks"
            chroming="outlined"
            size="sm"
            onojAction={() => onNavigate("tasks")}
          />
        </div>
        <div class="taskflow-progress">
          <oj-c-meter-bar
            aria-label="Daily tasks progress"
            min={0}
            max={100}
            value={taskStats.completionPercent}
            readonly={true}
            size="sm"
          />
        </div>
      </section>

      <section class="creator-two-col">
        <div class="oj-panel taskflow-card">
          <div class="oj-flex oj-sm-justify-content-space-between oj-sm-align-items-center creator-section-header">
            <h3 class="oj-typography-heading-xs taskflow-section-title">
              Upcoming Schedule
            </h3>
            <oj-c-button
              label="Manage"
              chroming="borderless"
              size="sm"
              onojAction={() => onNavigate("schedule")}
            />
          </div>
          <oj-c-list-view
            aria-label="Upcoming schedule events"
            data={scheduleDP}
            selectionMode="none"
            gridlines={{ item: "visible", top: "hidden", bottom: "hidden" }}
          >
            <template
              slot="itemTemplate"
              render={(
                ctx: CListViewElement.ItemTemplateContext<string, ScheduleEvent>
              ) => (
                <oj-c-list-item-layout>
                  <span class="oj-typography-body-md oj-text-color-primary">
                    {ctx.data.title}
                  </span>
                  <span
                    slot="secondary"
                    class="oj-typography-body-xs oj-text-color-secondary"
                  >
                    {`${ctx.data.date}${
                      ctx.data.time ? ` • ${formatIsoTime(ctx.data.time)}` : ""
                    }`}
                  </span>
                  <div slot="trailing" class="oj-flex creator-item-badges">
                    <oj-c-badge
                      label={ctx.data.type}
                      variant="infoSubtle"
                      size="sm"
                    />
                    {ctx.data.reminderEnabled && (
                      <oj-c-badge
                        label="Reminder"
                        variant="warningSubtle"
                        size="sm"
                      />
                    )}
                  </div>
                </oj-c-list-item-layout>
              )}
            />
            <template
              slot="noData"
              render={() => (
                <div class="taskflow-empty">
                  <p class="oj-typography-body-sm oj-text-color-secondary">
                    No upcoming events scheduled.
                  </p>
                </div>
              )}
            />
          </oj-c-list-view>
        </div>

        <div class="oj-panel taskflow-card">
          <div class="oj-flex oj-sm-justify-content-space-between oj-sm-align-items-center creator-section-header">
            <h3 class="oj-typography-heading-xs taskflow-section-title">
              Ongoing & Future Projects
            </h3>
            <oj-c-button
              label="Plan"
              chroming="borderless"
              size="sm"
              onojAction={() => onNavigate("planning")}
            />
          </div>
          <oj-c-list-view
            aria-label="Active creator projects"
            data={projectsDP}
            selectionMode="none"
            gridlines={{ item: "visible", top: "hidden", bottom: "hidden" }}
          >
            <template
              slot="itemTemplate"
              render={(
                ctx: CListViewElement.ItemTemplateContext<string, Project>
              ) => (
                <oj-c-list-item-layout>
                  <oj-c-avatar
                    slot="leading"
                    initials={getInitials(ctx.data.assignee || "U")}
                    background="blue"
                    size="xs"
                    aria-label={ctx.data.assignee || "Unassigned"}
                  />
                  <span class="oj-typography-body-md oj-text-color-primary">
                    {ctx.data.name}
                  </span>
                  <span
                    slot="secondary"
                    class="oj-typography-body-xs oj-text-color-secondary"
                  >
                    {`Assignee: ${ctx.data.assignee || "Unassigned"}${
                      ctx.data.targetDate
                        ? ` • Target ${ctx.data.targetDate}`
                        : ""
                    }`}
                  </span>
                  <oj-c-badge
                    slot="trailing"
                    label={
                      ctx.data.status === "ongoing" ? "Ongoing" : "Future"
                    }
                    variant={
                      ctx.data.status === "ongoing"
                        ? "infoSubtle"
                        : "warningSubtle"
                    }
                    size="sm"
                  />
                </oj-c-list-item-layout>
              )}
            />
            <template
              slot="noData"
              render={() => (
                <div class="taskflow-empty">
                  <p class="oj-typography-body-sm oj-text-color-secondary">
                    No active or planned projects yet.
                  </p>
                </div>
              )}
            />
          </oj-c-list-view>
        </div>
      </section>
    </div>
  );
}
