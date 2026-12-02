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
import {
  formatIsoTime,
  formatScheduleEventDate,
  getInitials
} from "./storage";
import type {
  Project,
  CreatorNote,
  ScheduleEvent,
  StudioTab
} from "./types";

type Props = Readonly<{
  schedule: ScheduleEvent[];
  projects: Project[];
  notes: CreatorNote[];
  taskStats: {
    total: number;
    remaining: number;
    completed: number;
    completionPercent: number;
  };
  onNavigate: (tab: StudioTab) => void;
}>;

export function DashboardView({
  schedule,
  projects,
  notes,
  taskStats,
  onNavigate
}: Props) {
  const today = getLocalTodayIso();

  const metrics = useMemo(() => {
    const upcomingEvents = schedule.filter((e) => !e.completed);
    const todayEvents = upcomingEvents.filter(
      (e) => e.date <= today && (e.endDate ?? e.date) >= today
    ).length;
    const remindersOn = upcomingEvents.filter((e) => e.reminderEnabled).length;
    const ongoingProjects = projects.filter(
      (p) => p.status === "ongoing"
    ).length;
    const futureProjects = projects.filter(
      (p) => p.status === "future"
    ).length;
    return {
      upcomingEventsCount: upcomingEvents.length,
      todayEvents,
      remindersOn,
      ongoingProjects,
      futureProjects
    };
  }, [schedule, projects, today]);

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

  return (
    <div class="creator-stack">
      <section class="oj-panel taskflow-card creator-hero">
        <div class="oj-flex oj-sm-justify-content-space-between oj-sm-align-items-center creator-hero-row">
          <div>
            <h2 class="oj-typography-heading-sm taskflow-section-title">
              Developer Workspace
            </h2>
            <p class="oj-typography-body-sm oj-text-color-secondary taskflow-summary-subtitle">
              Keep engineering projects, tasks, technical notes, and important dates in one place.
            </p>
          </div>
        </div>
      </section>

      <section class="creator-kpi-grid" aria-label="Developer workspace overview">
        <oj-c-action-card
          bgColor="neutral-0"
          onojAction={() => onNavigate("tasks")}
        >
          <div class="creator-kpi-card">
            <span class="oj-typography-body-xs oj-text-color-secondary">
              Tasks
            </span>
            <strong class="oj-typography-heading-md creator-kpi-value">
              {taskStats.remaining}
            </strong>
            <span class="oj-typography-body-xs oj-text-color-secondary">
              {taskStats.completed} completed
            </span>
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
              Technical decisions and working notes
            </span>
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
          onojAction={() => onNavigate("projects")}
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
                label={`${metrics.ongoingProjects} Active`}
                variant="infoSubtle"
                size="sm"
              />
              <oj-c-badge
                label={`${metrics.futureProjects} Planned`}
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
              Task Progress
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
            aria-label="Task completion progress"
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
                    {`${formatScheduleEventDate(ctx.data)}${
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
              Active & Planned Projects
            </h3>
            <oj-c-button
              label="Manage"
              chroming="borderless"
              size="sm"
              onojAction={() => onNavigate("projects")}
            />
          </div>
          <oj-c-list-view
            aria-label="Active engineering projects"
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
                    {`Owner: ${ctx.data.assignee || "Unassigned"}${
                      ctx.data.targetDate
                        ? ` • Target ${ctx.data.targetDate}`
                        : ""
                    }`}
                  </span>
                  <oj-c-badge
                    slot="trailing"
                    label={
                      ctx.data.status === "ongoing" ? "Active" : "Planned"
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
