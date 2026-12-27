import mapboxgl from 'mapbox-gl'
import * as T from 'three'
import { coach } from './scene/bus.js'
import { icon, paint } from './icons.js'

const pair = (p) => [p.lon, p.lat]
const features = (features) => ({ type: 'FeatureCollection', features })
const line = (route, points) => ({
  type: 'Feature',
  properties: { route },
  geometry: { type: 'LineString', coordinates: points.map(pair) },
})
const colors = ['#f75b18', '#247ac2', '#5c65a8', '#429275', '#c98a27', '#9b6bb2', '#dd645e']

export function geoMap(el, paths, onSelect) {
  const lines = Object.entries(paths).map(([name, points], i) => ({
    ...line(name, points),
    properties: { route: name, color: colors[i % 7] },
  }))
  const map = new mapboxgl.Map({
    container: el,
    center: [90.418, 23.79],
    zoom: 11,
    antialias: true,
    maxZoom: 18,
    minZoom: 9,
    maxBounds: [
      [90.17, 23.62],
      [90.592, 23.957],
    ],
    attributionControl: false,
    style: {
      version: 8,
      sources: {
        city: {
          type: 'vector',
          tiles: [location.origin + '/dhaka/{z}-{x}-{y}.pbf'],
          minzoom: 9,
          maxzoom: 12,
          bounds: [90.17, 23.62, 90.592, 23.957],
        },
        roads: { type: 'geojson', data: features(lines) },
      },
      layers: [
        { id: 'base', type: 'background', paint: { 'background-color': '#f0f1ee' } },
        {
          id: 'parks',
          source: 'city',
          'source-layer': 'landcover',
          type: 'fill',
          paint: { 'fill-color': '#cce4cc' },
        },
        {
          id: 'districts',
          source: 'city',
          'source-layer': 'landuse',
          type: 'fill',
          paint: {
            'fill-color': [
              'match',
              ['get', 'class'],
              'university',
              '#ffe5cb',
              'industrial',
              '#e5e2e5',
              'theme_park',
              '#c8e2c2',
              '#e5e8e9',
            ],
          },
        },
        {
          id: 'water',
          source: 'city',
          'source-layer': 'water',
          type: 'fill',
          paint: { 'fill-color': '#b3d8ec' },
        },
        {
          id: 'canals',
          source: 'city',
          'source-layer': 'waterway',
          type: 'line',
          paint: { 'line-color': '#b3d8ec', 'line-width': 2 },
        },
        {
          id: 'streets',
          source: 'city',
          'source-layer': 'transportation',
          type: 'line',
          paint: {
            'line-color': '#fff',
            'line-width': ['interpolate', ['linear'], ['zoom'], 10, 0.7, 13, 2, 16, 12, 18, 24],
          },
        },
        {
          id: 'highways',
          source: 'city',
          'source-layer': 'transportation',
          type: 'line',
          filter: ['in', 'class', 'primary', 'secondary', 'trunk', 'motorway'],
          paint: {
            'line-color': '#e7ceb0',
            'line-width': ['interpolate', ['linear'], ['zoom'], 10, 1, 13, 2, 16, 5, 18, 10],
          },
        },
        { id: 'outline', source: 'roads', type: 'line', paint: { 'line-color': 'white', 'line-width': 8 } },
        {
          id: 'routes',
          source: 'roads',
          type: 'line',
          paint: { 'line-color': ['get', 'color'], 'line-width': 4, 'line-opacity': 0.86 },
        },
        {
          id: 'chosen',
          source: 'roads',
          type: 'line',
          filter: ['==', 'route', ''],
          paint: { 'line-color': '#fa5413', 'line-width': 6 },
        },
      ],
    },
  })
  map.addControl(
    new mapboxgl.AttributionControl({
      compact: false,
      customAttribution:
        '<a href="https://www.openstreetmap.org/copyright">© OpenStreetMap</a> · <a href="https://openfreemap.org">OpenFreeMap</a> · <a href="https://www.openmaptiles.org">© OpenMapTiles</a>',
    })
  )
  const stopMarkers = [],
    busMarkers = new Map()
  let signals = [],
    route = '',
    focus = null,
    follow = false,
    loaded = false,
    subject
  const stops = Object.entries(paths).map(([name, points]) => [name, points.at(-1)])
  stops.push(['UIU Campus', Object.values(paths)[0][0]])
  for (const [name, point] of stops) {
    const button = document.createElement('button')
    button.className = 'map-stop'
    button.dataset.stop = name
    button.textContent = name
    button.onclick = () => onSelect('route', name)
    new mapboxgl.Marker({ element: button, anchor: 'bottom', offset: [0, -6] })
      .setLngLat(pair(point))
      .addTo(map)
    stopMarkers.push([name, button])
  }
  // Share Mapbox's WebGL context and Mercator projection with the tracked 3D coach.
  const layer = {
    id: 'shuttle',
    type: 'custom',
    renderingMode: '3d',
    onAdd(map, gl) {
      this.scene = new T.Scene()
      this.camera = new T.Camera()
      this.vehicle = coach()
      const sun = new T.DirectionalLight(0xffefdf, 2.2)
      sun.position.set(2, 7, 3)
      this.scene.add(this.vehicle, new T.HemisphereLight(0xffffff, 0xb2bccb, 1.9), sun)
      this.render3d = new T.WebGLRenderer({ canvas: map.getCanvas(), context: gl, antialias: true })
      this.render3d.autoClear = false
    },
    render(gl, matrix) {
      if (!subject || map.getZoom() < 13.5) return
      const pos = mapboxgl.MercatorCoordinate.fromLngLat(pair(subject), 1)
      const size = pos.meterInMercatorCoordinateUnits() * Math.max(1, Math.pow(2, 18 - map.getZoom()) * 1.8)
      this.vehicle.rotation.y = ((90 - subject.bearing) * Math.PI) / 180
      const model = new T.Matrix4()
        .makeTranslation(pos.x, pos.y, pos.z)
        .scale(new T.Vector3(size, -size, size))
        .multiply(new T.Matrix4().makeRotationX(Math.PI / 2))
      this.camera.projectionMatrix.fromArray(matrix).multiply(model)
      this.render3d.resetState()
      this.render3d.render(this.scene, this.camera)
    },
  }
  map.on('style.load', () => {
    loaded = true
    map.addLayer(layer)
    showRoute()
    if (subject && follow) track(subject)
  })
  map.on('dragstart', () => {
    follow = false
  })
  function showRoute() {
    for (const [n, b] of stopMarkers) b.hidden = !!route && n !== route && n !== 'UIU Campus'
    if (!loaded) return
    map.setFilter('chosen', ['==', 'route', route])
    map.setPaintProperty('routes', 'line-opacity', route ? 0.12 : 0.86)
  }
  function fit() {
    const selected = paths[route] || Object.values(paths).flat()
    const bounds = selected.reduce((b, p) => b.extend(pair(p)), new mapboxgl.LngLatBounds())
    const small = el.clientWidth <= 800
    map.fitBounds(bounds, {
      padding: { top: small ? 122 : 85, left: small ? 70 : 420, bottom: 85, right: small ? 65 : 130 },
      duration: 550,
      pitch: 0,
      bearing: 0,
    })
  }
  function track(s) {
    const mobile = el.clientWidth < 800
    map.easeTo({
      center: pair(s),
      offset: [mobile ? 0 : 150, mobile ? 12 : 38],
      pitch: 56,
      bearing: -24,
      zoom: 16.65,
      duration: 850,
    })
  }
  function update(data) {
    signals = data
    subject = signals.find((s) => s.id === focus)
    for (const [id, m] of busMarkers)
      if (!signals.some((s) => s.id === id)) {
        m.remove()
        busMarkers.delete(id)
      }
    for (const s of signals) {
      let marker = busMarkers.get(s.id)
      if (!marker) {
        const btn = document.createElement('button')
        btn.className = 'map-coach'
        btn.onclick = () => onSelect('shuttle', s.id)
        btn.innerHTML = icon('bus-front') + s.plate.slice(-2)
        marker = new mapboxgl.Marker({ element: btn, anchor: 'bottom' }).setLngLat(pair(s)).addTo(map)
        busMarkers.set(s.id, marker)
        paint()
      }
      const selected = subject?.id === s.id
      const b = marker.getElement()
      b.hidden = !!route && s.route !== route
      b.classList.toggle('picked', selected)
      b.title = s.location
      const level = signals.slice(0, signals.indexOf(s)).filter((a) => {
        const p = map.project(pair(a)),
          q = map.project(pair(s))
        return (!route || a.route === route) && Math.abs(p.x - q.x) < 60 && Math.abs(p.y - q.y) < 32
      }).length
      marker.setOffset([selected ? 0 : level * 55, selected ? -48 : 34]).setLngLat(pair(s))
    }
    if (!loaded) return
    if (subject && follow && !map.isMoving() && subject.status === 'DEPARTED')
      map.easeTo({ center: pair(subject), offset: [el.clientWidth < 800 ? 0 : 150, 25], duration: 900 })
    map.triggerRepaint()
  }
  function select(name, id) {
    map.resize()
    route = name || ''
    focus = id
    follow = false
    showRoute()
    update(signals)
    if (subject) {
      follow = true
      track(subject)
    } else fit()
  }
  return {
    select,
    update,
    zoom: (scale) => (scale < 1 ? map.zoomIn() : map.zoomOut()),
    reset: () => select(route, focus),
  }
}
