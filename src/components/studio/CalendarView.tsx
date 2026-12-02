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
import "oj-c/list-item-layout";
import "oj-c/list-view";
import type { CListViewElement } from "oj-c/list-view";
import { getLocalTodayIso } from "../content/useTodos";
import {
  formatIsoTime,
  formatScheduleEventDate,
  getScheduleEventEndDate
} from "./storage";
import type {
  ExportScope,
  Project,
  ScheduleEvent
} from "./types";

type Props = Readonly<{
  schedule: ScheduleEvent[];
  projects: Project[];
  onNavigateSchedule: () => void;
  onExport: (scope: ExportScope) => void;
}>;

type CalendarEntry = {
  id: string;
  title: string;
  date: string;
  endDate: string;
  time: string;
  kind: string;
  details: string;
  completed: boolean;
};

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function toLocalIso(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getCalendarDays(month: Date): Date[] {
  const firstDay = new Date(month.getFullYear(), month.getMonth(), 1);
  const start = new Date(
    firstDay.getFullYear(),
    firstDay.getMonth(),
    1 - firstDay.getDay()
  );
  return Array.from({ length: 42 }, (_, index) =>
    new Date(start.getFullYear(), start.getMonth(), start.getDate() + index)
  );
}

export function CalendarView({
  schedule,
  projects,
  onNavigateSchedule,
  onExport
}: Props) {
  const today = getLocalTodayIso();
  const [selectedDate, setSelectedDate] = useState(today);
  const [visibleMonth, setVisibleMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const dates = useMemo(() => getCalendarDays(visibleMonth), [visibleMonth]);
  const calendarEntries = useMemo<CalendarEntry[]>(
    () => [
      ...schedule.map((event) => ({
        id: `event:${event.id}`,
        title: event.title,
        date: event.date,
        endDate: getScheduleEventEndDate(event),
        time: event.time,
        kind: event.type,
        details: event.notes,
        completed: event.completed
      })),
      ...projects
        .filter(
          (project): project is Project & { targetDate: string } =>
            project.targetDate !== null
        )
        .map((project) => ({
          id: `deadline:${project.id}`,
          title: `${project.name} deadline`,
          date: project.targetDate,
          endDate: project.targetDate,
          time: "",
          kind: "Deadline",
          details: `Owner: ${project.assignee}`,
          completed: project.status === "completed"
        })),
    ],
    [schedule, projects]
  );
  const eventCounts = useMemo(() => {
    const counts = new Map<string, number>();
    dates.forEach((date) => {
      const isoDate = toLocalIso(date);
      const count = calendarEntries.filter(
        (entry) => entry.date <= isoDate && entry.endDate >= isoDate
      ).length;
      if (count > 0) counts.set(isoDate, count);
    });
    return counts;
  }, [calendarEntries, dates]);
  const monthEvents = useMemo(
    () =>
      calendarEntries
        .filter(
          (entry) =>
            entry.date <= toLocalIso(
              new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() + 1, 0)
            ) &&
            entry.endDate >= toLocalIso(visibleMonth)
        )
        .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`)),
    [calendarEntries, visibleMonth]
  );
  const eventsDP = useMemo(
    () =>
      new ArrayDataProvider<string, CalendarEntry>(monthEvents, {
        keyAttributes: "id"
      }),
    [monthEvents]
  );
  const visibleMonthLabel = visibleMonth.toLocaleDateString(undefined, {
    month: "long",
    year: "numeric"
  });

  const moveMonth = (delta: number) => {
    const next = new Date(
      visibleMonth.getFullYear(),
      visibleMonth.getMonth() + delta,
      1
    );
    setVisibleMonth(next);
    setSelectedDate(toLocalIso(next));
  };

  return (
    <div class="creator-stack">
      <section class="oj-panel taskflow-card">
        <div class="oj-flex oj-sm-justify-content-space-between oj-sm-align-items-center creator-section-header">
          <div>
            <h2 class="oj-typography-heading-sm taskflow-section-title">Engineering Calendar</h2>
            <p class="oj-typography-body-xs oj-text-color-secondary taskflow-summary-subtitle">
              Review development sessions, meetings, and project deadlines in one view.
            </p>
          </div>
          <div class="oj-flex creator-item-actions">
            <oj-c-button
              label="Manage Schedule"
              chroming="outlined"
              size="sm"
              onojAction={onNavigateSchedule}
            />
            <oj-c-button
              label="Export Schedule"
              chroming="outlined"
              size="sm"
              disabled={schedule.length === 0}
              onojAction={() => onExport({ kind: "schedule" })}
            />
          </div>
        </div>
      </section>

      <div class="devflow-calendar-layout">
        <section class="oj-panel taskflow-card">
          <div class="oj-flex oj-sm-justify-content-space-between oj-sm-align-items-center creator-calendar-heading">
            <oj-c-button
              label="Previous month"
              chroming="outlined"
              size="sm"
              onojAction={() => moveMonth(-1)}
            />
            <h3 class="oj-typography-heading-xs creator-calendar-month">
              {visibleMonth.toLocaleDateString(undefined, {
                month: "long",
                year: "numeric"
              })}
            </h3>
            <oj-c-button
              label="Next month"
              chroming="outlined"
              size="sm"
              onojAction={() => moveMonth(1)}
            />
          </div>

          <div
            class="creator-calendar-grid"
            role="grid"
            aria-label="Monthly schedule"
          >
            {WEEKDAYS.map((day) => (
              <div
                key={day}
                class="creator-calendar-weekday"
                role="columnheader"
              >
                {day}
              </div>
            ))}
            {dates.map((date) => {
              const isoDate = toLocalIso(date);
              const inMonth = date.getMonth() === visibleMonth.getMonth();
              const count = eventCounts.get(isoDate) ?? 0;
              const isSelected = selectedDate === isoDate;
              return (
                <div
                  key={isoDate}
                  class={
                    inMonth
                      ? "creator-calendar-day"
                      : "creator-calendar-day is-outside-month"
                  }
                  role="gridcell"
                  aria-selected={isSelected}
                >
                  <oj-c-button
                    label={String(date.getDate())}
                    tooltip={`${isoDate}${count ? ` - ${count} events` : ""}`}
                    chroming={isSelected ? "callToAction" : "borderless"}
                    size="sm"
                    onojAction={() => {
                      if (!inMonth) {
                        setVisibleMonth(
                          new Date(date.getFullYear(), date.getMonth(), 1)
                        );
                      }
                      setSelectedDate(isoDate);
                    }}
                  />
                  {count > 0 && (
                    <oj-c-badge
                      label={String(count)}
                      variant="infoSubtle"
                      size="sm"
                    />
                  )}
                </div>
              );
            })}
          </div>
        </section>

        <section class="oj-panel taskflow-card taskflow-list-panel">
          <div class="oj-flex oj-sm-justify-content-space-between oj-sm-align-items-center creator-section-header">
            <h3 class="oj-typography-heading-xs taskflow-section-title">
              {visibleMonthLabel}
            </h3>
            <span class="oj-typography-body-xs oj-text-color-secondary">
              {monthEvents.length}{" "}
              {monthEvents.length === 1 ? "event" : "events"}
            </span>
          </div>
          <oj-c-list-view
            aria-label={`Schedule for ${visibleMonthLabel}`}
            data={eventsDP}
            selectionMode="none"
            gridlines={{ item: "visible", top: "hidden", bottom: "hidden" }}
          >
            <template
              slot="itemTemplate"
              render={(
                ctx: CListViewElement.ItemTemplateContext<string, CalendarEntry>
              ) => (
                <oj-c-list-item-layout>
                  <span class="oj-typography-body-md oj-text-color-primary">
                    {ctx.data.title}
                  </span>
                  <span
                    slot="secondary"
                    class="oj-typography-body-xs oj-text-color-secondary"
                  >
                    {[
                      formatScheduleEventDate(ctx.data),
                      ctx.data.time ? formatIsoTime(ctx.data.time) : "",
                      ctx.data.details
                    ]
                      .filter(Boolean)
                      .join(" | ")}
                  </span>
                  <oj-c-badge
                    slot="trailing"
                    label={ctx.data.kind}
                    variant={
                      ctx.data.completed ? "neutralSubtle" : "infoSubtle"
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
                    No events this month.
                  </p>
                </div>
              )}
            />
          </oj-c-list-view>
        </section>
      </div>
    </div>
  );
}
