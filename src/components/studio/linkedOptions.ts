/**
 * @license
 * Copyright (c) 2014, 2026, Oracle and/or its affiliates.
 * Licensed under The Universal Permissive License (UPL), Version 1.0
 * as shown at https://oss.oracle.com/licenses/upl/
 * @ignore
 */
import type {
  CreatorNote,
  Idea,
  LinkedEntity,
  Project,
  ScheduleEvent,
  Script
} from "./types";

export type LinkedEntityOption = {
  value: string;
  label: string;
  linkedEntity: LinkedEntity | null;
};

export function createLinkedEntityOptions(data: {
  ideas?: Idea[];
  scripts?: Script[];
  projects?: Project[];
  schedule?: ScheduleEvent[];
  notes?: CreatorNote[];
}): LinkedEntityOption[] {
  const links: LinkedEntity[] = [
    ...(data.projects ?? []).map((item) => ({
      type: "project" as const,
      id: item.id,
      label: `Project: ${item.name}`
    })),
    ...(data.ideas ?? []).map((item) => ({
      type: "idea" as const,
      id: item.id,
      label: `Idea: ${item.title}`
    })),
    ...(data.scripts ?? []).map((item) => ({
      type: "script" as const,
      id: item.id,
      label: `Script: ${item.title}`
    })),
    ...(data.schedule ?? []).map((item) => ({
      type: "schedule" as const,
      id: item.id,
      label: `Event: ${item.title}`
    })),
    ...(data.notes ?? []).map((item) => ({
      type: "note" as const,
      id: item.id,
      label: `Note: ${item.title}`
    }))
  ];
  return [
    { value: "none", label: "No linked item", linkedEntity: null },
    ...links.map((linkedEntity) => ({
      value: `${linkedEntity.type}:${linkedEntity.id}`,
      label: linkedEntity.label,
      linkedEntity
    }))
  ];
}

export function linkedEntityKey(entity: LinkedEntity | null): string {
  return entity ? `${entity.type}:${entity.id}` : "none";
}

export function linkedEntityFromKey(
  key: string,
  options: LinkedEntityOption[]
): LinkedEntity | null {
  return options.find((option) => option.value === key)?.linkedEntity ?? null;
}
