/**
 * @license
 * Copyright (c) 2014, 2026, Oracle and/or its affiliates.
 * Licensed under The Universal Permissive License (UPL), Version 1.0
 * as shown at https://oss.oracle.com/licenses/upl/
 * @ignore
 */
import { h } from "preact";
import { useEffect, useState } from "preact/hooks";
import ArrayDataProvider = require("ojs/ojarraydataprovider");
import "oj-c/dialog";
import "oj-c/form-layout";
import "oj-c/input-text";
import "oj-c/select-single";
import "oj-c/input-date-picker";
import "oj-c/button";
import { PRIORITY_DATA, type SelectOption } from "./options";
import { convertDescriptionToSubtasks } from "./useTodos";
import type {
  Priority,
  Subtask,
  Todo,
  TodoLinkOption,
  TodoUpdate
} from "./types";
import { DescriptionEditor } from "./DescriptionEditor";

type Props = Readonly<{
  todo: Todo | null;
  linkOptions: TodoLinkOption[];
  onSave: (id: string, patch: TodoUpdate) => void;
  onClose: () => void;
}>;

export function TodoEditDialog({
  todo,
  linkOptions,
  onSave,
  onClose
}: Props) {
  const [text, setText] = useState("");
  const [description, setDescription] = useState("");
  const [subtasks, setSubtasks] = useState<Subtask[]>([]);
  const [priority, setPriority] = useState<Priority>("medium");
  const [dueDate, setDueDate] = useState<string | null>(null);
  const [linkedEntityKey, setLinkedEntityKey] = useState("none");
  const linkDataProvider = new ArrayDataProvider<string, TodoLinkOption>(
    linkOptions,
    { keyAttributes: "value" }
  );

  useEffect(() => {
    if (todo) {
      setText(todo.text);
      setDescription(todo.description);
      setSubtasks(todo.subtasks);
      setPriority(todo.priority);
      setDueDate(todo.dueDate);
      setLinkedEntityKey(
        linkOptions.find(
          (option) =>
            option.linkedEntity?.id === todo.linkedEntity?.id &&
            option.linkedEntity?.type === todo.linkedEntity?.type
        )?.value ?? "none"
      );
    }
  }, [todo, linkOptions]);

  const canSave = text.trim().length > 0;

  const handleSave = () => {
    if (!todo || !canSave) return;
    onSave(todo.id, {
      text: text.trim(),
      description: description.trim(),
      priority,
      dueDate,
      linkedEntity:
        linkOptions.find((option) => option.value === linkedEntityKey)
          ?.linkedEntity ?? null,
      subtasks
    });
    onClose();
  };

  const convertDescriptionLines = () => {
    const converted = convertDescriptionToSubtasks(description, subtasks);
    setDescription(converted.description);
    setSubtasks((previous) => [...previous, ...converted.subtasks]);
  };

  return (
    <oj-c-dialog
      opened={todo !== null}
      dialogTitle="Edit Task"
      cancelBehavior="icon"
      modality="modal"
      width="960px"
      maxWidth="96vw"
      onojClose={onClose}
    >
      <div slot="body">
        <div class="taskflow-task-form">
          <oj-c-input-text
            labelHint="Task"
            labelEdge="top"
            required={true}
            clearIcon="conditional"
            value={text}
            onrawValueChanged={(event) => setText(event.detail.value ?? "")}
            onvalueChanged={(event) => setText(event.detail.value ?? "")}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                handleSave();
              }
            }}
          />
          <DescriptionEditor
            id="edit-task-description"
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
                currently on this task
              </span>
            )}
          </div>
          <oj-c-select-single
            labelHint="Priority"
            labelEdge="top"
            data={PRIORITY_DATA}
            itemText={(ctx) => (ctx.data as SelectOption<Priority>).label}
            value={priority}
            onvalueChanged={(event) =>
              setPriority((event.detail.value as Priority) ?? "medium")
            }
          />
          <oj-c-input-date-picker
            labelHint="Due date"
            labelEdge="top"
            value={dueDate ?? undefined}
            onvalueChanged={(event) => setDueDate(event.detail.value ?? null)}
          />
          <oj-c-select-single
            labelHint="Link to"
            labelEdge="top"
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
        <oj-c-button label="Cancel" chroming="outlined" onojAction={onClose} />
        <oj-c-button
          label="Save Changes"
          chroming="callToAction"
          disabled={!canSave}
          onojAction={handleSave}
        />
      </div>
    </oj-c-dialog>
  );
}
