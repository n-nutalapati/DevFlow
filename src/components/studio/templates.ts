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
    value: "software-project",
    label: "Software Project",
    status: "ongoing",
    deliverables: "Implementation, tests, documentation, deployment",
    description: "Problem:\nTechnical approach:\nDependencies:\nSuccess criteria:"
  },
  {
    value: "maintenance",
    label: "Maintenance / Upgrade",
    status: "future",
    deliverables: "Dependency updates, compatibility checks, rollout plan",
    description: "Current state:\nTarget state:\nRisks:\nValidation plan:"
  }
];

export const PROJECT_TEMPLATE_DP = new ArrayDataProvider<
  string,
  ProjectTemplate
>(PROJECT_TEMPLATES, { keyAttributes: "value" });

export const EVENT_TEMPLATES: StudioOption[] = [
  { value: "blank", label: "No checklist template" },
  { value: "development", label: "Development session checklist" },
  { value: "review", label: "Code review checklist" },
  { value: "deployment", label: "Deployment checklist" }
];

export const EVENT_TEMPLATE_DP = new ArrayDataProvider<string, StudioOption>(
  EVENT_TEMPLATES,
  { keyAttributes: "value" }
);

export const EVENT_TEMPLATE_NOTES: Record<string, string> = {
  blank: "",
  development: "Review requirements\nImplement changes\nRun relevant tests\nUpdate documentation",
  review: "Check correctness and edge cases\nReview tests\nCheck security and performance\nLeave actionable feedback",
  deployment: "Confirm CI is green\nCheck configuration and migrations\nDeploy to target environment\nVerify health checks and rollback plan"
};
