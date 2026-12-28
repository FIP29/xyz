import { request } from './api.js'
import { icon, paint } from './icons.js'
import { $, button, dialog, modal, routeLabel } from './ui.js'

let board,
  received,
  pending = 0,
  inbound = false,
  managing = false,
  offline = false
const seats = (n) => n + (n === 1 ? ' seat' : ' seats')
const busText = (n) => n + (n === 1 ? ' bus' : ' buses')
const clock = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Dhaka' })
function age(row) {
  return board.serverTime - row.observedAt + Date.now() - received
}
function reading(row) {
  if (offline) return { ...row, waiting: null }
  if (row.waiting != null && age(row) >= board.validMillis)
    return { ...row, state: 'STALE', waiting: null, seatsLeft: null }
  return row
}
function result(r) {
  switch (r.state) {
    case 'SHORT':
      return ['tight', seats(r.shortage) + ' short', 'Wait for another bus']
    case 'FULL':
      return ['tight', 'No extra seats', 'Wait for another bus']
    case 'ROOM':
      return ['room', seats(r.surplus) + ' spare', 'Room after this line']
    case 'CLOSED':
      return ['quiet', 'Stop closed', '']
    case 'CHANGED':
      return ['quiet', 'Recount needed', 'Boarding changed']
    case 'STALE':
      return ['quiet', 'Count expired', 'Check again later']
    case 'NO_BUS':
      return ['quiet', 'No bus boarding', '']
    default:
      return ['quiet', r.busCount ? 'Count pending' : 'No bus boarding', '']
  }
}
function stamp(r) {
  if (r.observedAt == null) return 'No count yet'
  if (r.waiting == null) return 'Last count ' + clock.format(r.observedAt)
  const minutes = Math.floor(age(r) / 60000)
  return minutes > 0 ? minutes + ' min ago' : 'Just updated'
}
function rowHtml(raw) {
  const r = reading(raw)
  const [tone, title, hint] = result(r)
  const action = managing
    ? button('count-line', 'Count', 'secondary', 'pencil', r.routeId)
    : button('route', '<span>Map</span>', 'map-link', 'map', r.route)
  return `<div class="line-entry ${tone}" data-route="${r.route}">
    <div class="line-destination"><strong>${r.route}</strong><small>${busText(r.busCount) + ' boarding'}</small></div>
    <div class="line-figure"><strong>${r.waiting ?? '—'}</strong><small><span>In line · </span>${stamp(r)}</small></div>
    <div class="line-figure"><strong>${r.busCount ? (r.seatsLeft ?? '—') : 0}</strong><small><span>Free · </span>${r.capacity + ' total'}</small></div>
    <div class="line-verdict"><b>${title}</b>${hint ? '<small>' + hint + '</small>' : ''}</div>
    <div class="line-action">${managing && r.state === 'CLOSED' ? '' : action}</div>
  </div>`
}
const lastMarkup = new WeakMap()
function replace(el, html) {
  if (!el || lastMarkup.get(el) === html) return
  lastMarkup.set(el, html)
  el.innerHTML = html
  paint()
}
function render() {
  const shortcut = $('#line-shortcut')
  const featured = board?.lines
    .filter((r) => !r.inbound && r.busCount && r.waiting != null)
    .map(reading)
    .filter((r) => r.waiting != null)
    .sort((a, b) => b.shortage - a.shortage)[0]
  const title = featured ? featured.route + ' · ' + result(featured)[1] : 'Check shuttle lines'
  const sub = featured
    ? featured.waiting + ' waiting · ' + seats(featured.seatsLeft) + ' free'
    : 'Compare waiting students and free seats'
  replace(
    shortcut,
    `<span class="line-symbol">${icon('users')}</span><span class="details"><strong>${title}</strong><small>${sub}</small></span>${icon('chevron-right')}`
  )
  if (!dialog.open || dialog.dataset.view !== 'lines') return
  const list = $('#line-results')
  if (!board || offline) {
    replace(
      list,
      offline
        ? '<p role="alert">Line updates are unavailable. Retrying…</p>'
        : '<p>Checking boarding buses…</p>'
    )
    return
  }
  const rows = board.lines
    .filter((r) => r.inbound === inbound)
    .sort((a, b) => b.busCount - a.busCount || a.routeId - b.routeId)
  const header = `<div class="line-columns"><span>${inbound ? 'From' : 'Destination'}</span><span>In line</span><span>Free seats</span><span>If you join now</span><span></span></div>`
  replace(list, header + rows.map(rowHtml).join(''))
}
export async function syncLines() {
  const current = ++pending
  try {
    const next = await request('lines')
    if (current !== pending) return
    board = next
    received = Date.now()
    offline = false
  } catch {
    if (current !== pending) return
    offline = true
  }
  render()
}
setInterval(() => {
  if (!document.hidden) {
    if (offline) syncLines()
    else render()
  }
}, 10000)
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) syncLines()
})

export function showLines(direction, supervisor, demo) {
  inbound = direction
  managing = supervisor
  const title = supervisor ? 'Manage shuttle lines' : 'Shuttle lines'
  const tabs =
    '<div class="tabs direction">' +
    button('from-uiu', 'From UIU', !inbound ? 'active' : '', 'graduation-cap') +
    button('to-uiu', 'To UIU', inbound ? 'active' : '', 'map-pin') +
    '</div>'
  modal(
    'lines',
    title,
    tabs +
      '<div class="line-intro"><strong>' +
      (inbound ? 'City stops → UIU Campus' : 'UIU Campus → City stops') +
      '</strong>' +
      (demo ? '<span class="badge BOARDING">Demo data</span>' : '') +
      '</div>' +
      '<div id="line-results" aria-live="polite"></div>' +
      '<p class="line-footnote">' +
      (supervisor ? 'Count people still in the physical line and passengers already on each bus. ' : '') +
      'Supervisor counts expire after 10 minutes. Free seats exclude passengers on board. App check-ins are separate and do not reserve seats.</p>' +
      '<div class="line-footer">' +
      (supervisor
        ? button('dispatch', 'Schedules', 'secondary', 'calendar-days')
        : button('schedule', 'Schedule', 'secondary', 'calendar-days')) +
      button('refresh-lines', 'Refresh', 'link', 'radio') +
      '</div>',
    true
  )
  render()
  return syncLines()
}
export async function editLine(routeId) {
  const direction = inbound
  const url = 'lines/' + routeId + '?inbound=' + direction
  const { revision, line, coaches } = await request(url)
  if (!dialog.open || dialog.dataset.view !== 'lines' || direction !== inbound) return
  const countInput = (name, value, max) =>
    `<input type="number" inputmode="numeric" name="${name}" min="0" max="${max}" step="1" required value="${value ?? ''}" placeholder="Count">`
  const fields = coaches
    .map(
      (c) =>
        `<div class="boarding-input"><label class="onboard"><span>Shuttle ${c.plate.slice(-2)}<small>${c.capacity} seats</small></span>${countInput(c.key, c.boarded, c.capacity)}</label>
        <button type="button" class="secondary move-one" aria-label="Move one student to Shuttle ${c.plate.slice(-2)}">Board 1</button></div>`
    )
    .join('')
  modal(
    'line-edit',
    routeLabel(line.route, inbound),
    `<form id="headcount" data-url="${url}" data-revision="${revision}">
    <label>Students still in line${countInput('waiting', line.waiting, 99999)}</label>
    <p>Exclude anyone who has boarded. Enter 0 for an empty line.</p>
    ${fields ? '<h3>Passengers on board</h3>' + fields + '<p>Board 1 moves one person from the line onto that bus. Publish to update the board.</p>' : '<p>No bus is boarding. You can still report the number waiting.</p>'}
    <output id="line-preview" class="note" aria-live="polite"></output>
    <div class="pair">${button('back-lines', 'Cancel', 'secondary')}<button class="primary">Publish count</button></div></form>`
  )
  const form = $('#headcount')
  const inputs = Array.from(form.querySelectorAll('input'))
  const moves = Array.from(form.querySelectorAll('.move-one'))
  moves.forEach((btn, i) =>
    btn.addEventListener('click', () => {
      inputs[0].stepDown()
      inputs[i + 1].stepUp()
      preview()
    })
  )
  function preview() {
    moves.forEach((btn, i) => {
      const on = inputs[i + 1]
      btn.disabled =
        !inputs[0].validity.valid ||
        !on.validity.valid ||
        inputs[0].valueAsNumber < 1 ||
        on.valueAsNumber >= Number(on.max)
    })
    const valid = inputs.every((el) => el.validity.valid)
    const free = line.capacity - inputs.slice(1).reduce((n, el) => n + el.valueAsNumber, 0)
    const diff = free - inputs[0].valueAsNumber
    $('#line-preview').textContent = !valid
      ? 'Enter all counts to see the seat estimate.'
      : !coaches.length
        ? 'No seats available right now.'
        : seats(free) +
          ' free · ' +
          (diff < 0 ? seats(-diff) + ' short' : diff === 0 ? 'No extra seats' : seats(diff) + ' spare')
  }
  form.addEventListener('input', preview)
  preview()
}
export async function saveCount(form, demo) {
  const { waiting, ...onboard } = Object.fromEntries(new FormData(form))
  const boarded = Object.fromEntries(Object.entries(onboard).map(([key, value]) => [key, Number(value)]))
  await request(form.dataset.url, 'PUT', { revision: +form.dataset.revision, waiting: +waiting, boarded })
  if (dialog.open && form.isConnected) await showLines(inbound, true, demo)
}
export function currentDirection() {
  return inbound
}
