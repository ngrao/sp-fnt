/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";
import { CKEditor } from "@ckeditor/ckeditor5-react";
import ClassicEditor from "@ckeditor/ckeditor5-build-classic";
import { useEffect, useRef } from "react";
type CustomEditorProps = {
  value?: string;
  onChange?: (data: string) => void;
};

export default function CustomEditor({ value = "", onChange }: CustomEditorProps) {
  const editorRef = useRef<any>(null);
  const lastValueRef = useRef<string>(value);
  // ✅ If parent changes value (Auto-fill), push it into CKEditor
  useEffect(() => {
    const editor = editorRef.current;
    if (!editor) {
      lastValueRef.current = value;
      return;
    }

    const current = editor.getData?.() ?? "";
    if (value !== current) {
      editor.setData(value);
    }
    lastValueRef.current = value;
    console.log(editor, current, "DSSYHDGUISDUUI");
  }, [value]);
  return (
    <CKEditor
      editor={ClassicEditor}
      data={value}
      config={{
        toolbar: ["undo", "redo", "|", "bold", "italic", "underline", "|", "bulletedList", "numberedList"],
        licenseKey: "GPL",
      }}
      onChange={(_, editor) => onChange?.(editor.getData())}
    />
  );
}
