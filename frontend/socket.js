import { Client } from '@stomp/stompjs'
export function connect(privateFeed, update, state) {
  const url = new URL('/ws', window.location.href)
  url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:'
  const client = new Client({
    brokerURL: url.href,
    reconnectDelay: 2400,
    connectionTimeout: 8000,
    heartbeatIncoming: 0,
    heartbeatOutgoing: 0,
    onConnect() {
      client.subscribe('/topic/updates', (m) => {
        const { type, payload } = JSON.parse(m.body)
        if (type !== 'FLEET' || !privateFeed) update(type, payload)
      })
      if (privateFeed) client.subscribe('/topic/gps', (m) => update('FLEET', JSON.parse(m.body)))
      state(true)
    },
    onWebSocketClose() {
      state(false)
    },
  })
  client.activate()
  return () => client.deactivate()
}
