import {
  DEMO_STUDENT as DEMO_REQUEST_OWNER,
  DEMO_HELP_REQUEST_DATA as DEMO_REQUEST_DATA,
} from './demoHelpRequests.js'

export const DEMO_STUDENT = Object.freeze({
  ...DEMO_REQUEST_OWNER,
})

export const DEMO_DASHBOARD_METRICS = Object.freeze([
  { id: 'active', label: 'My Active Requests', value: '3', icon: 'message', tone: 'blue' },
  { id: 'accepted', label: 'Help Requests Accepted', value: '2', icon: 'check', tone: 'green' },
  { id: 'completed', label: 'Help Sessions Completed', value: '5', icon: 'calendar', tone: 'violet' },
  { id: 'given', label: 'Help Given', value: '7', icon: 'heart', tone: 'amber' },
])

function getDashboardStatus(request) {
  if (request.dashboardStatus) return request.dashboardStatus
  if (request.status === 'open') return 'Pending'
  if (request.status === 'matched') return 'Accepted'
  return 'Completed'
}

export const DEMO_HELP_REQUESTS = Object.freeze(
  DEMO_REQUEST_DATA
    .filter((request) => request.requesterId === DEMO_STUDENT.id)
    .map((request) => ({
      id: request.id,
      title: request.title,
      category: request.category,
      date: request.postedLabel,
      status: getDashboardStatus(request),
      helper: request.responses.find((response) => response.helperId !== DEMO_STUDENT.id)?.helperName
        || 'Waiting for a helper',
      details: request.description,
    })),
)

export const DEMO_HELP_GIVEN = Object.freeze(
  DEMO_REQUEST_DATA
    .filter((request) => request.responses.some((response) => response.helperId === DEMO_STUDENT.id))
    .map((request) => ({
      id: request.id,
      title: request.title,
      requester: request.requesterName,
      status: request.status === 'completed' ? 'Completed' : 'Matched',
      details: request.description,
    })),
)

export const DEMO_RECENT_ACTIVITY = Object.freeze([
  { id: 'java-response', icon: 'message', text: 'Your Java help request received a response.', time: 'Today' },
  { id: 'math-accepted', icon: 'check', text: 'A student accepted your Mathematics request.', time: 'Yesterday' },
  { id: 'session-completed', icon: 'calendar', text: 'Your help session was marked completed.', time: 'Dec 2' },
])
