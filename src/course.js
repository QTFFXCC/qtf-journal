// Loads the course (Methods + lessons) from /api/course with the signed-in user's token and runs it with the app's React.
// In dev it is imported directly; in the production build the course is not part of the public files at all.
import * as React from 'react'
import * as jsx from 'react/jsx-runtime'
import * as i18n from './i18n'
import * as sfx from './sfx'
import { sb } from './cloud'

export async function loadCourse() {
  if (import.meta.env.DEV) return import('./Methods')
  window.__QTF = { React, jsx, i18n, sfx }
  const { data } = await sb.auth.getSession()
  const r = await fetch('/api/course', { headers: { authorization: 'Bearer ' + (data.session?.access_token || '') } })
  if (!r.ok) throw new Error(r.status === 401 ? 'Sign in again to open the course' : 'The course could not load — try again')
  const code = await r.text()
  // eslint-disable-next-line no-new-func
  const mod = new Function(code + '\n;return QTFCourse')()
  return { default: mod.default || mod }
}
