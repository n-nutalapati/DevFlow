/**
 * @license
 * Copyright (c) 2014, 2026, Oracle and/or its affiliates.
 * Licensed under The Universal Permissive License (UPL), Version 1.0
 * as shown at https://oss.oracle.com/licenses/upl/
 * @ignore
 */

export type StudioTab =
  | "dashboard"
  | "ideas"
  | "projects"
  | "schedule"
  | "calendar"
  | "notes"
  | "bookmarks"
  | "learnings"
  | "goals"
  | "tasks";

export type LearningStatus = "planned" | "in-progress" | "completed";

export type LearningPlan = {
  id: string;
  title: string;
  description: string;
  status: LearningStatus;
  progress: number;
  notes: string;
  createdAt: string;
  updatedAt: string;
};

export type AnnualGoal = {
  id: string;
  year: number;
  serialNumber: string;
  title: string;
  indicators: string[];
  progress: number;
  createdAt: string;
  updatedAt: string;
};

export type LinkedEntityType =
  | "idea"
  | "script"
  | "project"
  | "schedule"
  | "note";

export type LinkedEntity = {
  type: LinkedEntityType;
  id: string;
  label: string;
};

export type IdeaCategory =
  | "Video"
  | "Short / Reel"
  | "Podcast"
  | "Article"
  | "Series";

export type IdeaStatus =
  | "spark"
  | "researching"
  | "ready"
  | "scripted"
  | "production"
  | "review"
  | "scheduled"
  | "published"
  | "archived";

export type Idea = {
  id: string;
  title: string;
  hook: string;
  notes: string;
  category: IdeaCategory;
  status: IdeaStatus;
  tags: string[];
  linkedProjectId: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ScriptFormat =
  | "YouTube Video"
  | "Short / Reel"
  | "Podcast"
  | "Short Film"
  | "Skit";

export type DialogueLine = {
  id: string;
  speaker: string;
  direction: string;
  line: string;
};

export type ScriptScene = {
  id: string;
  title: string;
  location: string;
  scenario: string;
  dialogues: DialogueLine[];
};

export type Script = {
  id: string;
  title: string;
  format: ScriptFormat;
  summary: string;
  characters: string[];
  scenes: ScriptScene[];
  linkedProjectId: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ScheduleEventType =
  | "Development"
  | "Code Review"
  | "Deployment"
  | "Meeting"
  | "Planning"
  | "Holiday"
  | "Shoot"
  | "Edit"
  | "Publish"
  | "Brainstorm";

export type ScheduleRecurrence = "none" | "daily" | "weekly" | "monthly";

export type ScheduleEvent = {
  id: string;
  title: string;
  date: string;
  endDate?: string;
  time: string;
  type: ScheduleEventType;
  reminderEnabled: boolean;
  reminderMinutesBefore: number;
  notes: string;
  completed: boolean;
  linkedProjectId: string | null;
  recurrence?: ScheduleRecurrence;
  recurrenceUntil?: string;
};

export type ProjectStatus = "ongoing" | "future" | "completed";

export type Project = {
  id: string;
  name: string;
  description: string;
  status: ProjectStatus;
  assignee: string;
  targetDate: string | null;
  deliverables: string;
  createdAt: string;
  updatedAt: string;
};

export type CreatorNote = {
  id: string;
  title: string;
  content: string;
  tags: string[];
  linkedEntity: LinkedEntity | null;
  createdAt: string;
  updatedAt: string;
};

export type ReferenceKind =
  | "Article"
  | "Video"
  | "Podcast"
  | "Website"
  | "Other";

export type CreatorReference = {
  id: string;
  title: string;
  url: string;
  kind: ReferenceKind;
  notes: string;
  linkedEntity: LinkedEntity | null;
  createdAt: string;
};

export type BookmarkLink = {
  id: string;
  title: string;
  url: string;
};

export type BookmarkGroup = {
  id: string;
  name: string;
  links: BookmarkLink[];
};

export type ContentPlatform =
  | "YouTube"
  | "Instagram"
  | "TikTok"
  | "Podcast"
  | "Blog"
  | "Other";

export type PublicationRecord = {
  id: string;
  title: string;
  platform: ContentPlatform;
  publishedAt: string;
  views: number;
  likes: number;
  comments: number;
  shares: number;
  notes: string;
  linkedEntity: LinkedEntity | null;
  createdAt: string;
};

export type ExportFormat = "txt" | "doc" | "ics";

export type ExportScope =
  | { kind: "all" }
  | { kind: "ideas" }
  | { kind: "schedule" }
  | { kind: "holidays" }
  | { kind: "projects" }
  | { kind: "notes" }
  | { kind: "references" }
  | { kind: "performance" }
  | { kind: "script"; scriptId: string }
  | { kind: "idea"; ideaId: string }
  | { kind: "project"; projectId: string };
