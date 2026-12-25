// node pruebas/resumen.test.js: what the summary on coming back counts, without a page.
const assert = require('assert'), fs = require('fs'), path = require('path')
const src = fs.readFileSync(path.join(__dirname, '../web/resumen.js'), 'utf8')
const pure = src.slice(src.indexOf('function whatHappened'), src.indexOf('async function summary'))
const { whatHappened } = new Function(pure + ';return {whatHappened}')()
const groupOf = a => a.status === 'waiting' ? 'needs' : a.status === 'idle' ? 'idle' : 'running'
const agents = [
  { id: 'a', name: 'A', status: 'idle', since: 200, fails: [[50, 'Bash', 'antes'], [250, 'Bash', 'exit 1']] },
  { id: 'b', name: 'B', status: 'idle', since: 50, fails: [] },
  { id: 'c', name: 'C', status: 'waiting', since: 300, fails: [[310, 'Edit', 'no encontrado']] },
  { id: 'd', name: 'D', status: 'busy', since: 300 },
  { id: 's', name: 'Central', status: 'idle', since: 400, isSelf: true, fails: [[401, 'Bash', 'propio']] },
]
const got = whatHappened(agents, [{ state: 'revisar', text: 'x' }, { state: 'hecha', text: 'y' }], 100, groupOf)
assert.deepStrictEqual(got.done.map(a => a.id), ['a'])
assert.deepStrictEqual(got.needs.map(a => a.id), ['c'])
assert.deepStrictEqual(got.fails.map(f => f.a.id + ':' + f.text), ['a:exit 1', 'c:no encontrado'])
assert.deepStrictEqual(got.review.map(q => q.text), ['x'])
assert.deepStrictEqual(whatHappened(agents, [], 1000, groupOf).done, [])
console.log('ok')
