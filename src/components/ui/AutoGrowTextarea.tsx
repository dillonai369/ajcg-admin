"use client";

import { TextareaHTMLAttributes, useEffect, useRef } from "react";

/**
 * A textarea that is as tall as its text — no inner scrollbar, no cut-off.
 *
 * Used where a single-line <input> used to hide most of what was typed (a long
 * post title showed its first ~35 characters) and where fixed three-row boxes
 * made a long paragraph scroll inside a tiny window.
 */
export default function AutoGrowTextarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const { className = "", value, rows = 1, ...rest } = props;
  const ref = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [value]);

  return (
    <textarea
      ref={ref}
      rows={rows}
      value={value}
      className={`resize-none overflow-hidden ${className}`}
      {...rest}
    />
  );
}
