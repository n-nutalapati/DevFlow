/**
 * @license
 * Copyright (c) 2014, 2026, Oracle and/or its affiliates.
 * Licensed under The Universal Permissive License (UPL), Version 1.0
 * as shown at https://oss.oracle.com/licenses/upl/
 * @ignore
 */
import ArrayDataProvider = require("ojs/ojarraydataprovider");
import type { ProjectStatus, ScriptFormat } from "./types";
import type { StudioOption } from "./studioOptions";

export type ScriptTemplate = StudioOption & {
  format: ScriptFormat;
  summary: string;
  characters: string;
  sceneTitle: string;
  location: string;
  scenario: string;
};

export const SCRIPT_TEMPLATES: ScriptTemplate[] = [
  {
    value: "blank",
    label: "Blank Script",
    format: "YouTube Video",
    summary: "",
    characters: "Host, Guest",
    sceneTitle: "Opening Scene",
    location: "INT. STUDIO - DAY",
    scenario: ""
  },
  {
    value: "interview",
    label: "Interview",
    format: "Podcast",
    summary: "Introduce the guest, explore their story, and close with key takeaways.",
    characters: "Host, Guest",
    sceneTitle: "Welcome",
    location: "INT. RECORDING STUDIO",
    scenario: "Introduce the guest and establish the conversation."
  },
  {
    value: "explainer",
    label: "Explainer Video",
    format: "YouTube Video",
    summary: "Explain one useful idea with a hook, clear steps, and a concise recap.",
    characters: "Host",
    sceneTitle: "The Hook",
    location: "INT. STUDIO",
    scenario: "Open with the viewer's problem and preview the solution."
  },
  {
    value: "short",
    label: "Short / Reel",
    format: "Short / Reel",
    summary: "Deliver one clear idea quickly, then end with a memorable call to action.",
    characters: "Host",
    sceneTitle: "The Hook",
    location: "INT. LOCATION",
    scenario: "Start in motion with a strong visual or surprising statement."
  }
];

export const SCRIPT_TEMPLATE_DP = new ArrayDataProvider<
  string,
  ScriptTemplate
>(SCRIPT_TEMPLATES, { keyAttributes: "value" });

export type ProjectTemplate = StudioOption & {
  status: ProjectStatus;
  deliverables: string;
  description: string;
};

export const PROJECT_TEMPLATES: ProjectTemplate[] = [
  {
    value: "blank",
    label: "Blank Project",
    status: "ongoing",
    deliverables: "",
    description: ""
  },
  {
    value: "video-series",
    label: "Video Series",
    status: "ongoing",
    deliverables: "Episode outline, main videos, short-form cutdowns",
    description: "Audience:\nSeries promise:\nPublishing cadence:\nSuccess criteria:"
  },
  {
    value: "podcast",
    label: "Podcast Season",
    status: "future",
    deliverables: "Episode plan, recordings, edits, show notes, cover artwork",
    description: "Season theme:\nTarget guests:\nRelease cadence:\nSuccess criteria:"
  }
];

export const PROJECT_TEMPLATE_DP = new ArrayDataProvider<
  string,
  ProjectTemplate
>(PROJECT_TEMPLATES, { keyAttributes: "value" });

export const EVENT_TEMPLATES: StudioOption[] = [
  { value: "blank", label: "No checklist template" },
  {
    value: "shoot",
    label: "Shoot day checklist"
  },
  {
    value: "publish",
    label: "Publish checklist"
  },
  {
    value: "edit",
    label: "Editing review checklist"
  }
];

export const EVENT_TEMPLATE_DP = new ArrayDataProvider<string, StudioOption>(
  EVENT_TEMPLATES,
  { keyAttributes: "value" }
);

export const EVENT_TEMPLATE_NOTES: Record<string, string> = {
  blank: "",
  shoot: "Charge batteries\nCheck memory cards\nConfirm location and talent\nCapture B-roll",
  publish: "Proof title and description\nCheck thumbnail and captions\nVerify publish time\nShare launch link",
  edit: "Review rough cut\nCheck audio and captions\nConfirm graphics and credits\nExport final version"
};
