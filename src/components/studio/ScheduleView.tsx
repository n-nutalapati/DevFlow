/**
 * @license
 * Copyright (c) 2014, 2026, Oracle and/or its affiliates.
 * Licensed under The Universal Permissive License (UPL), Version 1.0
 * as shown at https://oss.oracle.com/licenses/upl/
 * @ignore
 */
import { h } from "preact";
import { useMemo, useRef, useState } from "preact/hooks";
import ArrayDataProvider = require("ojs/ojarraydataprovider");
import "oj-c/badge";
import "oj-c/button";
import "oj-c/buttonset-single";
import "oj-c/checkbox";
import "oj-c/dialog";
import "oj-c/form-layout";
import "oj-c/input-date-picker";
import "oj-c/input-search";
import "oj-c/input-text";
import "oj-c/input-time-mask";
import "oj-c/list-item-layout";
import "oj-c/list-view";
import "oj-c/message-banner";
import "oj-c/select-single";
import "oj-c/switch";
import "oj-c/text-area";
import type { CListViewElement } from "oj-c/list-view";
import { getLocalTodayIso } from "../content/useTodos";
import { formatIsoTime, formatScheduleEventDate } from "./storage";
import {
  NO_PROJECT_KEY,
  RECURRENCE_DP,
  RECURRENCE_OPTIONS,
  REMINDER_LEAD_DP,
  REMINDER_LEAD_OPTIONS,
  SCHEDULE_TYPE_DP,
  createProjectSelectDP,
  optionLabel,
  type StudioOption
} from "./studioOptions";
import { EVENT_TEMPLATE_DP, EVENT_TEMPLATE_NOTES } from "./templates";
import { parseHolidayWorkbook } from "./holidayImport";
import type {
  ExportScope,
  Project,
  ScheduleEvent,
  ScheduleEventType,
  ScheduleRecurrence
} from "./types";

type Props = Readonly<{
  schedule: ScheduleEvent[];
  projects: Project[];
  onAdd: (payload: Omit<ScheduleEvent, "id">) => void;
  onAddMany: (payloads: Omit<ScheduleEvent, "id">[]) => number;
  onUpdate: (
    id: string,
    patch: Partial<Omit<ScheduleEvent, "id">>
  ) => void;
  onRemove: (id: string) => void;
  onExport: (scope: ExportScope) => void;
}>;

type ScheduleFilter = "all" | "upcoming" | "reminders" | "completed";

type BannerMessage = {
  id: string;
  severity: "warning" | "info";
  summary: string;
  detail: string;
};

type HolidayImportMessage = {
  role: "status" | "alert";
  text: string;
};

export function ScheduleView({
  schedule,
  projects,
  onAdd,
  onAddMany,
  onUpdate,
  onRemove,
  onExport
}: Props) {
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [date, setDate] = useState<string>(getLocalTodayIso());
  const [endDate, setEndDate] = useState<string>(getLocalTodayIso());
  const [time, setTime] = useState<string>("T10:00");
  const [type, setType] = useState<ScheduleEventType>("Development");
  const [reminderEnabled, setReminderEnabled] = useState(true);
  const [reminderLead, setReminderLead] = useState("30");
  const [linkedProjectKey, setLinkedProjectKey] = useState(NO_PROJECT_KEY);
  const [notes, setNotes] = useState("");
  const [recurrence, setRecurrence] = useState<ScheduleRecurrence>("none");
  const [recurrenceUntil, setRecurrenceUntil] = useState("");
  const [eventTemplateKey, setEventTemplateKey] = useState("blank");
  const holidayFileInput = useRef<HTMLInputElement>(null);
  const [importingHolidays, setImportingHolidays] = useState(false);
  const [holidayImportMessage, setHolidayImportMessage] =
    useState<HolidayImportMessage | null>(null);

  const [filter, setFilter] = useState<ScheduleFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [dismissedBanner, setDismissedBanner] = useState(false);

  const [editing, setEditing] = useState<ScheduleEvent | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDate, setEditDate] = useState<string>(getLocalTodayIso());
  const [editEndDate, setEditEndDate] = useState<string>(getLocalTodayIso());
  const [editTime, setEditTime] = useState("T10:00");
  const [editType, setEditType] = useState<ScheduleEventType>("Development");
  const [editReminder, setEditReminder] = useState(true);
  const [editLead, setEditLead] = useState("30");
  const [editProjectKey, setEditProjectKey] = useState(NO_PROJECT_KEY);
  const [editNotes, setEditNotes] = useState("");
  const [editRecurrence, setEditRecurrence] = useState<ScheduleRecurrence>("none");
  const [editRecurrenceUntil, setEditRecurrenceUntil] = useState("");

  const today = getLocalTodayIso();

  const projectSelectDP = useMemo(
    () => createProjectSelectDP(projects),
    [projects]
  );

  const projectMap = useMemo(
    () => new Map(projects.map((p) => [p.id, p.name])),
    [projects]
  );

  const dueRemindersToday = useMemo(
    () =>
      schedule.filter(
        (e) => !e.completed && e.reminderEnabled && e.date <= today
      ),
    [schedule, today]
  );

  const bannerMessages = useMemo<BannerMessage[]>(() => {
    if (dismissedBanner || dueRemindersToday.length === 0) return [];
    return [
      {
        id: "due-reminders",
        severity: "warning",
        summary: `${dueRemindersToday.length} ${
          dueRemindersToday.length === 1 ? "reminder" : "reminders"
        } active for today or earlier`,
        detail: dueRemindersToday
          .map((r) => `${r.title} (${r.date} ${formatIsoTime(r.time)})`)
          .join(" • ")
      }
    ];
  }, [dismissedBanner, dueRemindersToday]);

  const bannerDP = useMemo(
    () =>
      new ArrayDataProvider<string, BannerMessage>(bannerMessages, {
        keyAttributes: "id"
      }),
    [bannerMessages]
  );

  const handleAdd = () => {
    if (!title.trim() || !date || !endDate || endDate < date) return;
    onAdd({
      title: title.trim(),
      date,
      endDate,
      time: time || "T09:00",
      type,
      reminderEnabled,
      reminderMinutesBefore: Number(reminderLead) || 30,
      notes: notes.trim(),
      completed: false,
      recurrence,
      recurrenceUntil: recurrence === "none" ? undefined : recurrenceUntil || undefined,
      linkedProjectId:
        linkedProjectKey === NO_PROJECT_KEY ? null : linkedProjectKey
    });
    setTitle("");
    setDate(getLocalTodayIso());
    setEndDate(getLocalTodayIso());
    setTime("T10:00");
    setType("Development");
    setReminderEnabled(true);
    setReminderLead("30");
    setLinkedProjectKey(NO_PROJECT_KEY);
    setNotes("");
    setRecurrence("none");
    setRecurrenceUntil("");
    setEventTemplateKey("blank");
    setDismissedBanner(false);
    setCreateDialogOpen(false);
  };

  const openCreate = () => {
    setTitle("");
    setDate(getLocalTodayIso());
    setEndDate(getLocalTodayIso());
    setTime("T10:00");
    setType("Development");
    setReminderEnabled(true);
    setReminderLead("30");
    setLinkedProjectKey(NO_PROJECT_KEY);
    setNotes("");
    setRecurrence("none");
    setRecurrenceUntil("");
    setEventTemplateKey("blank");
    setCreateDialogOpen(true);
  };

  const closeCreate = () => {
    setCreateDialogOpen(false);
    setTitle("");
    setDate(getLocalTodayIso());
    setEndDate(getLocalTodayIso());
    setTime("T10:00");
    setType("Development");
    setReminderEnabled(true);
    setReminderLead("30");
    setLinkedProjectKey(NO_PROJECT_KEY);
    setNotes("");
    setRecurrence("none");
    setRecurrenceUntil("");
    setEventTemplateKey("blank");
  };

  const openEdit = (ev: ScheduleEvent) => {
    setEditing(ev);
    setEditTitle(ev.title);
    setEditDate(ev.date);
    setEditEndDate(ev.endDate ?? ev.date);
    setEditTime(ev.time || "T10:00");
    setEditType(ev.type);
    setEditReminder(ev.reminderEnabled);
    setEditLead(String(ev.reminderMinutesBefore));
    setEditProjectKey(ev.linkedProjectId ?? NO_PROJECT_KEY);
    setEditNotes(ev.notes);
    setEditRecurrence(ev.recurrence ?? "none");
    setEditRecurrenceUntil(ev.recurrenceUntil ?? "");
  };

  const handleSaveEdit = () => {
    if (
      !editing ||
      !editTitle.trim() ||
      !editDate ||
      !editEndDate ||
      editEndDate < editDate
    ) {
      return;
    }
    onUpdate(editing.id, {
      title: editTitle.trim(),
      date: editDate,
      endDate: editEndDate,
      time: editTime || "T09:00",
      type: editType,
      reminderEnabled: editReminder,
      reminderMinutesBefore: Number(editLead) || 30,
      linkedProjectId:
        editProjectKey === NO_PROJECT_KEY ? null : editProjectKey,
      notes: editNotes.trim(),
      recurrence: editRecurrence,
      recurrenceUntil:
        editRecurrence === "none" ? undefined : editRecurrenceUntil || undefined
    });
    setEditing(null);
  };

  const handleHolidayUpload = async (file: File) => {
    setImportingHolidays(true);
    setHolidayImportMessage(null);
    try {
      if (!file.name.toLowerCase().endsWith(".xlsx")) {
        throw new Error("Please choose an .xlsx file.");
      }

      const result = await parseHolidayWorkbook(await file.arrayBuffer());
      const signature = (
        event: Pick<ScheduleEvent, "date" | "title" | "notes">
      ) => {
        const holidayType =
          /^Holiday type: ([A-Z0-9]+)/.exec(event.notes)?.[1] ?? "";
        return `${event.date}|${event.title.trim().toLocaleLowerCase()}|${holidayType}`;
      };
      const knownHolidays = new Set(
        schedule
          .filter((event) => event.type === "Holiday")
          .map(signature)
      );
      const newEvents = result.events.filter((event) => {
        const key = signature(event);
        if (knownHolidays.has(key)) return false;
        knownHolidays.add(key);
        return true;
      });
      const addedCount = onAddMany(newEvents);
      const duplicateCount = result.events.length - newEvents.length;
      const summaryParts: string[] = [];

      if (addedCount > 0) {
        summaryParts.push(
          `Imported ${addedCount} holiday ${addedCount === 1 ? "event" : "events"}.`
        );
      }
      if (duplicateCount > 0) {
        summaryParts.push(
          `Skipped ${duplicateCount} duplicate ${duplicateCount === 1 ? "row" : "rows"}.`
        );
      }
      if (result.issues.length > 0) {
        const issueDetails = result.issues.slice(0, 5).join(" ");
        const remainingIssues =
          result.issues.length > 5
            ? ` ${result.issues.length - 5} more invalid row(s) were skipped.`
            : "";
        summaryParts.push(
          `Skipped ${result.issues.length} invalid row(s): ${issueDetails}${remainingIssues}`
        );
      }
      if (summaryParts.length === 0) {
        summaryParts.push("No holiday rows found in the first worksheet.");
      }
      setHolidayImportMessage({
        role: result.issues.length > 0 ? "alert" : "status",
        text: summaryParts.join(" ")
      });
    } catch (error) {
      setHolidayImportMessage({
        role: "alert",
        text:
          error instanceof Error
            ? `Could not import holidays: ${error.message}`
            : "Could not import holidays from this workbook."
      });
    } finally {
      setImportingHolidays(false);
    }
  };

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return schedule
      .filter((ev) => {
        if (filter === "upcoming" && ev.completed) return false;
        if (filter === "completed" && !ev.completed) return false;
        if (filter === "reminders" && (!ev.reminderEnabled || ev.completed)) {
          return false;
        }
        if (!q) return true;
        return (
          ev.title.toLowerCase().includes(q) ||
          ev.notes.toLowerCase().includes(q) ||
          ev.type.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        return `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`);
      });
  }, [schedule, filter, searchQuery]);

  const scheduleDP = useMemo(
    () =>
      new ArrayDataProvider<string, ScheduleEvent>(filteredEvents, {
        keyAttributes: "id"
      }),
    [filteredEvents]
  );

  const filterItems = useMemo(
    () => [
      { value: "all", label: `All (${schedule.length})` },
      {
        value: "upcoming",
        label: `Upcoming (${schedule.filter((e) => !e.completed).length})`
      },
      {
        value: "reminders",
        label: `Reminders (${
          schedule.filter((e) => e.reminderEnabled && !e.completed).length
        })`
      },
      {
        value: "completed",
        label: `Done (${schedule.filter((e) => e.completed).length})`
      }
    ],
    [schedule]
  );

  return (
    <div class="creator-stack">
      {bannerMessages.length > 0 && (
        <oj-c-message-banner
          data={bannerDP}
          type="section"
          onojClose={() => setDismissedBanner(true)}
        />
      )}

      <section
        class="oj-panel taskflow-card"
        aria-label="Add schedule event or reminder"
      >
        <div class="oj-flex oj-sm-justify-content-space-between oj-sm-align-items-center creator-section-header">
          <div>
            <h2 class="oj-typography-heading-sm taskflow-section-title">
              Schedule & Reminders
            </h2>
            <p class="oj-typography-body-xs oj-text-color-secondary taskflow-summary-subtitle">
              Plan development work, code reviews, deployments, and meetings.
            </p>
          </div>
          <oj-c-button
            label="Add Event"
            chroming="callToAction"
            size="sm"
            onojAction={openCreate}
          />
          <input
            ref={holidayFileInput}
            type="file"
            accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            aria-label="Choose holiday workbook"
            hidden={true}
            onChange={(event) => {
              const file = event.currentTarget.files?.[0];
              event.currentTarget.value = "";
              if (file) void handleHolidayUpload(file);
            }}
          />
          <oj-c-button
            label={importingHolidays ? "Importing..." : "Import Holidays"}
            chroming="outlined"
            size="sm"
            disabled={importingHolidays}
            onojAction={() => holidayFileInput.current?.click()}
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
        <p class="oj-typography-body-xs oj-text-color-secondary taskflow-summary-subtitle">
          Import an .xlsx file with Date, Weekday, Holiday list, and Holiday type columns.
        </p>
        {holidayImportMessage && (
          <p role={holidayImportMessage.role} class="oj-typography-body-sm">
            {holidayImportMessage.text}
          </p>
        )}
      </section>

      <section class="oj-panel taskflow-card creator-toolbar">
        <div class="oj-flex oj-sm-justify-content-space-between oj-sm-align-items-center taskflow-toolbar-row">
          <div class="taskflow-search">
            <oj-c-input-search
              aria-label="Search schedule"
              placeholder="Search events or notes..."
              value={searchQuery}
              onrawValueChanged={(e) => setSearchQuery(e.detail.value ?? "")}
              onvalueChanged={(e) => setSearchQuery(e.detail.value ?? "")}
            />
          </div>
          <oj-c-buttonset-single
            aria-label="Filter schedule events"
            chroming="outlined"
            size="sm"
            items={filterItems}
            value={filter}
            onvalueChanged={(e) => {
              if (e.detail.value) setFilter(e.detail.value as ScheduleFilter);
            }}
          />
        </div>
      </section>

      <section class="oj-panel taskflow-card taskflow-list-panel">
        <oj-c-list-view
          aria-label="Schedule events list"
          data={scheduleDP}
          selectionMode="none"
          gridlines={{ item: "visible", top: "hidden", bottom: "hidden" }}
        >
          <template
            slot="itemTemplate"
            render={(
              ctx: CListViewElement.ItemTemplateContext<string, ScheduleEvent>
            ) => {
              const ev = ctx.data;
              const projName = ev.linkedProjectId
                ? projectMap.get(ev.linkedProjectId)
                : null;
              return (
                <oj-c-list-item-layout>
                  <div slot="leading">
                    <oj-c-checkbox
                      value={ev.completed}
                      onvalueChanged={(e) => {
                        const next = Boolean(e.detail.value);
                        if (next !== ev.completed) {
                          onUpdate(ev.id, { completed: next });
                        }
                      }}
                    >
                      <span class="oj-helper-hidden-accessible">
                        {`Mark "${ev.title}" completed`}
                      </span>
                    </oj-c-checkbox>
                  </div>
                  <span
                    class={
                      ev.completed
                        ? "oj-typography-body-md taskflow-item-title is-done"
                        : "oj-typography-body-md oj-text-color-primary taskflow-item-title"
                    }
                  >
                    {ev.title}
                  </span>
                  <span
                    slot="secondary"
                    class="oj-typography-body-xs oj-text-color-secondary"
                  >
                    {[
                      `${formatScheduleEventDate(ev)}${ev.time ? ` • ${formatIsoTime(ev.time)}` : ""}`,
                      projName ? `Project: ${projName}` : "",
                      ev.notes
                    ]
                      .filter(Boolean)
                      .join(" — ")}
                  </span>
                  <div slot="trailing" class="oj-flex creator-item-badges">
                    <oj-c-badge label={ev.type} variant="infoSubtle" size="sm" />
                    {ev.reminderEnabled && (
                      <oj-c-badge
                        label={optionLabel(
                          REMINDER_LEAD_OPTIONS,
                          String(ev.reminderMinutesBefore)
                        )}
                        variant="warningSubtle"
                        size="sm"
                      />
                    )}
                  </div>
                  <div slot="action" class="oj-flex creator-item-actions">
                    <oj-c-button
                      label="Edit"
                      chroming="borderless"
                      size="sm"
                      onojAction={() => openEdit(ev)}
                    />
                    <oj-c-button
                      label="Delete"
                      chroming="borderless"
                      size="sm"
                      onojAction={() => onRemove(ev.id)}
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
                  No events match the current filter.
                </p>
              </div>
            )}
          />
        </oj-c-list-view>
      </section>

      <oj-c-dialog
        opened={createDialogOpen}
        dialogTitle="Add Schedule Event"
        cancelBehavior="icon"
        modality="modal"
        width="560px"
        maxWidth="94vw"
        onojClose={closeCreate}
      >
        <div slot="body">
          <div class="creator-form-grid">
            <div class="creator-span-2">
              <oj-c-input-text
                labelHint="Event / Reminder title"
                required={true}
                placeholder="e.g. Review API changes or deploy release"
                clearIcon="conditional"
                value={title}
                onrawValueChanged={(e) => setTitle(e.detail.value ?? "")}
                onvalueChanged={(e) => setTitle(e.detail.value ?? "")}
              />
            </div>
            <oj-c-input-date-picker
              labelHint="From"
              value={date}
              onvalueChanged={(e) => {
                const nextDate = e.detail.value ?? getLocalTodayIso();
                setDate(nextDate);
                if (endDate < nextDate) setEndDate(nextDate);
              }}
            />
            <oj-c-input-date-picker
              labelHint="To"
              value={endDate}
              onvalueChanged={(e) =>
                setEndDate(e.detail.value ?? getLocalTodayIso())
              }
            />
            {endDate < date && (
              <p class="oj-text-color-danger creator-span-full" role="alert">
                The To date must be on or after the From date.
              </p>
            )}
            <oj-c-input-time-mask
              labelHint="Time"
              granularity="minute"
              value={time}
              onvalueChanged={(e) => setTime(e.detail.value ?? "T09:00")}
            />
            <oj-c-select-single
              labelHint="Event type"
              data={SCHEDULE_TYPE_DP}
              itemText={(ctx) =>
                (ctx.data as StudioOption<ScheduleEventType>).label
              }
              value={type}
              onvalueChanged={(e) =>
                setType(
                  (e.detail.value as ScheduleEventType) ?? "Development"
                )
              }
            />
            <oj-c-select-single
              labelHint="Repeat"
              data={RECURRENCE_DP}
              itemText={(ctx) =>
                (ctx.data as StudioOption).label
              }
              value={recurrence}
              onvalueChanged={(e) =>
                setRecurrence(
                  (e.detail.value as ScheduleRecurrence) ?? "none"
                )
              }
            />
            {recurrence !== "none" && (
              <oj-c-input-date-picker
                labelHint="Repeat until"
                value={recurrenceUntil}
                onvalueChanged={(e) =>
                  setRecurrenceUntil(e.detail.value ?? "")
                }
              />
            )}
            <oj-c-select-single
              labelHint="Linked project"
              data={projectSelectDP}
              itemText={(ctx) => (ctx.data as StudioOption).label}
              value={linkedProjectKey}
              onvalueChanged={(e) =>
                setLinkedProjectKey((e.detail.value as string) ?? NO_PROJECT_KEY)
              }
            />
            <div class="oj-flex oj-sm-align-items-center creator-reminder-toggle">
              <oj-c-switch
                labelHint="Reminder"
                value={reminderEnabled}
                onvalueChanged={(e) =>
                  setReminderEnabled(Boolean(e.detail.value))
                }
              />
            </div>
            <oj-c-select-single
              labelHint="Notify"
              disabled={!reminderEnabled}
              data={REMINDER_LEAD_DP}
              itemText={(ctx) => (ctx.data as StudioOption).label}
              value={reminderLead}
              onvalueChanged={(e) =>
                setReminderLead((e.detail.value as string) ?? "30")
              }
            />
            <div class="creator-span-full">
              <oj-c-select-single
                labelHint="Checklist template"
                data={EVENT_TEMPLATE_DP}
                itemText={(ctx) => ctx.data.label}
                value={eventTemplateKey}
                onvalueChanged={(e) => {
                  const key = (e.detail.value as string) ?? "blank";
                  setEventTemplateKey(key);
                  setNotes(EVENT_TEMPLATE_NOTES[key] ?? "");
                  if (key === "development") setType("Development");
                  if (key === "review") setType("Code Review");
                  if (key === "deployment") setType("Deployment");
                }}
              />
              <oj-c-text-area
                labelHint="Notes / Checklist"
                rows={3}
                placeholder="Add technical context, links, or a checklist..."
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
            onojAction={closeCreate}
          />
          <oj-c-button
            label="Add Event"
            chroming="callToAction"
            disabled={!title.trim() || !date || !endDate || endDate < date}
            onojAction={handleAdd}
          />
        </div>
      </oj-c-dialog>

      <oj-c-dialog
        opened={editing !== null}
        dialogTitle="Edit Scheduled Event"
        cancelBehavior="icon"
        modality="modal"
        width="500px"
        maxWidth="94vw"
        onojClose={() => setEditing(null)}
      >
        <div slot="body">
          <oj-c-form-layout maxColumns={1} direction="column">
            <oj-c-input-text
              labelHint="Event title"
              labelEdge="top"
              required={true}
              value={editTitle}
              onrawValueChanged={(e) => setEditTitle(e.detail.value ?? "")}
              onvalueChanged={(e) => setEditTitle(e.detail.value ?? "")}
            />
            <oj-c-input-date-picker
              labelHint="From"
              labelEdge="top"
              value={editDate}
              onvalueChanged={(e) => {
                const nextDate = e.detail.value ?? getLocalTodayIso();
                setEditDate(nextDate);
                if (editEndDate < nextDate) setEditEndDate(nextDate);
              }}
            />
            <oj-c-input-date-picker
              labelHint="To"
              labelEdge="top"
              value={editEndDate}
              onvalueChanged={(e) =>
                setEditEndDate(e.detail.value ?? getLocalTodayIso())
              }
            />
            {editEndDate < editDate && (
              <p class="oj-text-color-danger" role="alert">
                The To date must be on or after the From date.
              </p>
            )}
            <oj-c-input-time-mask
              labelHint="Time"
              labelEdge="top"
              granularity="minute"
              value={editTime}
              onvalueChanged={(e) => setEditTime(e.detail.value ?? "T09:00")}
            />
            <oj-c-select-single
              labelHint="Event type"
              labelEdge="top"
              data={SCHEDULE_TYPE_DP}
              itemText={(ctx) =>
                (ctx.data as StudioOption<ScheduleEventType>).label
              }
              value={editType}
              onvalueChanged={(e) =>
                setEditType(
                  (e.detail.value as ScheduleEventType) ?? "Development"
                )
              }
            />
            <oj-c-select-single
              labelHint="Repeat"
              labelEdge="top"
              data={RECURRENCE_DP}
              itemText={(ctx) =>
                (ctx.data as StudioOption).label
              }
              value={editRecurrence}
              onvalueChanged={(e) =>
                setEditRecurrence(
                  (e.detail.value as ScheduleRecurrence) ?? "none"
                )
              }
            />
            {editRecurrence !== "none" && (
              <oj-c-input-date-picker
                labelHint="Repeat until"
                labelEdge="top"
                value={editRecurrenceUntil}
                onvalueChanged={(e) =>
                  setEditRecurrenceUntil(e.detail.value ?? "")
                }
              />
            )}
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
            <oj-c-switch
              labelHint="Enable reminder"
              labelEdge="top"
              value={editReminder}
              onvalueChanged={(e) => setEditReminder(Boolean(e.detail.value))}
            />
            <oj-c-select-single
              labelHint="Notify"
              labelEdge="top"
              disabled={!editReminder}
              data={REMINDER_LEAD_DP}
              itemText={(ctx) => (ctx.data as StudioOption).label}
              value={editLead}
              onvalueChanged={(e) =>
                setEditLead((e.detail.value as string) ?? "30")
              }
            />
            <oj-c-text-area
              labelHint="Notes"
              labelEdge="top"
              rows={3}
              value={editNotes}
              onrawValueChanged={(e) => setEditNotes(e.detail.value ?? "")}
              onvalueChanged={(e) => setEditNotes(e.detail.value ?? "")}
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
            label="Save Event"
            chroming="callToAction"
            disabled={
              !editTitle.trim() ||
              !editDate ||
              !editEndDate ||
              editEndDate < editDate
            }
            onojAction={handleSaveEdit}
          />
        </div>
      </oj-c-dialog>
    </div>
  );
}
