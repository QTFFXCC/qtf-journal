// Deterrents for students (role 'student'): no context menu, no devtools / view-source / save-page shortcuts, no dragging images out.
// A browser can always open its devtools from the menu — this only raises the bar; the watermark in Protected makes leaks traceable.
const isField = t => !!t?.closest?.('input,textarea,select,[contenteditable="true"]')
const DEV = new Set(['KeyI', 'KeyJ', 'KeyC', 'KeyK'])

export function startGuard() {
  const onKey = e => {
    const mod = e.ctrlKey || e.metaKey, c = e.code
    const block = c === 'F12'
      || (mod && e.shiftKey && DEV.has(c))                       // Ctrl+Shift+I/J/C/K
      || (e.metaKey && e.altKey && (DEV.has(c) || c === 'KeyU'))  // Cmd+Opt+I/J/C/U on Mac
      || (mod && !e.shiftKey && (c === 'KeyU' || c === 'KeyS'))   // view source, save page
    if (block) { e.preventDefault(); e.stopPropagation() }
  }
  const onMenu = e => { if (!isField(e.target)) e.preventDefault() }
  const onDrag = e => { if (e.target?.tagName === 'IMG') e.preventDefault() }
  addEventListener('keydown', onKey, true); addEventListener('contextmenu', onMenu, true); addEventListener('dragstart', onDrag, true)
  return () => { removeEventListener('keydown', onKey, true); removeEventListener('contextmenu', onMenu, true); removeEventListener('dragstart', onDrag, true) }
}
