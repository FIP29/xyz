import { request } from './api.js'
import { modal, button, options, line, badge, campusName, clock, status, routeLabel } from './ui.js'

let trips = [],
  routes = [],
  drivers = [],
  buses = []
export async function dispatch() {
  ;[trips, routes, drivers, buses] = await Promise.all(
    ['schedules', 'routes', 'drivers', 'buses'].map((key) => request(key))
  )
  const tabs =
    '<div class="tabs">' +
    button('dispatch', 'Schedules', 'active', 'calendar-days') +
    button('stops', 'Stops & queues', '', 'users') +
    button('lines', 'Line counts', '', 'radio') +
    '</div>'
  const html = trips
    .sort((a, b) => a.arrivalTime.localeCompare(b.arrivalTime))
    .map((t) =>
      line(
        'Shuttle ' + t.bus.plateNumber.slice(-2) + ' · ' + routeLabel(t.route.name, t.inbound),
        (t.driver?.name || 'Unassigned') +
          ' · Arrives ' +
          clock(t.arrivalTime) +
          ' · Departs ' +
          clock(t.departureTime),
        badge(t.status) + button('edit', 'Edit', 'secondary', 'pencil', t.id)
      )
    )
    .join('')
  modal(
    'dispatch',
    'Supervisor panel',
    tabs +
      '<div class="line clean"><h3>Daily schedules</h3>' +
      button('edit', 'Add trip', 'primary', 'plus') +
      '</div>' +
      html +
      button('logout', 'Sign out', 'link', 'log-out'),
    true
  )
}
export function edit(id) {
  const t = trips.find((t) => t.id === id)
  function select(label, name, items, value) {
    return (
      '<label>' + label + '<select required name="' + name + '">' + options(items, value) + '</select></label>'
    )
  }
  const list = (options) => options.map((o) => [o.id, o.name || o.plateNumber])
  const fields =
    select('Shuttle', 'busId', list(buses), t?.bus.id) +
    select('Driver', 'driverId', list(drivers), t?.driver?.id) +
    select('City stop', 'routeId', list(routes.filter((r) => r.name !== campusName)), t?.route.id) +
    select(
      'Direction',
      'inbound',
      [
        [false, 'From campus'],
        [true, 'To campus'],
      ],
      t?.inbound
    ) +
    '<label>Arrival at origin<input required name="arrivalTime" type="time" value="' +
    (t?.arrivalTime.slice(0, 5) || '08:00') +
    '"></label>' +
    '<label>Departure<input required name="departureTime" type="time" value="' +
    (t?.departureTime.slice(0, 5) || '08:15') +
    '"></label>'
  modal(
    'edit',
    t ? 'Edit trip' : 'New trip',
    '<form id="trip" data-id="' +
      (id || '') +
      '"><div class="pair">' +
      fields +
      '</div>' +
      select('Dispatch status', 'status', Object.entries(status), t?.status || 'SCHEDULED') +
      '<p>Times use Dhaka local time. Setting a trip to En route starts the shuttle simulation.</p>' +
      '<div class="pair">' +
      button('dispatch', 'Cancel', 'secondary') +
      '<button class="primary">Save trip</button></div></form>'
  )
}
export async function saveTrip(form) {
  const id = form.dataset.id
  const body = Object.fromEntries(new FormData(form))
  body.inbound = body.inbound === 'true'
  await request('schedules' + (id ? '/' + id : ''), id ? 'PUT' : 'POST', body)
  await dispatch()
}
export async function stops() {
  const [all, counts] = await Promise.all([request('routes'), request('queue/counts')])
  routes = all
  const tabs =
    '<div class="tabs">' +
    button('dispatch', 'Schedules', '', 'calendar-days') +
    button('stops', 'Stops & queues', 'active', 'users') +
    button('lines', 'Line counts', '', 'radio') +
    '</div>'
  const html = all
    .sort((a, b) => Number(b.name === campusName) - Number(a.name === campusName))
    .map((r) => {
      const n = counts[r.id]
      const traffic =
        '<select aria-label="Traffic at ' +
        r.name +
        '" data-traffic="' +
        r.id +
        '">' +
        options(
          [
            ['LIGHT', 'Light'],
            ['MODERATE', 'Moderate'],
            ['HEAVY', 'Heavy'],
          ],
          r.traffic
        ) +
        '</select>'
      return line(
        r.name,
        n + ' checked in · ' + (r.active ? 'Open' : 'Closed'),
        traffic +
          '<button class="secondary" data-act="board" data-id="' +
          r.id +
          '" ' +
          (!n ? 'disabled' : '') +
          '>Board next</button>' +
          button('active', r.active ? 'Close stop' : 'Reopen', 'secondary', '', r.id)
      )
    })
    .join('')
  modal(
    'stops',
    'Supervisor panel',
    tabs +
      '<p>These queues track app check-ins. Use Line counts to publish physical headcounts by destination. Closing a stop prevents new check-ins.</p>' +
      html,
    true
  )
}
export async function stopAction(action, id, traffic) {
  const r = routes.find((r) => r.id === id)
  if (action === 'board') await request('queue/board/' + id, 'POST')
  else
    await request('routes/' + id, 'PUT', {
      active: action === 'active' ? !r.active : r.active,
      traffic: traffic || r.traffic,
    })
  await stops()
}
