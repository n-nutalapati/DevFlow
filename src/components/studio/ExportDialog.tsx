/**
 * @license
 * Copyright (c) 2014, 2026, Oracle and/or its affiliates.
 * Licensed under The Universal Permissive License (UPL), Version 1.0
 * as shown at https://oss.oracle.com/licenses/upl/
 * @ignore
 */
import { h } from "preact";
import { useEffect, useMemo, useState } from "preact/hooks";
import ArrayDataProvider = require("ojs/ojarraydataprovider");
import "oj-c/dialog";
import "oj-c/form-layout";
import "oj-c/select-single";
import "oj-c/radioset";
import "oj-c/text-area";
import "oj-c/button";
import "oj-c/badge";
import {
  buildExportOutput,
  triggerFileDownload,
  type StudioExportPayload
} from "./exportUtils";
import type { StudioOption } from "./studioOptions";
import type { ExportFormat, ExportScope } from "./types";

type Props = Readonly<{
  opened: boolean;
  initialScope: ExportScope;
  data: StudioExportPayload;
  onClose: () => void;
  onExported: (filename: string) => void;
  onExportError: (detail: string) => void;
  onCopied: () => void;
  onCopyError: (detail: string) => void;
}>;

const FORMAT_OPTIONS = [
  { value: "txt", label: "Plain Text (.txt)" },
  { value: "doc", label: "Word Document (.doc)" }
];

function scopeToKey(scope: ExportScope): string {
  if (scope.kind === "script") return `script:${scope.scriptId}`;
  if (scope.kind === "idea") return `idea:${scope.ideaId}`;
  if (scope.kind === "project") return `project:${scope.projectId}`;
  return scope.kind;
}

function keyToScope(key: string): ExportScope {
  if (key.startsWith("script:")) {
    return { kind: "script", scriptId: key.slice("script:".length) };
  }
  if (key.startsWith("idea:")) {
    return { kind: "idea", ideaId: key.slice("idea:".length) };
  }
  if (key.startsWith("project:")) {
    return { kind: "project", projectId: key.slice("project:".length) };
  }
  if (
    key === "ideas" ||
    key === "schedule" ||
    key === "projects" ||
    key === "notes" ||
    key === "references" ||
    key === "performance"
  ) {
    return { kind: key };
  }
  return { kind: "all" };
}

export function ExportDialog({
  opened,
  initialScope,
  data,
  onClose,
  onExported,
  onExportError,
  onCopied,
  onCopyError
}: Props) {
  const [selectedKey, setSelectedKey] = useState<string>(() =>
    scopeToKey(initialScope)
  );
  const [format, setFormat] = useState<ExportFormat>("doc");

  useEffect(() => {
    if (opened) {
      setSelectedKey(scopeToKey(initialScope));
    }
  }, [opened, initialScope]);

  const scopeOptions = useMemo<StudioOption[]>(() => {
    const items: StudioOption[] = [
      { value: "all", label: "Full Creator Studio (All Modules)" },
      { value: "ideas", label: `All Ideas (${data.ideas.length})` },
      { value: "schedule", label: `Schedule & Reminders (${data.schedule.length})` },
      { value: "projects", label: `All Projects (${data.projects.length})` },
      { value: "notes", label: `Notes (${data.notes.length})` },
      { value: "references", label: `References (${data.references.length})` },
      { value: "performance", label: `Performance (${data.publications.length})` }
    ];
    for (const script of data.scripts) {
      items.push({
        value: `script:${script.id}`,
        label: `Script: ${script.title}`
      });
    }
    for (const idea of data.ideas) {
      items.push({
        value: `idea:${idea.id}`,
        label: `Idea: ${idea.title}`
      });
    }
    for (const project of data.projects) {
      items.push({
        value: `project:${project.id}`,
        label: `Project: ${project.name}`
      });
    }
    return items;
  }, [data]);

  const scopeDP = useMemo(
    () =>
      new ArrayDataProvider<string, StudioOption>(scopeOptions, {
        keyAttributes: "value"
      }),
    [scopeOptions]
  );

  const activeScope = useMemo(() => keyToScope(selectedKey), [selectedKey]);

  const exportResult = useMemo(
    () => buildExportOutput(activeScope, format, data),
    [activeScope, format, data]
  );

  const handleDownload = () => {
    try {
      triggerFileDownload(
        exportResult.filename,
        exportResult.content,
        exportResult.mimeType
      );
      onExported(exportResult.filename);
      onClose();
    } catch (error) {
      onExportError(
        error instanceof Error ? error.message : "The file could not be created."
      );
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(exportResult.previewText);
      onCopied();
    } catch (error) {
      onCopyError(
        error instanceof Error ? error.message : "Clipboard access was denied."
      );
    }
  };

  return (
    <oj-c-dialog
      opened={opened}
      dialogTitle="Export Creator Studio"
      cancelBehavior="icon"
      modality="modal"
      width="620px"
      maxWidth="94vw"
      onojClose={onClose}
    >
      <div slot="body" class="creator-export-body">
        <oj-c-form-layout maxColumns={1} direction="column">
          <oj-c-select-single
            labelHint="What to export"
            labelEdge="top"
            userAssistanceDensity="compact"
            data={scopeDP}
            itemText={(ctx) => (ctx.data as StudioOption).label}
            value={selectedKey}
            onvalueChanged={(event) =>
              setSelectedKey((event.detail.value as string) ?? "all")
            }
          />
          <oj-c-radioset
            labelHint="Format"
            labelEdge="top"
            direction="row"
            options={FORMAT_OPTIONS}
            value={format}
            onvalueChanged={(event) =>
              setFormat((event.detail.value as ExportFormat) ?? "doc")
            }
          />
          <oj-c-text-area
            labelHint="Content preview"
            labelEdge="top"
            readonly={true}
            rows={10}
            value={exportResult.previewText}
          />
        </oj-c-form-layout>
        <div class="oj-flex oj-sm-align-items-center creator-export-meta">
          <oj-c-badge
            label={`File: ${exportResult.filename}`}
            variant="infoSubtle"
            size="sm"
          />
        </div>
      </div>

      <div
        slot="footer"
        class="oj-flex oj-sm-justify-content-space-between oj-sm-align-items-center creator-dialog-footer"
      >
        <oj-c-button
          label="Copy Text"
          chroming="outlined"
          onojAction={handleCopy}
        />
        <div class="oj-flex creator-dialog-actions">
          <oj-c-button label="Cancel" chroming="outlined" onojAction={onClose} />
          <oj-c-button
            label={`Download ${format === "doc" ? ".doc" : ".txt"}`}
            chroming="callToAction"
            onojAction={handleDownload}
          />
        </div>
      </div>
    </oj-c-dialog>
  );
}
