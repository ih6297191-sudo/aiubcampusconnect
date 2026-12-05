export const DEMO_UNREAD_COUNTS = Object.freeze({
  messages: 3,
  notifications: 5,
})

export function formatUnreadCount(count) {
  return count > 99 ? '99+' : String(count)
}
