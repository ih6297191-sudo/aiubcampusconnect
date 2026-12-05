import assert from 'node:assert/strict'
import { test } from 'node:test'
import { DEMO_HELPERS } from '../src/data/demoHelpers.js'
import { filterHelpers } from '../src/data/filterHelpers.js'

test('Explore search matches names, skills, programs, and bios', () => {
  assert.deepEqual(filterHelpers(DEMO_HELPERS, 'amina rahman', 'All').map(({ id }) => id), ['demo-helper-01'])
  assert.deepEqual(filterHelpers(DEMO_HELPERS, 'physics', 'All').map(({ id }) => id), ['demo-helper-02'])
  assert.deepEqual(filterHelpers(DEMO_HELPERS, 'study routines', 'All').map(({ id }) => id), ['demo-helper-04'])
})

test('Explore search and category filters are applied together', () => {
  assert.deepEqual(
    filterHelpers(DEMO_HELPERS, 'physics', 'Mathematics').map(({ id }) => id),
    ['demo-helper-02'],
  )
  assert.deepEqual(filterHelpers(DEMO_HELPERS, 'react', 'Mathematics'), [])
})

test('All category and empty search return all demo helpers', () => {
  assert.deepEqual(filterHelpers(DEMO_HELPERS, '', 'All'), DEMO_HELPERS)
})
