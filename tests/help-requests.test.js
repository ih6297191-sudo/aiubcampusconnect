import assert from 'node:assert/strict'
import test from 'node:test'
import {
  addDemoHelpOffer,
  createDemoHelpRequest,
  DEMO_STUDENT,
  filterHelpRequests,
  getDemoHelpRequests,
} from '../src/data/demoHelpRequests.js'

test('help request search and category/status filters combine', () => {
  const requests = getDemoHelpRequests()
  const results = filterHelpRequests(requests, {
    query: 'poster',
    category: 'Design',
    status: 'Open',
  })

  assert.equal(results.length, 1)
  assert.equal(results[0].id, 'design-feedback')
})

test('my and offered request views use the demo student identity', () => {
  const requests = getDemoHelpRequests()

  assert.equal(filterHelpRequests(requests, { view: 'mine' }).length, 4)
  assert.deepEqual(
    filterHelpRequests(requests, { view: 'offered' }).map((request) => request.id),
    ['arrays-loops', 'presentation-slides'],
  )
})

test('new help requests appear in the in-memory session list', () => {
  const created = createDemoHelpRequest({
    title: 'Need help with Java loops',
    category: 'Programming',
    description: 'I want to understand loops with a few practical examples.',
    preferredMethod: 'Online',
    availability: 'Weekday evenings',
  })

  assert.equal(created.requesterId, DEMO_STUDENT.id)
  assert.equal(created.status, 'open')
  assert.ok(getDemoHelpRequests().some((request) => request.id === created.id))
})

test('help offers are local sample responses and appear in the offered view', () => {
  const request = getDemoHelpRequests().find((item) => item.id === 'design-feedback')
  const offer = addDemoHelpOffer(request.id, 'I can review the layout with you.')

  assert.equal(offer.helperId, DEMO_STUDENT.id)
  assert.equal(offer.isDemo, true)
  assert.ok(filterHelpRequests(getDemoHelpRequests(), { view: 'offered' }).some((item) => item.id === request.id))
  assert.throws(() => addDemoHelpOffer(request.id, 'I can help again.'), /already added/)
})
