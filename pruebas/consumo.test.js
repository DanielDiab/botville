// node pruebas/consumo.test.js: which live agents and projects go past their daily limit.
const assert = require('assert'), fs = require('fs'), path = require('path')
const src = fs.readFileSync(path.join(__dirname, '../web/consumo.js'), 'utf8')
const pure = src.slice(0, src.indexOf('const spendTitle'))
const { overspent, LIMIT } = new Function('L', 'stored', pure + ';return {overspent,LIMIT}')(es => es, () => ({ agent: 1000, project: 2500 }))
const a = (id, today, repo = '/r') => ({ id, name: id, today, repo })
assert.deepStrictEqual(overspent([a('x', 500), a('y', 900)]), [])
assert.deepStrictEqual(overspent([a('x', 1500), a('y', 900)]).map(o => o.kind + ':' + (o.a?.id ?? o.repo)), ['agent:x'])
// Together a project can pass its limit without any one agent passing its own.
assert.deepStrictEqual(overspent([a('x', 900), a('y', 900), a('z', 900)]).map(o => o.kind + ':' + o.repo + ':' + o.spent), ['project:/r:2700'])
assert.deepStrictEqual(overspent([a('x', 900, '/r'), a('y', 900, '/s'), a('z', 900, '/t')]), [])
// 0 turns a warning off.
LIMIT.agent = 0
assert.deepStrictEqual(overspent([a('x', 1e9, '/a')]).map(o => o.kind), ['project'])
console.log('ok')
