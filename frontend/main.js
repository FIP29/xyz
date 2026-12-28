import { icon, paint } from './icons.js'
import { identify, request, login, logout } from './api.js'
import { connect } from './socket.js'
import {
  $,
  dialog,
  campusName,
  shuttle,
  status,
  badge,
  routeLabel,
  clock,
  button,
  line,
  modal,
  notify,
  report,
  portrait,
} from './ui.js'
import * as admin from './supervisor.js'
import { showLines, syncLines, editLine, saveCount, currentDirection } from './lines.js'

const mobile = () => innerWidth <= 800 || innerHeight < 590
let user = { role: 'GUEST' },
  signals = [],
  paths = {},
  routes = [],
  queue = {},
  campus,
  geo,
  station,
  geoPromise
let streamId = 0,
  connected = false,
  disconnect,
  mode = 'campus',
  tracking = null,
  mapRoute = '',
  afterLogin = 'account',
  afterId,
  selectedId,
  expanded = ''
const signed = () => user.role !== 'GUEST'
const student = () => user.role === 'STUDENT'
const supervisor = () => user.role === 'SUPERVISOR'
const now = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Dhaka' })
function showTime() {
  $('time').textContent = now.format(new Date())
}
showTime()
setInterval(showTime, 15000)
function fold(value) {
  $('#feed').classList.toggle('fold', value)
  $('.feed-title').setAttribute('aria-expanded', !value)
}
fold(mobile())
paint()
function setMode(value) {
  mode = value
  $('main').className = value
  $('#scene').hidden = value === 'geo'
  $('#map').hidden = value !== 'geo'
  $('#exit').hidden = $('#joystick').hidden = value !== 'walk'
  $('#tracking').hidden = value !== 'geo' || (!tracking && !mapRoute)
  campus?.active(value !== 'geo')
  for (const n of document.querySelectorAll('nav button')) {
    const selected = n.dataset.act === (value === 'geo' ? 'map' : 'campus')
    n.classList.toggle('active', selected)
    if (selected) n.setAttribute('aria-current', 'page')
    else n.removeAttribute('aria-current')
  }
}
function coachInfo(s) {
  const dest = s.inbound ? campusName : s.route
  return s.status === 'DEPARTED'
    ? s.minutes + ' min to ' + dest
    : s.status === 'BOARDING'
      ? 'Boarding for ' + dest
      : s.status === 'DELAYED'
        ? 'Delayed to ' + dest
        : 'At ' + dest
}
function renderFeed(items) {
  signals = items
  const rows =
    items
      .map(
        (s) =>
          '<button class="row" data-act="shuttle" data-id="' +
          s.id +
          '"><span class="thumb"><img src="/coach.svg" alt=""></span>' +
          '<span class="details"><strong>' +
          shuttle(s) +
          '</strong><small>' +
          icon('map-pin') +
          s.location +
          '</small></span>' +
          badge(s.status) +
          '</button>'
      )
      .join('') || '<p class="empty">No shuttles are running right now.</p>'
  if (expanded !== rows) {
    $('#list').innerHTML = rows
    expanded = rows
    paint()
  }
  station = campus?.feed(items)
  $('.station').hidden = !station
  if (station) $('.station span').textContent = shuttle(station)
  if (geo && mode === 'geo') {
    const target = signals.find((s) => s.id === tracking)
    if (target && target.route !== mapRoute) {
      mapRoute = target.route
      geo.select(mapRoute, tracking)
    }
    geo.update(signals)
    if (tracking && !signals.some((s) => s.id === tracking)) {
      tracking = null
      geo.select(mapRoute, null)
    }
    trackingLabel()
  }
  if (dialog.open && dialog.dataset.view === 'shuttle') updateDetail()
  if (dialog.open && dialog.dataset.view === 'student') refreshApproaching()
}
function trackingLabel() {
  const s = signals.find((s) => s.id === tracking)
  $('#tracking').hidden = !s && !mapRoute
  if (s || mapRoute) {
    $('#tracking').innerHTML =
      (s ? '<b>' + shuttle(s) + '</b>' + coachInfo(s) : 'UIU Campus ↔ ' + mapRoute) + icon('x')
    paint()
  }
}
async function getSignals() {
  renderFeed(await request(signed() ? 'positions' : 'feed'))
}
async function operational() {
  if (!signed()) {
    routes = []
    queue = {}
    return
  }
  ;[routes, queue] = await Promise.all([request('routes'), student() ? request('queue/me') : {}])
}
async function event(type, data) {
  if (type === 'FLEET') {
    renderFeed(data)
    return
  }
  if (['SYNC', 'SCHEDULE', 'STOPS', 'LINES'].includes(type)) await syncLines()
  if (!signed() || type === 'LINES') return
  await operational()
  if (!dialog.open) return
  const view = dialog.dataset.view
  if (view === 'student') studentPanel()
  if (view === 'queue') chooseStop()
  if (view === 'schedule') await timetable()
  if (view === 'dispatch' && type !== 'QUEUE') await admin.dispatch()
  if (view === 'stops') await admin.stops()
}
function stream() {
  const current = ++streamId
  if (disconnect) disconnect()
  disconnect = connect(
    signed(),
    (t, d) => event(t, d).catch(report),
    (state) => {
      if (current !== streamId) return
      connected = state
      $('#online').classList.toggle('off', !state)
      $('#online').textContent = state ? 'Live demo' : 'Sync'
      if (state) {
        getSignals().catch(report)
        event('SYNC').catch(report)
      }
    }
  )
}
setInterval(() => {
  if (!connected && !document.hidden) {
    getSignals().catch(() => {})
    event('SYNC').catch(() => {})
  }
}, 6500)
function setUser(data) {
  user = data
  $('#account').innerHTML = signed()
    ? icon(supervisor() ? 'shield-check' : 'user-round') + (student() ? 'My stop' : 'Supervisor')
    : icon('log-in') + 'Sign in'
  paint()
}
function auth(role = 'student') {
  const sup = role === 'supervisor'
  const tabs =
    '<div class="tabs">' +
    button('student-login', 'Student', sup ? '' : 'active', 'user-round') +
    button('supervisor-login', 'Supervisor', sup ? 'active' : '', 'shield-check') +
    '</div>'
  const demo = user.demo
    ? '<div class="note"><b>Demo access</b><br>' +
      (sup ? 'admin &nbsp; / &nbsp; admin123' : '011231001 &nbsp; / &nbsp; student123') +
      ' &nbsp; ' +
      button('fill', 'Fill in', 'link') +
      '</div>'
    : ''
  modal(
    'login',
    'Sign in',
    tabs +
      '<form id="login" data-role="' +
      role +
      '"><label>' +
      (sup ? 'Username' : 'Student ID') +
      '<input name="username" autocomplete="username" required ' +
      (sup
        ? 'placeholder="Supervisor username"'
        : 'inputmode="numeric" pattern="[0-9]{9}" maxlength="9" placeholder="9-digit student ID"') +
      '></label><label>Password<input name="password" type="password" required autocomplete="current-password" placeholder="Enter password"></label><button class="primary">Sign in ' +
      icon('arrow-right') +
      '</button></form>' +
      demo +
      '<p class="login-note">UIU Shuttle Simulator · Simulated vehicle positions</p>'
  )
}
function gate(action, id) {
  if (signed()) return true
  afterLogin = action
  afterId = id
  auth()
  return false
}
async function account() {
  if (!gate('account')) return
  if (supervisor()) return admin.dispatch()
  await operational()
  studentPanel()
}
function chosen() {
  return routes.find((r) => r.id === queue.routeId)
}
function approaching() {
  const stop = chosen()
  if (!stop) return ''
  const available = signals
    .filter((s) => stop.name === campusName || s.route === stop.name)
    .sort(
      (a, b) =>
        Number(b.inbound === (stop.name === campusName)) - Number(a.inbound === (stop.name === campusName)) ||
        a.minutes - b.minutes
    )
  return (
    available
      .map((s) =>
        line(
          shuttle(s) + ' · ' + coachInfo(s),
          s.location,
          badge(s.status) + icon('chevron-right'),
          'track',
          s.id
        )
      )
      .join('') || '<p>No active shuttle for this stop. Check the schedule for the next trip.</p>'
  )
}
function refreshApproaching() {
  const a = $('#approaching')
  if (a && a.dataset.current !== approaching()) {
    a.dataset.current = approaching()
    a.innerHTML = a.dataset.current
    paint()
  }
}
function studentPanel() {
  const stop = chosen()
  const content = stop
    ? '<div class="note"><h3>' +
      stop.name +
      '</h3>Queue position (app only) ' +
      queue.position +
      ' of ' +
      queue.count +
      ' · ' +
      (stop.active ? stop.traffic.toLowerCase() + ' traffic' : 'Stop closed') +
      '</div>' +
      '<div class="pair">' +
      button('queue', 'Change stop', 'secondary', 'map-pin') +
      button('leave', 'Leave queue', 'secondary') +
      '</div><div id="approaching"></div>'
    : '<p>Check the physical line before you go. Checking in lets you follow your stop but does not reserve a seat.</p>' +
      button('queue', 'Choose my stop', 'primary', 'map-pin')
  modal(
    'student',
    'My stop',
    '<div class="stack">' +
      content +
      button('lines', 'Check shuttle lines', 'secondary', 'users') +
      button('schedule', 'Daily schedule', 'secondary', 'calendar-days') +
      '<div class="line clean"><p>Student ' +
      user.username +
      '</p>' +
      button('logout', 'Sign out', 'link', 'log-out') +
      '</div></div>'
  )
  refreshApproaching()
}
function chooseStop() {
  const all = routes.slice().sort((a, b) => Number(b.name === campusName) - Number(a.name === campusName))
  modal(
    'queue',
    'Choose a stop',
    '<p>Tap an open stop to join. Changing stops moves you to the end of the new queue.</p>' +
      all
        .map((r) =>
          line(
            r.name,
            r.active ? r.traffic.toLowerCase() + ' traffic' : 'Closed',
            r.id === queue.routeId ? icon('check') : r.active ? icon('chevron-right') : '',
            r.active ? 'join' : '',
            r.id
          )
        )
        .join('')
  )
}
async function timetable() {
  if (!gate('schedule')) return
  const trips = await request('schedules')
  const content = trips
    .sort((a, b) => a.arrivalTime.localeCompare(b.arrivalTime))
    .map((t) => {
      const name = t.route.name || t.route
      const live = signals.find((s) => s.id === t.id)
      return line(
        shuttle({ plate: t.bus?.plateNumber || t.plate }) +
          ' · ' +
          routeLabel(name, live?.inbound ?? t.inbound),
        'Arrives ' + clock(t.arrivalTime) + ' · Departs ' + clock(t.departureTime),
        badge(t.status) + icon('chevron-right'),
        live ? 'shuttle' : 'route',
        live ? t.id : name
      )
    })
    .join('')
  modal(
    'schedule',
    'Daily schedule',
    '<p>Arrival and departure at the starting stop, in Dhaka time.</p>' + content,
    true
  )
}
function allRoutes() {
  modal(
    'all',
    'Shuttle routes',
    button('lines', 'Check shuttle lines', 'secondary', 'users') +
      '<p>Choose a route to see it on the live map.</p>' +
      Object.keys(paths)
        .map((n) => {
          const s = signals.filter((s) => s.route === n)
          return line(
            n,
            s.length ? s.map(shuttle).join(', ') : 'No active shuttles',
            icon('chevron-right'),
            'route',
            n
          )
        })
        .join('')
  )
}
function updateDetail() {
  const s = signals.find((s) => s.id === selectedId)
  if (!s) {
    dialog.close()
    notify('This shuttle has left active service.')
    return
  }
  const info = $('#detail')
  info.parentElement.querySelector('[data-act=route]').dataset.id = s.route
  const text =
    '<div class="big-coach"><img src="/coach.svg" alt="">' +
    badge(s.status) +
    '</div>' +
    line(routeLabel(s.route, s.inbound), s.location, icon('map-pin')) +
    line(coachInfo(s), 'Simulated position · Dhaka', icon('clock'))
  if (info.dataset.current !== text) {
    info.innerHTML = text
    info.dataset.current = text
    paint()
  }
}
function detail(id) {
  const s = signals.find((s) => s.id === id)
  if (!s) return
  selectedId = id
  modal(
    'shuttle',
    shuttle(s),
    '<div class="stack"><div id="detail"></div>' +
      button('track', signed() ? 'Track in 3D' : 'Sign in to track', 'primary', 'navigation', s.id) +
      button(s.inbound ? 'to-uiu' : 'from-uiu', 'Check shuttle lines', 'secondary', 'users') +
      button('route', 'View route', 'secondary', 'map', s.route) +
      '</div>'
  )
  updateDetail()
}
function leaveWalk() {
  if (mode === 'walk') campus?.walk(null)
}
async function showMap(route = '', id = null) {
  dialog.close()
  leaveWalk()
  tracking = id
  mapRoute = route === campusName ? '' : route
  setMode('geo')
  fold(mobile())
  try {
    if (!geoPromise)
      geoPromise = import('./geomap.js').then(({ geoMap }) =>
        geoMap($('#map'), paths, (act, id) => action(act, id).catch(report))
      )
    geo = await geoPromise
    geo.update(signals)
    geo.select(mapRoute, tracking)
    trackingLabel()
  } catch (error) {
    setMode('campus')
    geoPromise = null
    notify('The live map needs WebGL. Check hardware acceleration and try again.')
    console.error(error)
  }
}
function avatarChoice() {
  if (!gate('explore')) return
  if (!campus) {
    notify('The 3D viewer needs WebGL. Enable hardware acceleration to walk.')
    return
  }
  modal(
    'avatar',
    'Explore campus',
    '<div class="stack"><p>Choose your avatar for a campus walk.</p><div class="pair">' +
      button('walk', portrait(false) + 'Male', 'choice', '', 'male') +
      button('walk', portrait(true) + 'Female', 'choice', '', 'female') +
      '</div><p>Move with WASD, the arrow keys or the joystick. Drag to look around. Press Esc to return.</p></div>'
  )
}
function help() {
  modal(
    'help',
    'Campus controls',
    '<p>Drag to orbit the campus, scroll or pinch to zoom, and right-drag to pan. The crosshair resets your view.</p>' +
      line('Shuttle Lines', 'Compare physical lines with free seats on boarding buses.', icon('users')) +
      line('Live Map', 'Select a shuttle to see its route and estimated arrival.', icon('map')) +
      line(
        'Explore campus',
        'Sign in, choose an avatar and move with WASD or the joystick.',
        icon('footprints')
      ) +
      '<div class="note"><b>UIU Shuttle Simulator</b><br>Vehicle positions and travel times are simulated. The campus and Dhaka routes are illustrative. Use the official university schedule for travel.</div>' +
      button('all', 'View routes', 'link', 'route')
  )
}
async function action(act, id) {
  const view = mode === 'geo' ? geo : campus
  switch (act) {
    case 'close':
      dialog.close()
      break
    case 'account':
      afterLogin = 'account'
      return account()
    case 'student-login':
      return auth()
    case 'supervisor-login':
      return auth('supervisor')
    case 'fill': {
      const f = $('#login'),
        sup = f.dataset.role === 'supervisor'
      f.elements.username.value = sup ? 'admin' : '011231001'
      f.elements.password.value = sup ? 'admin123' : 'student123'
      break
    }
    case 'logout':
      disconnect?.()
      await logout()
      location.replace('/')
      break
    case 'campus':
    case 'home':
    case 'exit':
      dialog.close()
      leaveWalk()
      setMode('campus')
      campus?.reset()
      break
    case 'station':
      if (station) detail(station.id)
      break
    case 'campus-info':
      modal(
        'info',
        'UIU Campus',
        '<div class="stack"><p>United International University<br>United City, Madani Avenue, Dhaka</p>' +
          button('focus', 'See the main gate', 'primary', 'locate-fixed') +
          button('field-view', 'View from the sports field', 'secondary', 'map-pin') +
          button('mosque-view', 'Masjid Al Mustafa', 'secondary', 'map-pin') +
          button('explore', 'Explore campus', 'secondary', 'footprints') +
          '</div>'
      )
      break
    case 'field-view':
    case 'mosque-view':
    case 'focus':
      dialog.close()
      campus?.focus(act)
      break
    case 'help':
      help()
      break
    case 'lines':
    case 'from-uiu':
    case 'to-uiu':
    case 'back-lines':
      return showLines(act === 'back-lines' ? currentDirection() : act === 'to-uiu', supervisor(), user.demo)
    case 'refresh-lines':
      return syncLines()
    case 'count-line':
      return editLine(+id)
    case 'schedule':
      return timetable()
    case 'all':
      allRoutes()
      break
    case 'toggle':
      fold(!$('#feed').classList.contains('fold'))
      break
    case 'map':
    case 'untrack':
      return showMap()
    case 'route':
      return showMap(id)
    case 'shuttle':
      detail(+id)
      break
    case 'track':
      if (gate('track', id)) return showMap(signals.find((s) => s.id === +id)?.route, +id)
      break
    case 'queue':
      chooseStop()
      break
    case 'join':
      queue = await request('queue/join', 'POST', { routeId: +id })
      studentPanel()
      break
    case 'leave':
      await request('queue/me', 'DELETE')
      queue = {}
      studentPanel()
      break
    case 'explore':
      avatarChoice()
      break
    case 'walk':
      dialog.close()
      setMode('walk')
      campus.walk(id)
      notify('Drag to look around. Use WASD or the joystick to walk.')
      break
    case 'day':
    case 'night':
      campus?.setNight(act === 'night')
      document
        .querySelectorAll('.switch button')
        .forEach((b) => b.classList.toggle('active', b.dataset.act === act))
      break
    case 'minus':
    case 'plus':
      view?.zoom(act === 'plus' ? 0.81 : 1.24)
      break
    case 'reset':
      view?.reset()
      break
    case 'expand':
      if (document.fullscreenElement) await document.exitFullscreen()
      else if (document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen()
      else document.body.classList.toggle('immersive')
      break
    case 'dispatch':
      return admin.dispatch()
    case 'stops':
      return admin.stops()
    case 'edit':
      return admin.edit(+id)
    case 'active':
    case 'board':
      return admin.stopAction(act, +id)
  }
}
document.addEventListener('fullscreenchange', () => {
  $('[data-act=expand]').innerHTML = icon(document.fullscreenElement ? 'minimize' : 'maximize')
  paint()
})
document.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-act]')
  if (btn) action(btn.dataset.act, btn.dataset.id).catch(report)
  if (e.target === dialog) dialog.close()
})
document.addEventListener('change', (e) => {
  if (e.target.dataset.traffic)
    admin.stopAction('traffic', +e.target.dataset.traffic, e.target.value).catch(report)
})
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && mode === 'walk' && !dialog.open) action('exit')
})
document.addEventListener('submit', async (e) => {
  e.preventDefault()
  const form = e.target
  if (e.submitter) e.submitter.disabled = true
  try {
    if (form.id === 'login') {
      const body = new FormData(form)
      if ((form.dataset.role === 'supervisor') !== (body.get('username').toLowerCase() === 'admin'))
        throw new Error('Choose the sign-in tab for your account.')
      setUser(await login(body))
      await Promise.all([operational(), getSignals()])
      stream()
      dialog.close()
      if (supervisor()) await admin.dispatch()
      else await action(afterLogin, afterId)
    } else if (form.id === 'headcount') await saveCount(form, user.demo)
    else if (form.id === 'trip') await admin.saveTrip(form)
  } catch (error) {
    report(error)
  } finally {
    if (e.submitter) e.submitter.disabled = false
  }
})
const stick = $('#joystick')
function drag(e) {
  const r = stick.getBoundingClientRect(),
    x = e.clientX - r.x - r.width / 2,
    y = e.clientY - r.y - r.height / 2
  const k = Math.max(35, Math.hypot(x, y))
  Object.assign(campus.joy, { x: x / k, y: y / k })
  stick.firstElementChild.style.transform = 'translate(' + (x / k) * 34 + 'px,' + (y / k) * 34 + 'px)'
}
stick.onpointerdown = (e) => {
  stick.setPointerCapture(e.pointerId)
  drag(e)
}
stick.onpointermove = (e) => {
  if (stick.hasPointerCapture(e.pointerId)) drag(e)
}
stick.onlostpointercapture = () => {
  Object.assign(campus.joy, { x: 0, y: 0 })
  stick.firstElementChild.style.transform = ''
}
async function start() {
  const [session, network] = await Promise.all([identify(), request('network')])
  paths = network
  setUser(session)
  await Promise.all([getSignals(), operational(), syncLines()])
  stream()
  if (location.hash === '#supervisor') {
    if (supervisor()) await admin.dispatch()
    else if (!signed()) auth('supervisor')
    else studentPanel()
  }
}
start().catch(report)
import('./scene/campus.js')
  .then((module) => {
    campus = module.campus($('#scene'), { campus: $('.building'), stop: $('.station') })
    campus.active(mode !== 'geo')
    renderFeed(signals)
  })
  .catch((error) => {
    console.error(error)
    $('.controls').classList.add('unsupported')
    notify('Showing a campus still. Enable WebGL for interactive 3D.')
  })
