/**
 * @license
 * Copyright (c) 2014, 2026, Oracle and/or its affiliates.
 * Licensed under The Universal Permissive License (UPL), Version 1.0
 * as shown at https://oss.oracle.com/licenses/upl/
 * @ignore
 */
import { getStoredItem, setStoredItem } from "../fileStorage";
import type {
  CreatorNote,
  CreatorReference,
  BookmarkGroup,
  BookmarkLink,
  Idea,
  AnnualGoal,
  LearningPlan,
  Project,
  PublicationRecord,
  ScheduleEvent,
  Script
} from "./types";

export const STORAGE_KEYS = {
  ideas: "creatorflow.ideas.v1",
  scripts: "creatorflow.scripts.v1",
  schedule: "creatorflow.schedule.v1",
  projects: "creatorflow.projects.v1",
  notes: "creatorflow.notes.v1",
  references: "creatorflow.references.v1",
  publications: "creatorflow.publications.v1",
  bookmarks: "devflow.bookmarks.v1",
  learnings: "devflow.learnings.v1",
  annualGoals: "devflow.annual-goals.v1"
} as const;

export function createStudioId(prefix = "cf"): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 7)}`;
}

export function loadJsonArray<T>(
  key: string,
  guard: (item: unknown) => item is T
): T[] {
  try {
    const raw = getStoredItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      console.error(`Ignoring invalid stored studio data for "${key}": expected an array.`);
      return [];
    }
    const validItems = parsed.filter(guard);
    if (validItems.length !== parsed.length) {
      console.error(
        `Ignored ${parsed.length - validItems.length} invalid stored item(s) for "${key}".`
      );
    }
    return validItems;
  } catch (error) {
    console.error(`Failed to load stored studio data for "${key}".`, error);
    return [];
  }
}

export function saveJson(key: string, value: unknown): void {
  try {
    setStoredItem(key, JSON.stringify(value));
  } catch (error) {
    console.error(`Failed to save studio data for "${key}".`, error);
  }
}

export function isIdea(item: unknown): item is Idea {
  if (!item || typeof item !== "object") return false;
  const candidate = item as Record<string, unknown>;
  return (
    typeof candidate.id === "string" &&
    typeof candidate.title === "string" &&
    typeof candidate.status === "string"
  );
}

export function isScript(item: unknown): item is Script {
  if (!item || typeof item !== "object") return false;
  const candidate = item as Record<string, unknown>;
  return (
    typeof candidate.id === "string" &&
    typeof candidate.title === "string" &&
    Array.isArray(candidate.scenes)
  );
}

export function isScheduleEvent(item: unknown): item is ScheduleEvent {
  if (!item || typeof item !== "object") return false;
  const candidate = item as Record<string, unknown>;
  return (
    typeof candidate.id === "string" &&
    typeof candidate.title === "string" &&
    typeof candidate.date === "string" &&
    (candidate.endDate === undefined ||
      typeof candidate.endDate === "string") &&
    (candidate.recurrence === undefined ||
      ["none", "daily", "weekly", "monthly"].includes(
        String(candidate.recurrence)
      )) &&
    (candidate.recurrenceUntil === undefined ||
      typeof candidate.recurrenceUntil === "string")
  );
}

export function isProject(item: unknown): item is Project {
  if (!item || typeof item !== "object") return false;
  const candidate = item as Record<string, unknown>;
  return (
    typeof candidate.id === "string" &&
    typeof candidate.name === "string" &&
    typeof candidate.status === "string"
  );
}

export function isLearningPlan(item: unknown): item is LearningPlan {
  if (!item || typeof item !== "object") return false;
  const candidate = item as Record<string, unknown>;
  return (
    typeof candidate.id === "string" &&
    typeof candidate.title === "string" &&
    typeof candidate.description === "string" &&
    typeof candidate.createdAt === "string" &&
    typeof candidate.updatedAt === "string" &&
    ["planned", "in-progress", "completed"].includes(
      String(candidate.status)
    ) &&
    typeof candidate.progress === "number" &&
    candidate.progress >= 0 &&
    candidate.progress <= 100 &&
    typeof candidate.notes === "string"
  );
}

export function isAnnualGoal(item: unknown): item is AnnualGoal {
  if (!item || typeof item !== "object") return false;
  const candidate = item as Record<string, unknown>;
  return (
    typeof candidate.id === "string" &&
    Number.isInteger(candidate.year) &&
    typeof candidate.serialNumber === "string" &&
    typeof candidate.title === "string" &&
    Array.isArray(candidate.indicators) &&
    candidate.indicators.every(
      (indicator) => typeof indicator === "string"
    ) &&
    typeof candidate.progress === "number" &&
    candidate.progress >= 0 &&
    candidate.progress <= 100 &&
    typeof candidate.createdAt === "string" &&
    typeof candidate.updatedAt === "string"
  );
}

export function isCreatorNote(item: unknown): item is CreatorNote {
  if (!item || typeof item !== "object") return false;
  const candidate = item as Record<string, unknown>;
  return (
    typeof candidate.id === "string" &&
    typeof candidate.title === "string" &&
    typeof candidate.content === "string" &&
    Array.isArray(candidate.tags)
  );
}

export function isCreatorReference(item: unknown): item is CreatorReference {
  if (!item || typeof item !== "object") return false;
  const candidate = item as Record<string, unknown>;
  return (
    typeof candidate.id === "string" &&
    typeof candidate.title === "string" &&
    typeof candidate.url === "string" &&
    typeof candidate.kind === "string"
  );
}

function isBookmarkLink(item: unknown): item is BookmarkLink {
  if (!item || typeof item !== "object") return false;
  const candidate = item as Record<string, unknown>;
  if (
    typeof candidate.id !== "string" ||
    typeof candidate.title !== "string" ||
    typeof candidate.url !== "string"
  ) {
    return false;
  }
  try {
    const url = new URL(candidate.url);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export function isBookmarkGroup(item: unknown): item is BookmarkGroup {
  if (!item || typeof item !== "object") return false;
  const candidate = item as Record<string, unknown>;
  return (
    typeof candidate.id === "string" &&
    typeof candidate.name === "string" &&
    Array.isArray(candidate.links) &&
    candidate.links.every(isBookmarkLink)
  );
}

export function isPublicationRecord(
  item: unknown
): item is PublicationRecord {
  if (!item || typeof item !== "object") return false;
  const candidate = item as Record<string, unknown>;
  return (
    typeof candidate.id === "string" &&
    typeof candidate.title === "string" &&
    typeof candidate.platform === "string" &&
    typeof candidate.publishedAt === "string" &&
    typeof candidate.views === "number"
  );
}

export function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function formatIsoTime(isoTime: string): string {
  if (!isoTime) return "";
  const cleaned = isoTime.startsWith("T") ? isoTime.slice(1) : isoTime;
  const parts = cleaned.split(":");
  if (parts.length < 2) return cleaned;
  const hour24 = Number(parts[0]);
  const minute = Number(parts[1]);
  if (Number.isNaN(hour24) || Number.isNaN(minute)) return cleaned;
  const suffix = hour24 >= 12 ? "PM" : "AM";
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return `${hour12}:${String(minute).padStart(2, "0")} ${suffix}`;
}

export function getScheduleEventEndDate(
  event: Pick<ScheduleEvent, "date" | "endDate">
): string {
  return event.endDate ?? event.date;
}

export function formatScheduleEventDate(
  event: Pick<ScheduleEvent, "date" | "endDate">
): string {
  const endDate = getScheduleEventEndDate(event);
  return endDate === event.date ? event.date : `${event.date} – ${endDate}`;
}
