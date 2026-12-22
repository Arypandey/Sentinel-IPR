// src/components/MonacoEditor.tsx — Code editor with Monaco + textarea fallback
// @monaco-editor/react use karta hai; agar load na ho toh textarea fallback dikhata hai.
// Hinglish: Monaco Editor load karta hai, agar wo load na ho toh plain textarea fallback ke taur par kaam karega.
//
// Fully controlled `value` prop:
//   - value prop is the single source of truth.
//   - User typing flows up via onChange → parent updates value → prop flows back down.
//   - We only call editor.setValue() when the external value actually differs from
//     what Monaco holds (tracked via a ref), so we never fight the user's cursor.
//   - `isUserEdit` ref guards against setValue resetting the cursor mid-keystroke.

import { useEffect, useRef, useCallback } from 'react'
import MonacoEditorReact from '@monaco-editor/react'

type MonacoLanguage =
  | 'javascript'
  | 'typescript'
  | 'python'
  | 'java'
  | 'cpp'
  | 'csharp'
  | 'go'
  | 'rust'
  | 'html'
  | 'css'
  | 'json'

interface MonacoEditorProps {
  value: string
  language: MonacoLanguage
  onChange: (value: string) => void
  height?: string
  readOnly?: boolean
}

export function MonacoEditor({
  value,
  language,
  onChange,
  height = '500px',
  readOnly = false,
}: MonacoEditorProps) {
  const Editor = MonacoEditorReact
  const editorRef = useRef<any>(null)
  const onChangeRef = useRef(onChange)
  onChangeRef.current = onChange

  // Last value we pushed into Monaco — avoids redundant setValue() that jumps the cursor.
  const monacoValueRef = useRef(value)

  // True while the edit originated from the user typing in Monaco,
  // so the external value sync doesn't clobber the cursor.
  const isUserEditRef = useRef(false)

  // Keep onChange ref stable; propagate user edits to parent.
  const onChangeEditor = useCallback(
    (newValue: string | undefined) => {
      if (newValue === undefined || newValue === null) return
      isUserEditRef.current = true
      monacoValueRef.current = newValue
      onChangeRef.current(newValue)
      // Let the external sync skip this round-trip.
      setTimeout(() => {
        isUserEditRef.current = false
      }, 0)
    },
    [],
  )

  // Sync external value into Monaco only when it actually differs and wasn't a user edit.
  useEffect(() => {
    const editor = editorRef.current
    if (!editor || isUserEditRef.current) return
    if (editor.getValue() !== value) {
      editor.setValue(value)
      monacoValueRef.current = value
    }
  }, [value])

  // Fallback textarea while Monaco loads (or on load failure)
  if (!Editor) {
    return (
      <textarea
        className="w-full h-full p-4 font-mono text-sm resize-none outline-none block"
        style={{ height }}
        value={value}
        onChange={(e) => onChangeEditor(e.target.value)}
        disabled={readOnly}
        spellCheck={false}
      />
    )
  }

  return (
    <Editor
      height={height}
      language={language}
      theme="vs-dark"
      value={value}
      onChange={onChangeEditor}
      onMount={(editor: any) => {
        editorRef.current = editor
        monacoValueRef.current = value
        editor.setValue(value)
      }}
      options={{
        selectOnLineNumbers: true,
        minimap: { enabled: true },
        roundedSelection: false,
        scrollBeyondLastLine: false,
        readOnly,
        fontSize: 14,
        lineNumbers: 'on',
        wordWrap: 'on',
      }}
    />
  )
}
