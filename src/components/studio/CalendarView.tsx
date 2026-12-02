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
  ScheduleEvent,
  ScheduleEventType
} from "./types";

type Props = Readonly<{
  schedule: ScheduleEvent[];
  projects: Project[];
  onNavigateSchedule: () => void;
  onUpdateSchedule: (
    id: string,
    patch: Partial<Omit<ScheduleEvent, "id">>
  ) => void;
  onExport: (scope: ExportScope) => void;
}>;

type CalendarEntry = {
  id: string;
  title: string;
  date: string;
  endDate: string;
  time: string;
  kind: string;
  holidayType: "H1" | "H2" | "F" | null;
  details: string;
  completed: boolean;
  sourceScheduleId: string | null;
  linkedProjectId: string | null;
};

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const HOLIDAY_TYPE_ORDER = ["H1", "H2", "F"] as const;
const SCHEDULE_KIND_OPTIONS: ScheduleEventType[] = [
  "Development",
  "Code Review",
  "Deployment",
  "Meeting",
  "Planning",
  "Holiday",
  "Shoot",
  "Edit",
  "Publish",
  "Brainstorm"
];
const EVENT_KIND_ORDER = [
  "Development",
  "Code Review",
  "Deployment",
  "Meeting",
  "Planning",
  "Holiday",
  "Deadline",
  "Shoot",
  "Edit",
  "Publish",
  "Brainstorm"
] as const;

function getHolidayType(notes: string): "H1" | "H2" | "F" | null {
  const match = /^Holiday type:\s*(H1|H2|F)\b/im.exec(notes);
  return match ? (match[1].toUpperCase() as "H1" | "H2" | "F") : null;
}

function getHolidayClass(holidayType: "H1" | "H2" | "F" | null): string {
  return holidayType ? ` is-holiday-${holidayType.toLowerCase()}` : "";
}

function getEventClass(kind: string): string {
  const normalizedKind = kind.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  return ` is-event-${normalizedKind}`;
}

function addIsoDays(iso: string, days: number): string {
  const [year, month, day] = iso.split("-").map(Number);
  const date = new Date(year, month - 1, day + days);
  return toLocalIso(date);
}

function addIsoMonths(iso: string, months: number): string {
  const [year, month, day] = iso.split("-").map(Number);
  const target = new Date(year, month - 1 + months, 1);
  const lastDay = new Date(
    target.getFullYear(),
    target.getMonth() + 1,
    0
  ).getDate();
  target.setDate(Math.min(day, lastDay));
  return toLocalIso(target);
}

function expandRecurringScheduleEvent(event: ScheduleEvent): ScheduleEvent[] {
  const recurrence = event.recurrence ?? "none";
  if (recurrence === "none") return [event];

  const until = event.recurrenceUntil
    ? event.recurrenceUntil
    : addIsoMonths(event.date, 12);
  const occurrences: ScheduleEvent[] = [];
  let occurrenceDate = event.date;
  let guard = 0;

  while (occurrenceDate <= until && guard < 366) {
    const duration =
      (Date.parse(getScheduleEventEndDate(event)) - Date.parse(event.date)) /
      86400000;
    const occurrenceEnd = addIsoDays(occurrenceDate, Math.max(0, duration));
    occurrences.push({
      ...event,
      id: `${event.id}:${occurrenceDate}`,
      date: occurrenceDate,
      endDate: occurrenceEnd
    });

    if (recurrence === "daily") occurrenceDate = addIsoDays(occurrenceDate, 1);
    if (recurrence === "weekly") occurrenceDate = addIsoDays(occurrenceDate, 7);
    if (recurrence === "monthly") occurrenceDate = addIsoMonths(occurrenceDate, 1);
    guard += 1;
  }
  return occurrences;
}

function getBadgeVariant(
  kind: string,
  holidayType: "H1" | "H2" | "F" | null,
  completed: boolean
): "neutralSubtle" | "infoSubtle" | "successSubtle" | "warningSubtle" | "dangerSubtle" {
  if (completed) return "neutralSubtle";
  if (kind === "Holiday") {
    if (holidayType === "H1") return "successSubtle";
    if (holidayType === "H2") return "infoSubtle";
    if (holidayType === "F") return "warningSubtle";
  }
  if (kind === "Deployment") return "dangerSubtle";
  if (kind === "Code Review" || kind === "Planning") return "warningSubtle";
  if (kind === "Meeting" || kind === "Shoot") return "successSubtle";
  return "infoSubtle";
}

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
  onUpdateSchedule,
  onExport
}: Props) {
  const today = getLocalTodayIso();
  const [selectedDate, setSelectedDate] = useState(today);
  const [calendarView, setCalendarView] = useState<"month" | "week" | "day">("month");
  const [kindFilter, setKindFilter] = useState<"all" | ScheduleEventType | "Deadline">("all");
  const [projectFilter, setProjectFilter] = useState("all");
  const [visibleMonth, setVisibleMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const dates = useMemo(() => getCalendarDays(visibleMonth), [visibleMonth]);
  const calendarEntries = useMemo<CalendarEntry[]>(
    () => [
      ...schedule.flatMap(expandRecurringScheduleEvent).map((event) => ({
        id: `event:${event.id}`,
        title: event.title,
        date: event.date,
        endDate: getScheduleEventEndDate(event),
        time: event.time,
        kind: event.type,
        holidayType: event.type === "Holiday" ? getHolidayType(event.notes) : null,
        details: event.notes,
        completed: event.completed,
        linkedProjectId: event.linkedProjectId,
        sourceScheduleId: event.id.includes(":")
          ? event.id.slice(0, event.id.lastIndexOf(":"))
          : event.id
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
          holidayType: null,
          details: `Owner: ${project.assignee}`,
          completed: project.status === "completed",
          linkedProjectId: project.id,
          sourceScheduleId: null
        })),
    ],
    [schedule, projects]
  );
  const filteredCalendarEntries = useMemo(
    () =>
      calendarEntries.filter((entry) => {
        if (kindFilter !== "all" && entry.kind !== kindFilter) return false;
        if (
          projectFilter !== "all" &&
          entry.linkedProjectId !== projectFilter
        ) {
          return false;
        }
        return true;
      }),
    [calendarEntries, kindFilter, projectFilter]
  );
  const eventCounts = useMemo(() => {
    const counts = new Map<string, number>();
    dates.forEach((date) => {
      const isoDate = toLocalIso(date);
      const count = filteredCalendarEntries.filter(
        (entry) => entry.date <= isoDate && entry.endDate >= isoDate
      ).length;
      if (count > 0) counts.set(isoDate, count);
    });
    return counts;
  }, [filteredCalendarEntries, dates]);
  const agendaEvents = useMemo(
    () => {
      const [year, month, day] = selectedDate.split("-").map(Number);
      const selected = new Date(year, month - 1, day);
      const monthStart = toLocalIso(visibleMonth);
      const monthEnd = toLocalIso(
        new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() + 1, 0)
      );
      const weekStart = toLocalIso(
        new Date(
          selected.getFullYear(),
          selected.getMonth(),
          selected.getDate() - selected.getDay()
        )
      );
      const weekEnd = toLocalIso(
        new Date(
          selected.getFullYear(),
          selected.getMonth(),
          selected.getDate() - selected.getDay() + 6
        )
      );
      return filteredCalendarEntries
        .filter((entry) =>
          calendarView === "month"
            ? entry.date <= monthEnd && entry.endDate >= monthStart
            : calendarView === "week"
              ? entry.date <= weekEnd && entry.endDate >= weekStart
              : entry.date <= selectedDate && entry.endDate >= selectedDate
        )
        .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));
    },
    [filteredCalendarEntries, selectedDate, calendarView, visibleMonth]
  );
  const eventsDP = useMemo(
    () =>
      new ArrayDataProvider<string, CalendarEntry>(agendaEvents, {
        keyAttributes: "id"
      }),
    [agendaEvents]
  );
  const moveMonth = (delta: number) => {
    const next = new Date(
      visibleMonth.getFullYear(),
      visibleMonth.getMonth() + delta,
      1
    );
    setVisibleMonth(next);
    setSelectedDate(toLocalIso(next));
  };

  const movePeriod = (delta: number) => {
    const base = new Date(
      Number(selectedDate.slice(0, 4)),
      Number(selectedDate.slice(5, 7)) - 1,
      Number(selectedDate.slice(8, 10))
    );
    if (calendarView === "day") {
      base.setDate(base.getDate() + delta);
    } else {
      base.setDate(base.getDate() + delta * 7);
    }
    const iso = toLocalIso(base);
    setSelectedDate(iso);
    setVisibleMonth(new Date(base.getFullYear(), base.getMonth(), 1));
  };

  const goToToday = () => {
    setSelectedDate(today);
    setVisibleMonth(new Date(
      Number(today.slice(0, 4)),
      Number(today.slice(5, 7)) - 1,
      1
    ));
  };

  const handleCalendarDragStart = (
    event: DragEvent,
    sourceScheduleId: string | null
  ) => {
    if (!sourceScheduleId) {
      event.preventDefault();
      return;
    }
    event.dataTransfer?.setData("text/devflow-schedule-id", sourceScheduleId);
    if (event.dataTransfer) event.dataTransfer.effectAllowed = "move";
  };

  const handleCalendarDrop = (event: DragEvent, targetDate: string) => {
    event.preventDefault();
    const scheduleId =
      event.dataTransfer?.getData("text/devflow-schedule-id");
    if (!scheduleId) return;
    const original = schedule.find((item) => item.id === scheduleId);
    if (!original) return;

    const oldStart = original.date;
    const oldEnd = getScheduleEventEndDate(original);
    const duration =
      (Date.parse(oldEnd) - Date.parse(oldStart)) / 86400000;
    onUpdateSchedule(scheduleId, {
      date: targetDate,
      endDate: addIsoDays(targetDate, Math.max(0, duration))
    });
    setSelectedDate(targetDate);
  };

  const weekDates = useMemo(() => {
    const [year, month, day] = selectedDate.split("-").map(Number);
    const selected = new Date(year, month - 1, day);
    const start = new Date(
      selected.getFullYear(),
      selected.getMonth(),
      selected.getDate() - selected.getDay()
    );
    return Array.from({ length: 7 }, (_, index) =>
      new Date(start.getFullYear(), start.getMonth(), start.getDate() + index)
    );
  }, [selectedDate]);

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
            <oj-c-button
              label="Export Holidays"
              chroming="outlined"
              size="sm"
              disabled={!schedule.some((event) => event.type === "Holiday")}
              onojAction={() => onExport({ kind: "holidays" })}
            />
          </div>
        </div>
      </section>

      <div class="devflow-calendar-layout">
        <section class="oj-panel taskflow-card">
          <div class="oj-flex oj-sm-justify-content-space-between oj-sm-align-items-center creator-calendar-heading">
            <oj-c-button
              label={calendarView === "month" ? "Previous month" : "Previous"}
              chroming="outlined"
              size="sm"
              onojAction={() =>
                calendarView === "month" ? moveMonth(-1) : movePeriod(-1)
              }
            />
            <h3 class="oj-typography-heading-xs creator-calendar-month">
              {calendarView === "month"
                ? visibleMonth.toLocaleDateString(undefined, {
                    month: "long",
                    year: "numeric"
                  })
                : calendarView === "week"
                  ? `Week of ${weekDates[0].toLocaleDateString(undefined, {
                      month: "short",
                      day: "numeric",
                      year: "numeric"
                    })}`
                  : new Date(
                      Number(selectedDate.slice(0, 4)),
                      Number(selectedDate.slice(5, 7)) - 1,
                      Number(selectedDate.slice(8, 10))
                    ).toLocaleDateString(undefined, {
                      weekday: "long",
                      month: "long",
                      day: "numeric",
                      year: "numeric"
                    })}
            </h3>
            <oj-c-button
              label={calendarView === "month" ? "Next month" : "Next"}
              chroming="outlined"
              size="sm"
              onojAction={() =>
                calendarView === "month" ? moveMonth(1) : movePeriod(1)
              }
            />
          </div>
          <div class="creator-calendar-toolbar">
            <oj-c-button
              label="Today"
              chroming={selectedDate === today ? "callToAction" : "outlined"}
              size="sm"
              onojAction={goToToday}
            />
            <div class="creator-calendar-view-switch" aria-label="Calendar view">
              {(["month", "week", "day"] as const).map((view) => (
                <oj-c-button
                  key={view}
                  label={view[0].toUpperCase() + view.slice(1)}
                  chroming={calendarView === view ? "callToAction" : "outlined"}
                  size="sm"
                  onojAction={() => setCalendarView(view)}
                />
              ))}
            </div>
            <label class="creator-calendar-filter">
              <span>Event type</span>
              <select
                value={kindFilter}
                onChange={(event) =>
                  setKindFilter(
                    event.currentTarget.value as "all" | ScheduleEventType | "Deadline"
                  )
                }
              >
                <option value="all">All events</option>
                {SCHEDULE_KIND_OPTIONS.map((kind) => (
                  <option value={kind}>{kind}</option>
                ))}
                <option value="Deadline">Deadline</option>
              </select>
            </label>
            <label class="creator-calendar-filter">
              <span>Project</span>
              <select
                value={projectFilter}
                onChange={(event) =>
                  setProjectFilter(event.currentTarget.value)
                }
              >
                <option value="all">All projects</option>
                {projects.map((project) => (
                  <option value={project.id}>{project.name}</option>
                ))}
              </select>
            </label>
          </div>

          {calendarView === "week" && (
            <div class="creator-calendar-week-view">
              {weekDates.map((date) => {
                const iso = toLocalIso(date);
                const entries = filteredCalendarEntries.filter(
                  (entry) => entry.date <= iso && entry.endDate >= iso
                );
                return (
                  <div
                    key={iso}
                    class={
                      iso === selectedDate
                        ? "creator-calendar-week-day is-selected"
                        : "creator-calendar-week-day"
                    }
                    onDragOver={(event) => event.preventDefault()}
                    onDrop={(event) => handleCalendarDrop(event, iso)}
                  >
                    <button
                      type="button"
                      class="creator-calendar-week-date"
                      onClick={() => setSelectedDate(iso)}
                    >
                      {date.toLocaleDateString(undefined, {
                        weekday: "short",
                        day: "numeric"
                      })}
                    </button>
                    {entries.map((entry) => (
                      <div
                        key={entry.id}
                        class={`creator-calendar-week-event${getEventClass(entry.kind)}${getHolidayClass(entry.holidayType)}`}
                        draggable={entry.sourceScheduleId !== null}
                        onDragStart={(event) =>
                          handleCalendarDragStart(event, entry.sourceScheduleId)
                        }
                      >
                        {entry.time ? `${formatIsoTime(entry.time)} ` : ""}
                        {entry.title}
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          )}

          {calendarView === "day" && (
            <div class="creator-calendar-day-view">
              {filteredCalendarEntries
                .filter(
                  (entry) =>
                    entry.date <= selectedDate &&
                    entry.endDate >= selectedDate
                )
                .sort((a, b) =>
                  `${a.time}`.localeCompare(`${b.time}`)
                )
                .map((entry) => (
                  <div
                    key={entry.id}
                    class={`creator-calendar-day-agenda-item${getEventClass(entry.kind)}${getHolidayClass(entry.holidayType)}`}
                  >
                    <strong>{entry.time ? formatIsoTime(entry.time) : "All day"}</strong>
                    <span>{entry.title}</span>
                    <oj-c-badge
                      label={
                        entry.kind === "Holiday" && entry.holidayType
                          ? `Holiday · ${entry.holidayType}`
                          : entry.kind
                      }
                      variant={getBadgeVariant(
                        entry.kind,
                        entry.holidayType,
                        entry.completed
                      )}
                      size="sm"
                    />
                  </div>
                ))}
              {filteredCalendarEntries.filter(
                (entry) =>
                  entry.date <= selectedDate &&
                  entry.endDate >= selectedDate
              ).length === 0 && (
                <p class="oj-typography-body-sm oj-text-color-secondary taskflow-empty">
                  No events scheduled for this day.
                </p>
              )}
            </div>
          )}

          <div
            class={
              calendarView === "month"
                ? "creator-calendar-grid"
                : "creator-calendar-grid creator-calendar-grid-hidden"
            }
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
              const activeHolidayTypes = Array.from(
                new Set(
                  filteredCalendarEntries
                    .filter(
                      (entry) =>
                        entry.holidayType !== null &&
                        entry.date <= isoDate &&
                        entry.endDate >= isoDate
                    )
                    .map((entry) => entry.holidayType)
                )
              ).filter(
                (holidayType): holidayType is "H1" | "H2" | "F" =>
                  holidayType !== null
              );
              const holidayType =
                HOLIDAY_TYPE_ORDER.find((type) =>
                  activeHolidayTypes.includes(type)
                ) ?? null;
              const holidayLabel = activeHolidayTypes.length
                ? ` - Holiday ${activeHolidayTypes.join(", ")}`
                : "";
              const activeEventKinds = Array.from(
                new Set(
                  filteredCalendarEntries
                    .filter(
                      (entry) =>
                        entry.date <= isoDate &&
                        entry.endDate >= isoDate
                    )
                    .map((entry) => entry.kind)
                )
              );
              const dominantKind =
                activeEventKinds.find((kind) => kind === "Holiday") ??
                activeEventKinds.find((kind) => kind === "Deadline") ??
                activeEventKinds[0] ??
                null;
              return (
                <div
                  key={isoDate}
                  class={
                    inMonth
                      ? `creator-calendar-day${getHolidayClass(holidayType)}${dominantKind ? getEventClass(dominantKind) : ""}`
                      : `creator-calendar-day is-outside-month${getHolidayClass(holidayType)}${dominantKind ? getEventClass(dominantKind) : ""}`
                  }
                  role="gridcell"
                  aria-selected={isSelected}
                  onDragOver={(event) => event.preventDefault()}
                  onDrop={(event) => handleCalendarDrop(event, isoDate)}
                >
                  <oj-c-button
                    label={String(date.getDate())}
                    tooltip={`${isoDate}${count ? ` - ${count} events` : ""}${holidayLabel}`}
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
                    <>
                      <oj-c-badge
                        label={String(count)}
                        variant="neutralSubtle"
                        size="sm"
                      />
                      <div class="creator-calendar-event-indicators" aria-hidden="true">
                        {EVENT_KIND_ORDER.filter((kind) =>
                          activeEventKinds.includes(kind)
                        ).map((kind) => (
                          <span
                            key={kind}
                            class={`creator-calendar-event-dot${getEventClass(kind)}`}
                          />
                        ))}
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
          <div class="creator-calendar-legend" aria-label="Event and holiday colors">
            <span><i class="creator-calendar-legend-dot is-event-development"></i>Development</span>
            <span><i class="creator-calendar-legend-dot is-event-code-review"></i>Code Review</span>
            <span><i class="creator-calendar-legend-dot is-event-deployment"></i>Deployment</span>
            <span><i class="creator-calendar-legend-dot is-event-meeting"></i>Meeting</span>
            <span><i class="creator-calendar-legend-dot is-event-planning"></i>Planning</span>
            <span><i class="creator-calendar-legend-dot is-holiday"></i>Holiday</span>
            <span><i class="creator-calendar-legend-dot is-event-deadline"></i>Deadline</span>
          </div>
        </section>

        <section class="oj-panel taskflow-card taskflow-list-panel">
          <div class="oj-flex oj-sm-justify-content-space-between oj-sm-align-items-center creator-section-header">
            <h3 class="oj-typography-heading-xs taskflow-section-title">
              {calendarView === "month"
                ? visibleMonth.toLocaleDateString(undefined, {
                    month: "long",
                    year: "numeric"
                  })
                : calendarView === "week"
                  ? `Week of ${new Date(
                    Number(selectedDate.slice(0, 4)),
                    Number(selectedDate.slice(5, 7)) - 1,
                    Number(selectedDate.slice(8, 10)) -
                      new Date(
                        Number(selectedDate.slice(0, 4)),
                        Number(selectedDate.slice(5, 7)) - 1,
                        Number(selectedDate.slice(8, 10))
                      ).getDay()
                  ).toLocaleDateString(undefined, {
                    month: "short",
                    day: "numeric",
                    year: "numeric"
                  })}`
                  : new Date(
                      Number(selectedDate.slice(0, 4)),
                      Number(selectedDate.slice(5, 7)) - 1,
                      Number(selectedDate.slice(8, 10))
                    ).toLocaleDateString(undefined, {
                      weekday: "short",
                      month: "long",
                      day: "numeric",
                      year: "numeric"
                    })}
            </h3>
            <span class="oj-typography-body-xs oj-text-color-secondary">
              {agendaEvents.length}{" "}
              {agendaEvents.length === 1 ? "event" : "events"}
            </span>
          </div>
          <oj-c-list-view
            aria-label={
              calendarView === "month"
                ? `Schedule for ${visibleMonth.toLocaleDateString(undefined, {
                    month: "long",
                    year: "numeric"
                  })}`
                : calendarView === "week"
                  ? `Schedule for week of ${selectedDate}`
                  : `Schedule for ${selectedDate}`
            }
            data={eventsDP}
            selectionMode="none"
            gridlines={{ item: "visible", top: "hidden", bottom: "hidden" }}
          >
            <template
              slot="itemTemplate"
              render={(
                ctx: CListViewElement.ItemTemplateContext<string, CalendarEntry>
              ) => (
                <oj-c-list-item-layout
                  draggable={ctx.data.sourceScheduleId !== null}
                  onDragStart={(event) =>
                    handleCalendarDragStart(
                      event as unknown as DragEvent,
                      ctx.data.sourceScheduleId
                    )
                  }
                >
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
                    label={
                      ctx.data.kind === "Holiday" && ctx.data.holidayType
                        ? `Holiday · ${ctx.data.holidayType}`
                        : ctx.data.kind
                    }
                    variant={
                      getBadgeVariant(
                        ctx.data.kind,
                        ctx.data.holidayType,
                        ctx.data.completed
                      )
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
                    {calendarView === "month"
                      ? "No events scheduled this month."
                      : calendarView === "week"
                        ? "No events scheduled this week."
                        : "No events scheduled for this day."}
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
