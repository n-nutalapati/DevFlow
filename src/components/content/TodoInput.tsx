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
import "oj-c/text-area";
import "oj-c/button";
import { PRIORITY_DATA, type SelectOption } from "./options";
import { getLocalTodayIso } from "./useTodos";
import type { NewTodo, Priority, TodoLinkOption } from "./types";

type Props = Readonly<{
  onAdd: (todo: NewTodo) => void;
  linkOptions: TodoLinkOption[];
}>;

export function TodoInput({ onAdd, linkOptions }: Props) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [text, setText] = useState("");
  const [description, setDescription] = useState("");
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
    setPriority("medium");
    setDueDate(getLocalTodayIso());
    setLinkedEntityKey("none");
  };

  const openDialog = () => {
    setText("");
    setDescription("");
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
          ?.linkedEntity ?? null
    });
    resetForm();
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
        width="460px"
        maxWidth="92vw"
        onojClose={resetForm}
      >
        <div slot="body">
          <oj-c-form-layout maxColumns={1} direction="column">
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
            <oj-c-text-area
              labelHint="Description"
              labelEdge="top"
              rows={3}
              placeholder="Add context, acceptance criteria, or implementation notes..."
              value={description}
              onrawValueChanged={(event) =>
                setDescription(event.detail.value ?? "")
              }
              onvalueChanged={(event) =>
                setDescription(event.detail.value ?? "")
              }
            />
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
          </oj-c-form-layout>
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
