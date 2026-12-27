import { icon, paint } from './icons.js'
export const $ = (s) => document.querySelector(s)
export const dialog = $('dialog')
export const campusName = 'UIU Campus'
export const shuttle = (s) => 'Shuttle ' + s.plate.slice(-2)
export const status = {
  DEPARTED: 'En route',
  BOARDING: 'Boarding',
  SCHEDULED: 'Scheduled',
  ARRIVED: 'Arrived',
  DELAYED: 'Delayed',
}
export const badge = (s) => '<span class="badge ' + s + '">' + (status[s] || s) + '</span>'
export const routeLabel = (name, inbound) => (inbound ? name + ' → ' + campusName : campusName + ' → ' + name)
export const options = (values, current) =>
  values
    .map(
      ([key, value]) =>
        '<option value="' + key + '" ' + (key === current ? 'selected' : '') + '>' + value + '</option>'
    )
    .join('')
export const clock = (t) =>
  ((Number(t.slice(0, 2)) + 11) % 12) + 1 + t.slice(2, 5) + (Number(t.slice(0, 2)) < 12 ? ' AM' : ' PM')
export const button = (action, text, kind = 'primary', i = '', id = '') =>
  '<button type="button" data-act="' +
  action +
  '" data-id="' +
  id +
  '" class="' +
  kind +
  '">' +
  (i ? icon(i) : '') +
  text +
  '</button>'
export const line = (head, sub, end = '', action = '', id = '') => {
  const tag = action ? 'button' : 'div'
  return (
    '<' +
    tag +
    ' class="line" ' +
    (action ? 'data-act="' + action + '" data-id="' + id + '"' : '') +
    '><div class="details"><strong>' +
    head +
    '</strong><small>' +
    sub +
    '</small></div>' +
    end +
    '</' +
    tag +
    '>'
  )
}
export function modal(view, title, html, wide = false) {
  if (!dialog.open || !dialog.dataset.view.startsWith(view)) dialog.scrollTop = 0
  dialog.dataset.view = view
  dialog.classList.toggle('wide', wide)
  dialog.setAttribute('aria-label', title)
  $('#content').innerHTML =
    '<div class="dialog-head"><h2>' +
    title +
    '</h2><button class="icon" data-act="close" aria-label="Close">' +
    icon('x') +
    '</button></div>' +
    html +
    '<div role="alert" class="error"></div>'
  paint()
  if (!dialog.open) dialog.showModal()
}
let timer
export function notify(message) {
  const n = $('#notice')
  n.hidden = false
  n.textContent = message
  clearTimeout(timer)
  timer = setTimeout(() => (n.hidden = true), 3700)
}
export function report(error) {
  if (dialog.open && $('.error')) $('.error').textContent = error.message
  else notify(error.message)
}
export function portrait(female) {
  const top = female ? '#188582' : '#f65b17'
  return (
    '<svg viewBox="0 0 80 110" aria-hidden="true"><ellipse cx="40" cy="104" rx="25" ry="4" fill="#dce2e7"/><path fill="#28384d" d="M24 60h32l-3 44H42l-2-31-2 31H27Z"/><path fill="#ad6747" d="M17 45h46v25h-8V50H25v20h-8Z"/><path d="M24 35h32l8 17H53l3 16H24l3-16H16Z" fill="' +
    top +
    '"/><path d="M26 36l4 22M54 36l-4 22" stroke="#223244" stroke-width="5"/><path fill="#352823" d="' +
    (female ? 'M23 44V17Q23 2 40 2t17 15v27Z' : 'M25 23V8L46 2l10 6v15Z') +
    '"/><path fill="#bb7951" d="M26 17l18-6 10 7v10l-9 10H35l-9-10Z"/><path stroke="#281d1b" stroke-width="3" d="M34 20v4m12-4v4"/><path d="M25 104h14m2 0h14" stroke="#fff" stroke-width="5"/></svg>'
  )
}
