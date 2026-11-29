/**
 * @license
 * Copyright (c) 2014, 2026, Oracle and/or its affiliates.
 * Licensed under The Universal Permissive License (UPL), Version 1.0
 * as shown at https://oss.oracle.com/licenses/upl/
 * @ignore
 */
import ArrayDataProvider = require("ojs/ojarraydataprovider");
import type {
  IdeaCategory,
  IdeaStatus,
  Project,
  ProjectStatus,
  ScheduleEventType,
  ScriptFormat
} from "./types";

export type StudioOption<V extends string = string> = {
  value: V;
  label: string;
};

export const NO_PROJECT_KEY = "__none__";

export const IDEA_CATEGORIES: StudioOption<IdeaCategory>[] = [
  { value: "Video", label: "Video" },
  { value: "Short / Reel", label: "Short / Reel" },
  { value: "Podcast", label: "Podcast" },
  { value: "Article", label: "Article" },
  { value: "Series", label: "Series" }
];

export const IDEA_STATUSES: StudioOption<IdeaStatus>[] = [
  { value: "spark", label: "Spark" },
  { value: "researching", label: "Researching" },
  { value: "ready", label: "Ready" },
  { value: "scripted", label: "Scripted" },
  { value: "production", label: "In Production" },
  { value: "review", label: "In Review" },
  { value: "scheduled", label: "Scheduled" },
  { value: "published", label: "Published" },
  { value: "archived", label: "Archived" }
];

export const SCRIPT_FORMATS: StudioOption<ScriptFormat>[] = [
  { value: "YouTube Video", label: "YouTube Video" },
  { value: "Short / Reel", label: "Short / Reel" },
  { value: "Podcast", label: "Podcast" },
  { value: "Short Film", label: "Short Film" },
  { value: "Skit", label: "Skit" }
];

export const SCHEDULE_TYPES: StudioOption<ScheduleEventType>[] = [
  { value: "Shoot", label: "Shoot" },
  { value: "Edit", label: "Edit" },
  { value: "Publish", label: "Publish" },
  { value: "Meeting", label: "Meeting" },
  { value: "Brainstorm", label: "Brainstorm" }
];

export const REMINDER_LEAD_OPTIONS: StudioOption[] = [
  { value: "0", label: "At event time" },
  { value: "15", label: "15 minutes before" },
  { value: "30", label: "30 minutes before" },
  { value: "60", label: "1 hour before" },
  { value: "1440", label: "1 day before" }
];

export const PROJECT_STATUSES: StudioOption<ProjectStatus>[] = [
  { value: "ongoing", label: "Ongoing" },
  { value: "future", label: "Future" },
  { value: "completed", label: "Completed" }
];

export const IDEA_CATEGORY_DP = new ArrayDataProvider<
  IdeaCategory,
  StudioOption<IdeaCategory>
>(IDEA_CATEGORIES, { keyAttributes: "value" });

export const IDEA_STATUS_DP = new ArrayDataProvider<
  IdeaStatus,
  StudioOption<IdeaStatus>
>(IDEA_STATUSES, { keyAttributes: "value" });

export const SCRIPT_FORMAT_DP = new ArrayDataProvider<
  ScriptFormat,
  StudioOption<ScriptFormat>
>(SCRIPT_FORMATS, { keyAttributes: "value" });

export const SCHEDULE_TYPE_DP = new ArrayDataProvider<
  ScheduleEventType,
  StudioOption<ScheduleEventType>
>(SCHEDULE_TYPES, { keyAttributes: "value" });

export const REMINDER_LEAD_DP = new ArrayDataProvider<string, StudioOption>(
  REMINDER_LEAD_OPTIONS,
  { keyAttributes: "value" }
);

export const PROJECT_STATUS_DP = new ArrayDataProvider<
  ProjectStatus,
  StudioOption<ProjectStatus>
>(PROJECT_STATUSES, { keyAttributes: "value" });

export function createProjectSelectDP(projects: Project[]) {
  const options: StudioOption[] = [
    { value: NO_PROJECT_KEY, label: "No linked project" },
    ...projects.map((p) => ({ value: p.id, label: p.name }))
  ];
  return new ArrayDataProvider<string, StudioOption>(options, {
    keyAttributes: "value"
  });
}

export function optionLabel(
  options: readonly StudioOption[],
  value: string
): string {
  return options.find((o) => o.value === value)?.label ?? value;
}
