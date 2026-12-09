/**
 * @license
 * Copyright (c) 2014, 2026, Oracle and/or its affiliates.
 * Licensed under The Universal Permissive License (UPL), Version 1.0
 * as shown at https://oss.oracle.com/licenses/upl/
 * @ignore
 */
import { h } from "preact";
import { useMemo, useState } from "preact/hooks";
import ArrayDataProvider = require("ojs/ojarraydataprovider");
import "oj-c/dialog";
import "oj-c/form-layout";
import "oj-c/input-text";
import "oj-c/select-single";
import "oj-c/input-date-picker";
import "oj-c/button";
import { PRIORITY_DATA, type SelectOption } from "./options";
import {
  convertDescriptionToSubtasks,
  getLocalTodayIso
} from "./useTodos";
import type { NewTodo, Priority, Subtask, TodoLinkOption } from "./types";
import { DescriptionEditor } from "./DescriptionEditor";

type Props = Readonly<{
  onAdd: (todo: NewTodo) => void;
  linkOptions: TodoLinkOption[];
}>;

export function TodoInput({ onAdd, linkOptions }: Props) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [text, setText] = useState("");
  const [description, setDescription] = useState("");
  const [subtasks, setSubtasks] = useState<Subtask[]>([]);
  const [priority, setPriority] = useState<Priority>("medium");
  const [dueDate, setDueDate] = useState<string | null>(getLocalTodayIso());
  const [linkedEntityKey, setLinkedEntityKey] = useState("none");
  const linkDataProvider = useMemo(
    () =>
      new ArrayDataProvider<string, TodoLinkOption>(linkOptions, {
        keyAttributes: "value"
      }),
    [linkOptions]
  );

  const canSubmit = text.trim().length > 0;

  const resetForm = () => {
    setDialogOpen(false);
    setText("");
    setDescription("");
    setSubtasks([]);
    setPriority("medium");
    setDueDate(getLocalTodayIso());
    setLinkedEntityKey("none");
  };

  const openDialog = () => {
    setText("");
    setDescription("");
    setSubtasks([]);
    setPriority("medium");
    setDueDate(getLocalTodayIso());
    setLinkedEntityKey("none");
    setDialogOpen(true);
  };

  const submit = () => {
    const trimmed = text.trim();
    if (!trimmed) return;
    onAdd({
      text: trimmed,
      description,
      priority,
      dueDate,
      linkedEntity:
        linkOptions.find((option) => option.value === linkedEntityKey)
          ?.linkedEntity ?? null,
      subtasks
    });
    resetForm();
  };

  const convertDescriptionLines = () => {
    const converted = convertDescriptionToSubtasks(description, subtasks);
    setDescription(converted.description);
    setSubtasks((previous) => [...previous, ...converted.subtasks]);
  };

  return (
    <>
      <section
        class="oj-panel taskflow-card oj-flex oj-sm-justify-content-flex-end"
        aria-label="Add new task"
      >
        <oj-c-button
          label="Create Task"
          chroming="callToAction"
          onojAction={openDialog}
        />
      </section>

      <oj-c-dialog
        opened={dialogOpen}
        dialogTitle="Create Task"
        cancelBehavior="icon"
        modality="modal"
        width="960px"
        maxWidth="96vw"
        onojClose={resetForm}
      >
        <div slot="body">
          <div class="taskflow-task-form">
            <oj-c-input-text
              labelHint="Task"
              labelEdge="top"
              required={true}
              placeholder="What needs to be done?"
              clearIcon="conditional"
              value={text}
              onrawValueChanged={(event) => setText(event.detail.value ?? "")}
              onvalueChanged={(event) => setText(event.detail.value ?? "")}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  submit();
                }
              }}
            />
            <DescriptionEditor
              id="create-task-description"
              label="Description"
              value={description}
              onChange={setDescription}
              placeholder="Add context, acceptance criteria, or implementation notes..."
            />
            <div class="taskflow-description-convert">
              <oj-c-button
                label="Convert lines to subtasks"
                chroming="outlined"
                size="sm"
                disabled={!description.trim()}
                onojAction={convertDescriptionLines}
              />
              <span class="taskflow-description-hint">
                Bullets and checklist lines are extracted; otherwise each
                non-empty line becomes a subtask.
              </span>
              {subtasks.length > 0 && (
                <span class="taskflow-description-hint">
                  {subtasks.length} subtask{subtasks.length === 1 ? "" : "s"}{" "}
                  ready to add
                </span>
              )}
            </div>
            <oj-c-select-single
              labelHint="Priority"
              data={PRIORITY_DATA}
              itemText={(ctx) => (ctx.data as SelectOption<Priority>).label}
              value={priority}
              onvalueChanged={(event) =>
                setPriority((event.detail.value as Priority) ?? "medium")
              }
            />
            <oj-c-input-date-picker
              labelHint="Due date"
              value={dueDate ?? undefined}
              onvalueChanged={(event) => setDueDate(event.detail.value ?? null)}
            />
            <oj-c-select-single
              labelHint="Link to"
              data={linkDataProvider}
              itemText={(ctx) => ctx.data.label}
              value={linkedEntityKey}
              onvalueChanged={(event) =>
                setLinkedEntityKey((event.detail.value as string) ?? "none")
              }
            />
          </div>
        </div>
        <div slot="footer" class="oj-flex oj-sm-justify-content-flex-end taskflow-dialog-footer">
          <oj-c-button
            label="Cancel"
            chroming="outlined"
            onojAction={resetForm}
          />
          <oj-c-button
            label="Add Task"
            chroming="callToAction"
            disabled={!canSubmit}
            onojAction={submit}
          />
        </div>
      </oj-c-dialog>
    </>
  );
}
