// Web push: lets the app send daily notifications to the user's phone or computer.
import { savePushSubscription, removePushSubscription } from './db.js'

const VAPID = import.meta.env.VITE_VAPID_PUBLIC_KEY

export const pushSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
export const pushConfigured = () => Boolean(VAPID)
export const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent)
export const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true

function urlBase64ToUint8Array(base64) {
  const padding = '='.repeat((4 - (base64.length % 4)) % 4)
  const raw = atob((base64 + padding).replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)))
}

export async function registerSW() {
  if (!('serviceWorker' in navigator)) return null
  return navigator.serviceWorker.register('/sw.js')
}

export async function currentSubscription() {
  if (!pushSupported()) return null
  const reg = await navigator.serviceWorker.getRegistration()
  return reg ? reg.pushManager.getSubscription() : null
}

export async function enablePush() {
  if (!pushSupported()) throw new Error('This browser does not support notifications.')
  if (isIos() && !isStandalone()) throw new Error('On iPhone, first add Stride to your Home Screen (Share → Add to Home Screen), then turn this on from there.')
  const permission = await Notification.requestPermission()
  if (permission !== 'granted') throw new Error('Notifications are blocked. Allow them in your browser settings to turn this on.')
  const reg = (await navigator.serviceWorker.getRegistration()) || (await registerSW())
  await navigator.serviceWorker.ready
  let sub = await reg.pushManager.getSubscription()
  if (!sub) {
    if (!VAPID) throw new Error('Notifications are not set up on this site yet.')
    sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(VAPID) })
  }
  await savePushSubscription(sub)
  return sub
}

export async function disablePush() {
  const sub = await currentSubscription()
  if (sub) {
    await removePushSubscription(sub.endpoint)
    await sub.unsubscribe()
  }
}

export async function sendTestNotification() {
  const reg = (await navigator.serviceWorker.getRegistration()) || (await registerSW())
  await navigator.serviceWorker.ready
  await reg.showNotification('Stride test notification', {
    body: 'This is what your daily job update will look like.',
    icon: '/icon-192.png',
    data: { url: '/app/jobs' },
  })
}
