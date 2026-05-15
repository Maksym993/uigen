import { render, screen } from "@testing-library/react";
import { describe, test, expect } from "vitest";
import { ToolInvocationBadge } from "../ToolInvocationBadge";

function badge(toolName: string, args: Record<string, any>, state = "result", result: any = "ok") {
  return render(<ToolInvocationBadge toolName={toolName} args={args} state={state} result={result} />);
}

describe("ToolInvocationBadge", () => {
  test("str_replace_editor create", () => {
    badge("str_replace_editor", { command: "create", path: "/App.jsx" });
    expect(screen.getByText("Creating /App.jsx")).toBeDefined();
  });

  test("str_replace_editor str_replace", () => {
    badge("str_replace_editor", { command: "str_replace", path: "/App.jsx" });
    expect(screen.getByText("Editing /App.jsx")).toBeDefined();
  });

  test("str_replace_editor insert", () => {
    badge("str_replace_editor", { command: "insert", path: "/App.jsx" });
    expect(screen.getByText("Editing /App.jsx")).toBeDefined();
  });

  test("str_replace_editor view", () => {
    badge("str_replace_editor", { command: "view", path: "/App.jsx" });
    expect(screen.getByText("Viewing /App.jsx")).toBeDefined();
  });

  test("str_replace_editor undo_edit", () => {
    badge("str_replace_editor", { command: "undo_edit", path: "/App.jsx" });
    expect(screen.getByText("Undoing edit in /App.jsx")).toBeDefined();
  });

  test("file_manager rename", () => {
    badge("file_manager", { command: "rename", path: "/old.jsx", new_path: "/new.jsx" });
    expect(screen.getByText("Renaming /old.jsx → /new.jsx")).toBeDefined();
  });

  test("file_manager delete", () => {
    badge("file_manager", { command: "delete", path: "/App.jsx" });
    expect(screen.getByText("Deleting /App.jsx")).toBeDefined();
  });

  test("unknown tool falls back to tool name", () => {
    badge("unknown_tool", {});
    expect(screen.getByText("unknown_tool")).toBeDefined();
  });

  test("pending state shows spinner", () => {
    render(<ToolInvocationBadge toolName="str_replace_editor" args={{ command: "create", path: "/App.jsx" }} state="pending" />);
    expect(screen.getByTestId("status-pending")).toBeDefined();
  });

  test("result state shows green dot", () => {
    badge("str_replace_editor", { command: "create", path: "/App.jsx" }, "result", "ok");
    expect(screen.getByTestId("status-done")).toBeDefined();
  });
});
