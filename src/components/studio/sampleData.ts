/**
 * @license
 * Copyright (c) 2014, 2026, Oracle and/or its affiliates.
 * Licensed under The Universal Permissive License (UPL), Version 1.0
 * as shown at https://oss.oracle.com/licenses/upl/
 * @ignore
 */
import { getLocalTodayIso } from "../content/useTodos";
import type {
  CreatorNote,
  CreatorReference,
  Idea,
  Project,
  PublicationRecord,
  ScheduleEvent,
  Script
} from "./types";

function addDaysIso(daysOffset: number): string {
  const base = getLocalTodayIso();
  const [y, m, d] = base.split("-").map(Number);
  const dt = new Date(y, m - 1, d + daysOffset);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(
    2,
    "0"
  )}-${String(dt.getDate()).padStart(2, "0")}`;
}

export function createSampleStudioData(): {
  projects: Project[];
  ideas: Idea[];
  scripts: Script[];
  schedule: ScheduleEvent[];
  notes: CreatorNote[];
  references: CreatorReference[];
  publications: PublicationRecord[];
} {
  const now = new Date().toISOString();
  const proj1Id = "sample-proj-launch";
  const proj2Id = "sample-proj-podcast";
  const proj3Id = "sample-proj-course";

  const projects: Project[] = [
    {
      id: proj1Id,
      name: "Creator Desk Setup Tour 2026",
      description:
        "Full studio walkthrough showing lighting, audio routing, and workflow automation.",
      status: "ongoing",
      assignee: "Maya Lin",
      targetDate: addDaysIso(5),
      deliverables: "Main 10-min YouTube video + 2 vertical Reels",
      createdAt: now,
      updatedAt: now
    },
    {
      id: proj2Id,
      name: "Behind the Edit — Episode 12",
      description:
        "Two-host conversation with our sound designer on pacing and retention.",
      status: "ongoing",
      assignee: "Devon Brooks",
      targetDate: addDaysIso(9),
      deliverables: "35-min audio + video podcast episode",
      createdAt: now,
      updatedAt: now
    },
    {
      id: proj3Id,
      name: "7-Day Storytelling Mini-Series",
      description:
        "Future sprint covering hook writing, B-roll pacing, and dialogue structure.",
      status: "future",
      assignee: "Alex Rivera",
      targetDate: addDaysIso(24),
      deliverables: "7 short-form scripts + downloadable checklist",
      createdAt: now,
      updatedAt: now
    }
  ];

  const ideas: Idea[] = [
    {
      id: "sample-idea-1",
      title: "3 Lighting Mistakes Ruining Talking-Head Videos",
      hook: "Open with a split-screen before/after in the first 3 seconds using only one key light.",
      notes:
        "Demonstrate harsh overhead light vs 45-degree softbox + practical rim light. Keep transitions snappy.",
      category: "Video",
      status: "ready",
      tags: ["lighting", "tutorial", "youtube"],
      linkedProjectId: proj1Id,
      createdAt: now,
      updatedAt: now
    },
    {
      id: "sample-idea-2",
      title: "Why Sound Design Matters More Than 4K",
      hook: "Mute the room tone mid-sentence so viewers immediately feel the difference.",
      notes:
        "Compare raw camera mic against lav + subtle whoosh & riser cues.",
      category: "Short / Reel",
      status: "scripted",
      tags: ["audio", "retention", "short"],
      linkedProjectId: proj2Id,
      createdAt: now,
      updatedAt: now
    },
    {
      id: "sample-idea-3",
      title: "Weekly Creator Retro Template",
      hook: "How I review analytics every Sunday in 15 minutes without burnout.",
      notes:
        "Include simple 3-metric scorecard: click-through, 30-sec hold, saves.",
      category: "Series",
      status: "spark",
      tags: ["workflow", "analytics"],
      linkedProjectId: proj3Id,
      createdAt: now,
      updatedAt: now
    }
  ];

  const scripts: Script[] = [
    {
      id: "sample-script-1",
      title: "Studio Setup Tour — Cold Open & Desk Reveal",
      format: "YouTube Video",
      summary:
        "Two-person banter transitioning from a cluttered desk disaster into the clean 2026 creator studio.",
      characters: ["Host (Maya)", "Editor (Devon)", "Narrator"],
      scenes: [
        {
          id: "sample-scene-1",
          title: "The Cable Chaos Cold Open",
          location: "INT. STUDIO DESK - MORNING",
          scenario:
            "Camera starts tight on tangled cables and flickering monitor. Maya drops a coffee mug next to a tripod.",
          dialogues: [
            {
              id: "sample-dlg-1",
              speaker: "Host (Maya)",
              direction: "sighing, looking straight into lens",
              line: "Last month, filming a two-minute clip took me forty minutes just to untangle this."
            },
            {
              id: "sample-dlg-2",
              speaker: "Editor (Devon)",
              direction: "off-camera, holding boom mic",
              line: "And half the time the mic wasn't even plugged into channel one."
            },
            {
              id: "sample-dlg-3",
              speaker: "Host (Maya)",
              direction: "snaps fingers; smash cut to clean desk",
              line: "So we tore everything down and rebuilt the desk around a one-switch creator workflow."
            }
          ]
        },
        {
          id: "sample-scene-2",
          title: "Lighting & Audio Walkthrough",
          location: "INT. STUDIO CORNER - CONTINUOUS",
          scenario:
            "Wide shot reveals softbox key light, acoustic panels, and single USB-C dock powering the setup.",
          dialogues: [
            {
              id: "sample-dlg-4",
              speaker: "Narrator",
              direction: "voiceover over slow B-roll pan",
              line: "Step one was mounting the key light overhead so the desk stays completely clear."
            },
            {
              id: "sample-dlg-5",
              speaker: "Editor (Devon)",
              direction: "pointing at audio interface",
              line: "One preset switches straight from voiceover mode to two-person podcast mode."
            }
          ]
        }
      ],
      linkedProjectId: proj1Id,
      createdAt: now,
      updatedAt: now
    }
  ];

  const schedule: ScheduleEvent[] = [
    {
      id: "sample-sched-1",
      title: "A-Roll Shoot: Desk Setup Intro",
      date: getLocalTodayIso(),
      time: "T10:00",
      type: "Shoot",
      reminderEnabled: true,
      reminderMinutesBefore: 30,
      notes: "Check key light battery and format SD card before rolling.",
      completed: false,
      linkedProjectId: proj1Id
    },
    {
      id: "sample-sched-2",
      title: "Rough Cut Review with Devon",
      date: addDaysIso(2),
      time: "T15:30",
      type: "Meeting",
      reminderEnabled: true,
      reminderMinutesBefore: 15,
      notes: "Review pacing of first 45 seconds and color grade LUT.",
      completed: false,
      linkedProjectId: proj1Id
    },
    {
      id: "sample-sched-3",
      title: "Publish Episode 12 Trailer",
      date: addDaysIso(4),
      time: "T18:00",
      type: "Publish",
      reminderEnabled: true,
      reminderMinutesBefore: 60,
      notes: "Upload thumbnail variants and pin launch comment.",
      completed: false,
      linkedProjectId: proj2Id
    }
  ];

  const notes: CreatorNote[] = [
    {
      id: "sample-note-1",
      title: "Lighting research",
      content:
        "Show the overhead-light problem first, then compare a soft key and a practical rim light.",
      tags: ["lighting", "research"],
      linkedEntity: {
        type: "idea",
        id: "sample-idea-1",
        label: `Idea: ${ideas[0].title}`
      },
      createdAt: now,
      updatedAt: now
    },
    {
      id: "sample-note-2",
      title: "Shoot day reminders",
      content: "Charge camera batteries and capture clean room tone before the interview.",
      tags: ["production", "checklist"],
      linkedEntity: {
        type: "project",
        id: proj2Id,
        label: `Project: ${projects[1].name}`
      },
      createdAt: now,
      updatedAt: now
    }
  ];

  const references: CreatorReference[] = [
    {
      id: "sample-reference-1",
      title: "Creator audio workflow reference",
      url: "https://example.com/audio-workflow",
      kind: "Article",
      notes: "Research input routing and room treatment ideas.",
      linkedEntity: {
        type: "project",
        id: proj2Id,
        label: `Project: ${projects[1].name}`
      },
      createdAt: now
    }
  ];

  const publications: PublicationRecord[] = [
    {
      id: "sample-publication-1",
      title: "Why Sound Design Matters More Than 4K",
      platform: "YouTube",
      publishedAt: addDaysIso(-7),
      views: 18400,
      likes: 1260,
      comments: 94,
      shares: 211,
      notes: "Strong retention after the opening sound comparison.",
      linkedEntity: {
        type: "idea",
        id: "sample-idea-2",
        label: `Idea: ${ideas[1].title}`
      },
      createdAt: now
    }
  ];

  return { projects, ideas, scripts, schedule, notes, references, publications };
}
