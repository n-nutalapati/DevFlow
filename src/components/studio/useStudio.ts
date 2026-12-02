/**
 * @license
 * Copyright (c) 2014, 2026, Oracle and/or its affiliates.
 * Licensed under The Universal Permissive License (UPL), Version 1.0
 * as shown at https://oss.oracle.com/licenses/upl/
 * @ignore
 */
import { useEffect, useState } from "preact/hooks";
import { createSampleStudioData } from "./sampleData";
import {
  STORAGE_KEYS,
  createStudioId,
  isCreatorNote,
  isCreatorReference,
  isIdea,
  isProject,
  isPublicationRecord,
  isScheduleEvent,
  isScript,
  loadJsonArray,
  saveJson
} from "./storage";
import type {
  CreatorNote,
  CreatorReference,
  DialogueLine,
  Idea,
  Project,
  PublicationRecord,
  ScheduleEvent,
  Script,
  ScriptScene
} from "./types";

function normalizeScheduleEvent(event: ScheduleEvent): ScheduleEvent {
  const endDate = event.endDate ?? event.date;
  const type =
    event.type === "Shoot"
      ? "Development"
      : event.type === "Edit"
        ? "Code Review"
        : event.type === "Publish"
          ? "Deployment"
          : event.type === "Brainstorm"
            ? "Planning"
            : event.type;
  return type === event.type && endDate === event.endDate
    ? event
    : { ...event, endDate, type };
}

export function useStudio(
  onNotify: (
    severity: "confirmation" | "info" | "warning" | "error",
    summary: string,
    detail?: string
  ) => void
) {
  const [ideas, setIdeas] = useState<Idea[]>(() =>
    loadJsonArray(STORAGE_KEYS.ideas, isIdea)
  );
  const [scripts, setScripts] = useState<Script[]>(() =>
    loadJsonArray(STORAGE_KEYS.scripts, isScript)
  );
  const [schedule, setSchedule] = useState<ScheduleEvent[]>(() =>
    loadJsonArray(STORAGE_KEYS.schedule, isScheduleEvent).map(
      normalizeScheduleEvent
    )
  );
  const [projects, setProjects] = useState<Project[]>(() =>
    loadJsonArray(STORAGE_KEYS.projects, isProject)
  );
  const [notes, setNotes] = useState<CreatorNote[]>(() =>
    loadJsonArray(STORAGE_KEYS.notes, isCreatorNote)
  );
  const [references, setReferences] = useState<CreatorReference[]>(() =>
    loadJsonArray(STORAGE_KEYS.references, isCreatorReference)
  );
  const [publications, setPublications] = useState<PublicationRecord[]>(() =>
    loadJsonArray(STORAGE_KEYS.publications, isPublicationRecord)
  );

  useEffect(() => saveJson(STORAGE_KEYS.ideas, ideas), [ideas]);
  useEffect(() => saveJson(STORAGE_KEYS.scripts, scripts), [scripts]);
  useEffect(() => saveJson(STORAGE_KEYS.schedule, schedule), [schedule]);
  useEffect(() => saveJson(STORAGE_KEYS.projects, projects), [projects]);
  useEffect(() => saveJson(STORAGE_KEYS.notes, notes), [notes]);
  useEffect(() => saveJson(STORAGE_KEYS.references, references), [references]);
  useEffect(
    () => saveJson(STORAGE_KEYS.publications, publications),
    [publications]
  );

  // Ideas CRUD
  const addIdea = (
    payload: Omit<Idea, "id" | "createdAt" | "updatedAt">
  ) => {
    const title = payload.title.trim();
    if (!title) return;
    const now = new Date().toISOString();
    const idea: Idea = {
      ...payload,
      title,
      id: createStudioId("idea"),
      createdAt: now,
      updatedAt: now
    };
    setIdeas((prev) => [idea, ...prev]);
    onNotify("confirmation", "Idea saved", title);
  };

  const updateIdea = (
    id: string,
    patch: Partial<Omit<Idea, "id" | "createdAt">>
  ) => {
    setIdeas((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, ...patch, updatedAt: new Date().toISOString() }
          : item
      )
    );
    onNotify("info", "Idea updated");
  };

  const removeIdea = (id: string) => {
    const target = ideas.find((i) => i.id === id);
    setIdeas((prev) => prev.filter((i) => i.id !== id));
    setNotes((prev) =>
      prev.map((note) =>
        note.linkedEntity?.type === "idea" && note.linkedEntity.id === id
          ? { ...note, linkedEntity: null, updatedAt: new Date().toISOString() }
          : note
      )
    );
    setReferences((prev) =>
      prev.map((reference) =>
        reference.linkedEntity?.type === "idea" &&
        reference.linkedEntity.id === id
          ? { ...reference, linkedEntity: null }
          : reference
      )
    );
    setPublications((prev) =>
      prev.map((publication) =>
        publication.linkedEntity?.type === "idea" &&
        publication.linkedEntity.id === id
          ? { ...publication, linkedEntity: null }
          : publication
      )
    );
    if (target) onNotify("info", "Idea removed", target.title);
  };

  // Scripts CRUD
  const addScript = (
    payload: Omit<Script, "id" | "createdAt" | "updatedAt">
  ): Script => {
    const now = new Date().toISOString();
    const created: Script = {
      ...payload,
      title: payload.title.trim() || "Untitled Script",
      id: createStudioId("script"),
      createdAt: now,
      updatedAt: now
    };
    setScripts((prev) => [created, ...prev]);
    onNotify("confirmation", "Script created", created.title);
    return created;
  };

  const updateScript = (
    id: string,
    patch: Partial<Omit<Script, "id" | "createdAt">>
  ) => {
    setScripts((prev) =>
      prev.map((s) =>
        s.id === id
          ? { ...s, ...patch, updatedAt: new Date().toISOString() }
          : s
      )
    );
  };

  const removeScript = (id: string) => {
    const target = scripts.find((s) => s.id === id);
    setScripts((prev) => prev.filter((s) => s.id !== id));
    setNotes((prev) =>
      prev.map((note) =>
        note.linkedEntity?.type === "script" && note.linkedEntity.id === id
          ? { ...note, linkedEntity: null, updatedAt: new Date().toISOString() }
          : note
      )
    );
    setReferences((prev) =>
      prev.map((reference) =>
        reference.linkedEntity?.type === "script" &&
        reference.linkedEntity.id === id
          ? { ...reference, linkedEntity: null }
          : reference
      )
    );
    if (target) onNotify("info", "Script deleted", target.title);
  };

  const convertIdeaToScript = (idea: Idea): Script => {
    const defaultSpeaker = "Host";
    const scene: ScriptScene = {
      id: createStudioId("scene"),
      title: "Opening Hook",
      location: "INT. STUDIO",
      scenario: idea.hook || idea.notes || "Set the scene and introduce the topic.",
      dialogues: [
        {
          id: createStudioId("dlg"),
          speaker: defaultSpeaker,
          direction: "energetic",
          line: idea.hook || `Let's talk about ${idea.title}.`
        }
      ]
    };
    const newScript = addScript({
      title: idea.title,
      format: idea.category === "Short / Reel" ? "Short / Reel" : "YouTube Video",
      summary: idea.notes || idea.hook,
      characters: [defaultSpeaker, "Guest"],
      scenes: [scene],
      linkedProjectId: idea.linkedProjectId
    });
    updateIdea(idea.id, { status: "scripted" });
    return newScript;
  };

  // Schedule CRUD
  const addScheduleEvent = (payload: Omit<ScheduleEvent, "id">) => {
    const title = payload.title.trim();
    const endDate = payload.endDate ?? payload.date;
    if (!title || !payload.date || endDate < payload.date) return;
    const item: ScheduleEvent = {
      ...payload,
      title,
      endDate,
      id: createStudioId("sched")
    };
    setSchedule((prev) => [item, ...prev]);
    onNotify("confirmation", "Event scheduled", `${title} on ${payload.date}`);
  };

  const addScheduleEvents = (
    payloads: Omit<ScheduleEvent, "id">[]
  ): number => {
    const items = payloads.flatMap((payload) => {
      const title = payload.title.trim();
      const endDate = payload.endDate ?? payload.date;
      if (!title || !payload.date || endDate < payload.date) return [];
      return [
        {
          ...payload,
          title,
          endDate,
          id: createStudioId("sched")
        }
      ];
    });
    if (items.length === 0) return 0;
    setSchedule((prev) => [...items, ...prev]);
    onNotify(
      "confirmation",
      "Holidays imported",
      `${items.length} holiday ${items.length === 1 ? "event" : "events"} added`
    );
    return items.length;
  };

  const updateScheduleEvent = (
    id: string,
    patch: Partial<Omit<ScheduleEvent, "id">>
  ) => {
    setSchedule((prev) =>
      prev.map((ev) => (ev.id === id ? { ...ev, ...patch } : ev))
    );
  };

  const removeScheduleEvent = (id: string) => {
    const target = schedule.find((e) => e.id === id);
    setSchedule((prev) => prev.filter((e) => e.id !== id));
    setNotes((prev) =>
      prev.map((note) =>
        note.linkedEntity?.type === "schedule" && note.linkedEntity.id === id
          ? { ...note, linkedEntity: null, updatedAt: new Date().toISOString() }
          : note
      )
    );
    setReferences((prev) =>
      prev.map((reference) =>
        reference.linkedEntity?.type === "schedule" &&
        reference.linkedEntity.id === id
          ? { ...reference, linkedEntity: null }
          : reference
      )
    );
    if (target) onNotify("info", "Event removed", target.title);
  };

  // Projects CRUD
  const addProject = (
    payload: Omit<Project, "id" | "createdAt" | "updatedAt">
  ): Project | null => {
    const name = payload.name.trim();
    if (!name) return null;
    const now = new Date().toISOString();
    const project: Project = {
      ...payload,
      name,
      id: createStudioId("proj"),
      createdAt: now,
      updatedAt: now
    };
    setProjects((prev) => [project, ...prev]);
    onNotify("confirmation", "Project created", name);
    return project;
  };

  const updateProject = (
    id: string,
    patch: Partial<Omit<Project, "id" | "createdAt">>
  ) => {
    setProjects((prev) =>
      prev.map((p) =>
        p.id === id
          ? { ...p, ...patch, updatedAt: new Date().toISOString() }
          : p
      )
    );
    onNotify("info", "Project updated");
  };

  const removeProject = (id: string) => {
    const target = projects.find((p) => p.id === id);
    setProjects((prev) => prev.filter((p) => p.id !== id));
    setIdeas((prev) =>
      prev.map((i) =>
        i.linkedProjectId === id ? { ...i, linkedProjectId: null } : i
      )
    );
    setScripts((prev) =>
      prev.map((s) =>
        s.linkedProjectId === id ? { ...s, linkedProjectId: null } : s
      )
    );
    setSchedule((prev) =>
      prev.map((e) =>
        e.linkedProjectId === id ? { ...e, linkedProjectId: null } : e
      )
    );
    setNotes((prev) =>
      prev.map((note) =>
        note.linkedEntity?.type === "project" && note.linkedEntity.id === id
          ? { ...note, linkedEntity: null, updatedAt: new Date().toISOString() }
          : note
      )
    );
    setReferences((prev) =>
      prev.map((reference) =>
        reference.linkedEntity?.type === "project" &&
        reference.linkedEntity.id === id
          ? { ...reference, linkedEntity: null }
          : reference
      )
    );
    setPublications((prev) =>
      prev.map((publication) =>
        publication.linkedEntity?.type === "project" &&
        publication.linkedEntity.id === id
          ? { ...publication, linkedEntity: null }
          : publication
      )
    );
    if (target) onNotify("info", "Project deleted", target.name);
  };

  const addNote = (
    payload: Omit<CreatorNote, "id" | "createdAt" | "updatedAt">
  ) => {
    const title = payload.title.trim();
    if (!title) return;
    const now = new Date().toISOString();
    setNotes((prev) => [
      {
        ...payload,
        title,
        id: createStudioId("note"),
        createdAt: now,
        updatedAt: now
      },
      ...prev
    ]);
    onNotify("confirmation", "Note saved", title);
  };

  const updateNote = (
    id: string,
    patch: Partial<Omit<CreatorNote, "id" | "createdAt">>
  ) => {
    setNotes((prev) =>
      prev.map((note) =>
        note.id === id
          ? { ...note, ...patch, updatedAt: new Date().toISOString() }
          : note
      )
    );
  };

  const removeNote = (id: string) => {
    setNotes((prev) => prev.filter((note) => note.id !== id));
    setReferences((prev) =>
      prev.map((reference) =>
        reference.linkedEntity?.type === "note" &&
        reference.linkedEntity.id === id
          ? { ...reference, linkedEntity: null }
          : reference
      )
    );
  };

  const addReference = (
    payload: Omit<CreatorReference, "id" | "createdAt">
  ) => {
    const title = payload.title.trim();
    const url = payload.url.trim();
    if (!title || !url) return;
    setReferences((prev) => [
      {
        ...payload,
        title,
        url,
        id: createStudioId("ref"),
        createdAt: new Date().toISOString()
      },
      ...prev
    ]);
    onNotify("confirmation", "Reference saved", title);
  };

  const updateReference = (
    id: string,
    patch: Partial<Omit<CreatorReference, "id" | "createdAt">>
  ) => {
    setReferences((prev) =>
      prev.map((reference) =>
        reference.id === id ? { ...reference, ...patch } : reference
      )
    );
  };

  const removeReference = (id: string) => {
    setReferences((prev) => prev.filter((reference) => reference.id !== id));
  };

  const addPublication = (
    payload: Omit<PublicationRecord, "id" | "createdAt">
  ) => {
    const title = payload.title.trim();
    if (!title || !payload.publishedAt) return;
    setPublications((prev) => [
      {
        ...payload,
        title,
        id: createStudioId("pub"),
        createdAt: new Date().toISOString()
      },
      ...prev
    ]);
    onNotify("confirmation", "Performance record saved", title);
  };

  const updatePublication = (
    id: string,
    patch: Partial<Omit<PublicationRecord, "id" | "createdAt">>
  ) => {
    setPublications((prev) =>
      prev.map((publication) =>
        publication.id === id ? { ...publication, ...patch } : publication
      )
    );
  };

  const removePublication = (id: string) => {
    setPublications((prev) =>
      prev.filter((publication) => publication.id !== id)
    );
  };

  const loadSampleData = () => {
    const sample = createSampleStudioData();
    setProjects((prev) => {
      const existingIds = new Set(prev.map((p) => p.id));
      const additions = sample.projects.filter((p) => !existingIds.has(p.id));
      return [...additions, ...prev];
    });
    setIdeas((prev) => {
      const existingIds = new Set(prev.map((i) => i.id));
      const additions = sample.ideas.filter((i) => !existingIds.has(i.id));
      return [...additions, ...prev];
    });
    setScripts((prev) => {
      const existingIds = new Set(prev.map((s) => s.id));
      const additions = sample.scripts.filter((s) => !existingIds.has(s.id));
      return [...additions, ...prev];
    });
    setSchedule((prev) => {
      const existingIds = new Set(prev.map((e) => e.id));
      const additions = sample.schedule.filter((e) => !existingIds.has(e.id));
      return [...additions, ...prev];
    });
    setNotes((prev) => {
      const existingIds = new Set(prev.map((note) => note.id));
      const additions = sample.notes.filter((note) => !existingIds.has(note.id));
      return [...additions, ...prev];
    });
    setReferences((prev) => {
      const existingIds = new Set(prev.map((reference) => reference.id));
      const additions = sample.references.filter(
        (reference) => !existingIds.has(reference.id)
      );
      return [...additions, ...prev];
    });
    setPublications((prev) => {
      const existingIds = new Set(prev.map((publication) => publication.id));
      const additions = sample.publications.filter(
        (publication) => !existingIds.has(publication.id)
      );
      return [...additions, ...prev];
    });
    onNotify(
      "confirmation",
      "Sample creator data loaded",
      "Explore notes, references, pipeline stages, projects, scripts, calendar dates, and performance."
    );
  };

  return {
    ideas,
    scripts,
    schedule,
    projects,
    notes,
    references,
    publications,
    addIdea,
    updateIdea,
    removeIdea,
    addScript,
    updateScript,
    removeScript,
    convertIdeaToScript,
    addScheduleEvent,
    addScheduleEvents,
    updateScheduleEvent,
    removeScheduleEvent,
    addProject,
    updateProject,
    removeProject,
    addNote,
    updateNote,
    removeNote,
    addReference,
    updateReference,
    removeReference,
    addPublication,
    updatePublication,
    removePublication,
    loadSampleData
  };
}

export function createEmptyScene(index: number): ScriptScene {
  return {
    id: createStudioId("scene"),
    title: `Scene ${index}`,
    location: "",
    scenario: "",
    dialogues: []
  };
}

export function createEmptyDialogue(speaker: string): DialogueLine {
  return {
    id: createStudioId("dlg"),
    speaker,
    direction: "",
    line: ""
  };
}
