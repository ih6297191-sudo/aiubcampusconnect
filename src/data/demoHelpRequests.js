export const DEMO_STUDENT = Object.freeze({
  id: 'demo-student',
  name: 'Ismail Siddiquee',
  initials: 'IS',
  program: 'Computer Science',
  semester: 'Semester 7',
})

export const HELP_REQUEST_CATEGORIES = Object.freeze([
  'Programming',
  'Mathematics',
  'Physics',
  'English',
  'Design',
  'Other',
])

export const HELP_REQUEST_STATUSES = Object.freeze(['Open', 'Matched', 'Completed'])

export const DEMO_HELP_REQUEST_DATA = Object.freeze([
  {
    id: 'java-inheritance',
    title: 'Help me understand Java inheritance',
    description: 'I am learning object-oriented programming and would appreciate a clear walkthrough of inheritance, interfaces, and a few small code examples.',
    category: 'Programming',
    requesterId: DEMO_STUDENT.id,
    requesterName: DEMO_STUDENT.name,
    requesterInitials: DEMO_STUDENT.initials,
    requesterProgram: DEMO_STUDENT.program,
    requesterSemester: DEMO_STUDENT.semester,
    postedOn: '2026-12-05',
    postedLabel: 'Dec 5, 2026',
    preferredMethod: 'Online',
    availability: 'Weekday evenings',
    status: 'matched',
    dashboardStatus: 'Accepted',
    responses: [
      {
        id: 'offer-java-01',
        helperId: 'demo-helper-01',
        helperName: 'Amina Rahman',
        helperInitials: 'AR',
        message: 'I can walk through a small example and explain how the pieces fit together.',
        isDemo: true,
      },
    ],
  },
  {
    id: 'calculus-integrals',
    title: 'Review my Calculus integration steps',
    description: 'I would like to practice substitution and integration by parts before the next quiz. It would help to work through a few problems step by step.',
    category: 'Mathematics',
    requesterId: DEMO_STUDENT.id,
    requesterName: DEMO_STUDENT.name,
    requesterInitials: DEMO_STUDENT.initials,
    requesterProgram: DEMO_STUDENT.program,
    requesterSemester: DEMO_STUDENT.semester,
    postedOn: '2026-12-03',
    postedLabel: 'Dec 3, 2026',
    preferredMethod: 'In-person',
    availability: 'Tuesday or Thursday afternoon',
    status: 'open',
    dashboardStatus: 'Pending',
    responses: [],
  },
  {
    id: 'physics-basics',
    title: 'Practice basic physics problem-solving',
    description: 'Looking for a study partner to cover mechanics, unit conversions, and a few introductory word problems.',
    category: 'Physics',
    requesterId: DEMO_STUDENT.id,
    requesterName: DEMO_STUDENT.name,
    requesterInitials: DEMO_STUDENT.initials,
    requesterProgram: DEMO_STUDENT.program,
    requesterSemester: DEMO_STUDENT.semester,
    postedOn: '2026-12-01',
    postedLabel: 'Dec 1, 2026',
    preferredMethod: 'Either',
    availability: 'Flexible this week',
    status: 'matched',
    dashboardStatus: 'Matched',
    responses: [
      {
        id: 'offer-physics-01',
        helperId: 'demo-helper-02',
        helperName: 'Fahim Hasan',
        helperInitials: 'FH',
        message: 'Happy to work through a few practice problems together.',
        isDemo: true,
      },
    ],
  },
  {
    id: 'presentation-practice',
    title: 'Build confidence in English presentations',
    description: 'I want to practice presenting in English and get kind, practical feedback on structure, pacing, and clear delivery.',
    category: 'English',
    requesterId: DEMO_STUDENT.id,
    requesterName: DEMO_STUDENT.name,
    requesterInitials: DEMO_STUDENT.initials,
    requesterProgram: DEMO_STUDENT.program,
    requesterSemester: DEMO_STUDENT.semester,
    postedOn: '2026-11-28',
    postedLabel: 'Nov 28, 2026',
    preferredMethod: 'Online',
    availability: 'Saturday morning',
    status: 'completed',
    dashboardStatus: 'Completed',
    responses: [
      {
        id: 'offer-english-01',
        helperId: 'demo-helper-03',
        helperName: 'Nadia Ahmed',
        helperInitials: 'NA',
        message: 'I can help you practice and share some presentation tips.',
        isDemo: true,
      },
    ],
  },
  {
    id: 'arrays-loops',
    title: 'Help with Java arrays and loops',
    description: 'I am getting started with arrays and would like help understanding how to loop through a list of values.',
    category: 'Programming',
    requesterId: 'demo-requester-tanjim',
    requesterName: 'Tanjim Ahmed',
    requesterInitials: 'TA',
    requesterProgram: 'Computer Science',
    requesterSemester: 'Semester 4',
    postedOn: '2026-12-04',
    postedLabel: 'Dec 4, 2026',
    preferredMethod: 'In-person',
    availability: 'After 3 PM',
    status: 'matched',
    responses: [
      {
        id: 'offer-arrays-01',
        helperId: DEMO_STUDENT.id,
        helperName: DEMO_STUDENT.name,
        helperInitials: DEMO_STUDENT.initials,
        message: 'I can help you practice a few array and loop examples.',
        isDemo: true,
      },
    ],
  },
  {
    id: 'presentation-slides',
    title: 'Review presentation slides',
    description: 'Could someone review my slide structure and help me make the opening clearer before my class presentation?',
    category: 'Design',
    requesterId: 'demo-requester-maliha',
    requesterName: 'Maliha Noor',
    requesterInitials: 'MN',
    requesterProgram: 'Business Administration',
    requesterSemester: 'Semester 5',
    postedOn: '2026-11-30',
    postedLabel: 'Nov 30, 2026',
    preferredMethod: 'Online',
    availability: 'Sunday evening',
    status: 'completed',
    responses: [
      {
        id: 'offer-slides-01',
        helperId: DEMO_STUDENT.id,
        helperName: DEMO_STUDENT.name,
        helperInitials: DEMO_STUDENT.initials,
        message: 'I can share feedback on slide flow and help rehearse the introduction.',
        isDemo: true,
      },
    ],
  },
  {
    id: 'design-feedback',
    title: 'Get feedback on a poster layout',
    description: 'I have a first draft for a class poster and would appreciate suggestions on spacing, colors, and readability.',
    category: 'Design',
    requesterId: 'demo-requester-anika',
    requesterName: 'Anika Sultana',
    requesterInitials: 'AS',
    requesterProgram: 'Media and Communication',
    requesterSemester: 'Semester 3',
    postedOn: '2026-12-02',
    postedLabel: 'Dec 2, 2026',
    preferredMethod: 'Either',
    availability: 'Flexible',
    status: 'open',
    responses: [],
  },
  {
    id: 'study-planning',
    title: 'Plan a steady study routine',
    description: 'I am trying to make a realistic weekly plan for several courses and could use tips on staying consistent.',
    category: 'Other',
    requesterId: 'demo-requester-rafi',
    requesterName: 'Rafi Karim',
    requesterInitials: 'RK',
    requesterProgram: 'Business Administration',
    requesterSemester: 'Semester 3',
    postedOn: '2026-12-01',
    postedLabel: 'Dec 1, 2026',
    preferredMethod: 'Online',
    availability: 'Weekends',
    status: 'open',
    responses: [],
  },
  {
    id: 'algebra-practice',
    title: 'Practice algebra before the midterm',
    description: 'Looking for a classmate to review equations and work through a short set of algebra problems together.',
    category: 'Mathematics',
    requesterId: 'demo-requester-samia',
    requesterName: 'Samia Chowdhury',
    requesterInitials: 'SC',
    requesterProgram: 'Computer Science',
    requesterSemester: 'Semester 2',
    postedOn: '2026-11-29',
    postedLabel: 'Nov 29, 2026',
    preferredMethod: 'In-person',
    availability: 'Weekday afternoons',
    status: 'open',
    responses: [],
  },
])

function copyRequest(request) {
  return {
    ...request,
    responses: request.responses.map((response) => ({ ...response })),
  }
}

let sessionRequests = DEMO_HELP_REQUEST_DATA.map(copyRequest)
let nextLocalId = 1

export function getDemoHelpRequests() {
  return sessionRequests.map(copyRequest)
}

export function createDemoHelpRequest(fields) {
  const title = fields.title.trim()
  const description = fields.description.trim()

  if (!title || !description || !HELP_REQUEST_CATEGORIES.includes(fields.category)) {
    throw new Error('A title, valid category, and description are required to create a demo request.')
  }
  if (!['Online', 'In-person', 'Either'].includes(fields.preferredMethod)) {
    throw new Error('Choose a valid preferred help method.')
  }

  const date = new Date()
  const postedOn = [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-')
  const request = {
    id: `session-request-${date.getTime()}-${nextLocalId}`,
    title,
    description,
    category: fields.category,
    requesterId: DEMO_STUDENT.id,
    requesterName: DEMO_STUDENT.name,
    requesterInitials: DEMO_STUDENT.initials,
    requesterProgram: DEMO_STUDENT.program,
    requesterSemester: DEMO_STUDENT.semester,
    postedOn,
    postedLabel: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
    preferredMethod: fields.preferredMethod,
    availability: fields.availability.trim(),
    status: 'open',
    responses: [],
  }

  nextLocalId += 1
  sessionRequests = [request, ...sessionRequests]
  return copyRequest(request)
}

export function addDemoHelpOffer(requestId, message) {
  const request = sessionRequests.find((item) => item.id === requestId)
  if (!request || request.status !== 'open' || request.requesterId === DEMO_STUDENT.id) {
    throw new Error('This demo request is no longer available for an offer.')
  }
  if (request.responses.some((response) => response.helperId === DEMO_STUDENT.id)) {
    throw new Error('You have already added a demo offer to this request.')
  }

  const offer = {
    id: `session-offer-${Date.now()}-${nextLocalId}`,
    helperId: DEMO_STUDENT.id,
    helperName: DEMO_STUDENT.name,
    helperInitials: DEMO_STUDENT.initials,
    message: message.trim(),
    isDemo: true,
  }
  nextLocalId += 1
  sessionRequests = sessionRequests.map((item) => (
    item.id === requestId ? { ...item, responses: [...item.responses, offer] } : item
  ))
  return { ...offer }
}

export function filterHelpRequests(requests, {
  query = '',
  category = 'All',
  status = 'All',
  view = 'all',
} = {}) {
  const normalizedQuery = query.trim().toLowerCase()

  return requests.filter((request) => {
    if (category !== 'All' && request.category !== category) return false
    if (status !== 'All' && request.status !== status.toLowerCase()) return false
    if (view === 'mine' && request.requesterId !== DEMO_STUDENT.id) return false
    if (view === 'offered' && !request.responses.some((response) => response.helperId === DEMO_STUDENT.id)) {
      return false
    }

    if (!normalizedQuery) return true
    const searchableText = [
      request.title,
      request.description,
      request.category,
      request.requesterName,
      request.requesterProgram,
    ].join(' ').toLowerCase()
    return searchableText.includes(normalizedQuery)
  })
}
