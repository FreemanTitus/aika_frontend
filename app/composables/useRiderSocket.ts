// composables/useRiderSocket.ts
import { ref, watch, onMounted, onUnmounted } from 'vue'
import { useCookie, useRuntimeConfig } from '#app'

export interface RiderJobAlert {
  event: 'new_available_order'
  booking_type: 'order' | 'package_delivery' | 'ride' | string
  order_reference: string
  hub_ids: number[]
  hub_names: string[]
  order: Record<string, any> | null
  receivedAt: number
}

export const matchesRiderHub = (
  alert: RiderJobAlert | null | undefined,
  riderHubId?: number | string | null,
  riderHubName?: string | null
): boolean => {
  if (!alert) return false

  const hubIds = Array.isArray(alert.hub_ids) ? alert.hub_ids.map(String) : []
  const hubNames = Array.isArray(alert.hub_names)
    ? alert.hub_names.map((n) => String(n).trim().toLowerCase()).filter(Boolean)
    : []

  // No hub metadata attached means broadcast is not restricted to a specific hub
  if (hubIds.length === 0 && hubNames.length === 0) {
    return true
  }

  if (riderHubId != null && String(riderHubId).trim() !== '' && hubIds.includes(String(riderHubId))) {
    return true
  }

  const normalizedRiderHub = (riderHubName || '').trim().toLowerCase()
  if (normalizedRiderHub && hubNames.includes(normalizedRiderHub)) {
    return true
  }

  return false
}

export const useRiderSocket = () => {
  const config = useRuntimeConfig()
  const authToken = useCookie<string | null>('auth_token')

  const isConnected = ref(false)
  const riderStatusPayload = ref<any>(null)
  const walletUpdatePayload = ref<any>(null)
  const newJobAlertPayload = ref<RiderJobAlert | null>(null)

  let socket: WebSocket | null = null
  let reconnectTimer: ReturnType<typeof setTimeout> | null = null
  let manuallyClosed = false
  let isMounted = false
  let retryDelay = 3000

  const clearTimer = () => {
    if (reconnectTimer) {
      clearTimeout(reconnectTimer)
      reconnectTimer = null
    }
  }

  const normalizeJobAlert = (raw: any): RiderJobAlert => {
    const orderObj = raw?.order && typeof raw.order === 'object' ? raw.order : null
    const orderRef = String(
      raw?.order_reference ||
      orderObj?.order_reference ||
      orderObj?.booking_reference ||
      ''
    ).trim()

    const bookingType = String(
      raw?.booking_type ||
      orderObj?.booking_type ||
      'order'
    ).trim()

    const rawHubIds = Array.isArray(raw?.hub_ids)
      ? raw.hub_ids
      : Array.isArray(orderObj?.hub_ids)
        ? orderObj.hub_ids
        : []

    const rawHubNames = Array.isArray(raw?.hub_names)
      ? raw.hub_names
      : Array.isArray(orderObj?.hub_names)
        ? orderObj.hub_names
        : []

    return {
      event: 'new_available_order',
      booking_type: bookingType,
      order_reference: orderRef,
      hub_ids: rawHubIds.map((id: any) => Number(id)).filter((id: number) => !Number.isNaN(id)),
      hub_names: rawHubNames.map((name: any) => String(name).trim()).filter(Boolean),
      order: orderObj,
      receivedAt: Date.now()
    }
  }

  const connect = () => {
    clearTimer()

    const token = authToken.value?.trim()
    if (!token) {
      isConnected.value = false
      return
    }

    if (socket && (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING)) {
      return
    }

    manuallyClosed = false

    const apiBaseUrl = (config.public.apiBase || 'http://localhost:8000').replace(/\/+$/, '')
    const wsProtocol = apiBaseUrl.startsWith('https') ? 'wss://' : 'ws://'
    const cleanHost = apiBaseUrl.replace(/^https?:\/\//, '')

    const wsUrl = `${wsProtocol}${cleanHost}/ws/rider/notifications?token=${encodeURIComponent(token)}`

    socket = new WebSocket(wsUrl)

    socket.onopen = () => {
      isConnected.value = true
      retryDelay = 3000
    }

    socket.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data)
        const inner = data?.payload && typeof data.payload === 'object' ? data.payload : data

        if (inner?.event === 'new_available_order' || inner?.type === 'new_available_order') {
          newJobAlertPayload.value = normalizeJobAlert(inner)
        } else if (inner?.new_balance !== undefined || inner?.type === 'wallet_update_alert') {
          walletUpdatePayload.value = inner
        } else {
          riderStatusPayload.value = inner
        }
      } catch (err) {
        console.error('Failed to parse rider WebSocket message', err)
      }
    }

    socket.onclose = (e) => {
      isConnected.value = false
      socket = null

      if (manuallyClosed || e.code === 4003 || !authToken.value?.trim()) {
        return
      }

      reconnectTimer = setTimeout(connect, retryDelay)
      retryDelay = Math.min(retryDelay * 2, 30000)
    }

    socket.onerror = (error) => {
      console.error('Rider WebSocket error:', error)
      if (socket && (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING)) {
        socket.close()
      }
    }
  }

  const disconnect = () => {
    manuallyClosed = true
    clearTimer()
    if (socket) {
      socket.close()
      socket = null
    }
    isConnected.value = false
  }

  watch(authToken, (newToken, oldToken) => {
    const trimmed = newToken?.trim()
    if (!trimmed) {
      disconnect()
    } else if (trimmed !== oldToken?.trim() && isMounted) {
      disconnect()
      retryDelay = 3000
      connect()
    }
  })

  onMounted(() => {
    isMounted = true
    connect()
  })

  onUnmounted(() => {
    isMounted = false
    disconnect()
  })

  return {
    isConnected,
    riderStatusPayload,
    walletUpdatePayload,
    newJobAlertPayload,
    connect,
    disconnect
  }
}