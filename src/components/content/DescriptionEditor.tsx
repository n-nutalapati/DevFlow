/**
 * @license
 * Copyright (c) 2014, 2026, Oracle and/or its affiliates.
 * Licensed under The Universal Permissive License (UPL), Version 1.0
 * as shown at https://oss.oracle.com/licenses/upl/
 * @ignore
 */
import { h } from "preact";
import { useRef } from "preact/hooks";
import "oj-c/button";

type Props = Readonly<{
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  rows?: number;
}>;

export function DescriptionEditor({
  id,
  label,
  value,
  onChange,
  placeholder,
  rows = 8
}: Props) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const updateText = (
    nextValue: string,
    selectionStart: number,
    selectionEnd: number
  ) => {
    onChange(nextValue);
    requestAnimationFrame(() => {
      const textarea = textareaRef.current;
      if (!textarea) return;
      textarea.focus();
      textarea.setSelectionRange(selectionStart, selectionEnd);
    });
  };

  const wrapSelection = (marker: string) => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selected = value.slice(start, end);
    const nextValue =
      value.slice(0, start) +
      marker +
      selected +
      marker +
      value.slice(end);
    const selectionStart = start + marker.length;
    const selectionEnd = selectionStart + selected.length;
    updateText(
      nextValue,
      selected ? selectionStart : selectionEnd,
      selectionEnd
    );
  };

  const prefixLines = (numbered: boolean) => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    const start = value.lastIndexOf("\n", textarea.selectionStart - 1) + 1;
    const lineBreak = value.indexOf("\n", textarea.selectionEnd);
    const end = lineBreak === -1 ? value.length : lineBreak;
    const lines = value.slice(start, end).split("\n");
    let number = 0;
    const formattedLines = lines.map((line) => {
      const content = line.replace(/^\s*(?:[-*]\s+|\d+\.\s+)/, "");
      if (!content.trim()) return line;
      if (numbered) {
        number += 1;
        return `${number}. ${content}`;
      }
      return `- ${content}`;
    });
    const replacement = formattedLines.join("\n");
    const nextValue = value.slice(0, start) + replacement + value.slice(end);
    updateText(nextValue, start, start + replacement.length);
  };

  return (
    <div class="taskflow-description-editor">
      <label class="taskflow-description-label" for={id}>
        {label}
      </label>
      <div
        class="taskflow-description-toolbar"
        role="toolbar"
        aria-label="Description formatting"
      >
        <oj-c-button
          label="Bold"
          chroming="outlined"
          title="Bold selected text"
          onojAction={() => wrapSelection("**")}
        />
        <oj-c-button
          label="Highlight"
          chroming="outlined"
          title="Highlight selected text"
          onojAction={() => wrapSelection("==")}
        />
        <oj-c-button
          label="Bullets"
          chroming="outlined"
          title="Format selected lines as a bulleted list"
          onojAction={() => prefixLines(false)}
        />
        <oj-c-button
          label="Numbered"
          chroming="outlined"
          title="Format selected lines as a numbered list"
          onojAction={() => prefixLines(true)}
        />
      </div>
      <textarea
        id={id}
        ref={textareaRef}
        class="taskflow-description-input"
        rows={rows}
        placeholder={placeholder ?? ""}
        value={value}
        onInput={(event) => onChange(event.currentTarget.value)}
      />
      <span class="taskflow-description-hint">
        Select text before using Bold or Highlight. Use the list buttons to
        format lines.
      </span>
    </div>
  );
}

function renderInlineFormatting(text: string) {
  return text.split(/(\*\*[^*\n]+\*\*|==[^=\n]+==)/g).map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return <strong key={index}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith("==") && part.endsWith("==")) {
      return <mark key={index}>{part.slice(2, -2)}</mark>;
    }
    return part;
  });
}

export function renderFormattedDescription(description: string) {
  const lines = description.split("\n");
  return (
    <span class="taskflow-formatted-text">
      {lines.map((line, index) => {
        const bullet = line.match(/^(\s*)[-*]\s+(.*)$/);
        const numbered = line.match(/^(\s*)(\d+\.)\s+(.*)$/);
        return (
          <span key={index}>
            {bullet ? (
              <>
                {bullet[1]}<span class="taskflow-description-bullet">• </span>
                {renderInlineFormatting(bullet[2])}
              </>
            ) : numbered ? (
              <>
                {numbered[1]}{numbered[2]} {renderInlineFormatting(numbered[3])}
              </>
            ) : (
              renderInlineFormatting(line)
            )}
            {index < lines.length - 1 && <br />}
          </span>
        );
      })}
    </span>
  );
}
