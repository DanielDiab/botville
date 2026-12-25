// node pruebas/cadena.test.js: the decisions of chained missions, without a page.
const assert = require('assert'), fs = require('fs'), path = require('path')
const L = es => es
const { nextUp, waitsFor } = new Function('L', fs.readFileSync(path.join(__dirname, '../web/cadena.js'), 'utf8') + ';return {nextUp,waitsFor}')(L)
const busy = a => a.busy === true, load = a => a.load ?? 0, cfg = (o = {}) => ({ max: 3, paused: false, ...o })
const agent = (id, o = {}) => ({ id, place: 'ghostty', isSelf: false, ...o })
const q = (id, o = {}) => ({ id, text: 'misión ' + id, state: 'pendiente', made: 1, ...o })
const ids = out => out.map(([m, a]) => m.id + '→' + a.id)

// It waits until the one before is approved; then it goes to the same agent.
let quests = [q('a', { state: 'revisar', agent: 'x' }), q('b', { after: 'a', to: 'mismo' })]
assert.deepStrictEqual(ids(nextUp(quests, [agent('x'), agent('y')], cfg(), busy, load, 0)), [])
quests[0].state = 'hecha'
assert.deepStrictEqual(ids(nextUp(quests, [agent('x'), agent('y')], cfg(), busy, load, 0)), ['b→x'])
// The same agent busy: it waits for it, it does not go to another.
assert.deepStrictEqual(ids(nextUp(quests, [agent('x', { busy: true }), agent('y')], cfg(), busy, load, 0)), [])
// The same agent gone, or in VS Code: any free one in Ghostty, the one with most context left.
assert.deepStrictEqual(ids(nextUp(quests, [agent('y', { load: .5 }), agent('z', { load: .1 })], cfg(), busy, load, 0)), ['b→z'])
assert.deepStrictEqual(ids(nextUp(quests, [agent('x', { place: 'vscode' }), agent('y')], cfg(), busy, load, 0)), ['b→y'])
// «libre» takes the least loaded free one, never the page's own session nor one that holds a mission.
quests = [q('a', { state: 'hecha', agent: 'x' }), q('b', { after: 'a', to: 'libre' }), q('c', { state: 'curso', agent: 'z' })]
assert.deepStrictEqual(ids(nextUp(quests, [agent('x', { load: .9 }), agent('s', { isSelf: true }), agent('z'), agent('y', { load: .2 })], cfg(), busy, load, 0)), ['b→y'])
// Paused: nothing. The limit counts the missions in hand.
assert.deepStrictEqual(nextUp(quests, [agent('y')], cfg({ paused: true }), busy, load, 0), [])
assert.deepStrictEqual(nextUp(quests, [agent('y')], cfg({ max: 1 }), busy, load, 0), [])
// Several ready: oldest first, one agent each, up to the limit.
quests = [q('a', { state: 'hecha', agent: 'x' }), q('b', { after: 'a', to: 'libre', made: 2 }), q('c', { after: 'a', to: 'libre', made: 1 }), q('d', { after: 'a', to: 'libre', made: 3 })]
assert.deepStrictEqual(ids(nextUp(quests, [agent('x'), agent('y'), agent('z')], cfg({ max: 2 }), busy, load, 0)), ['c→x', 'b→y'])
// A mission before that was removed holds nothing back; one that failed waits a minute before trying again.
assert.deepStrictEqual(ids(nextUp([q('b', { after: 'gone', to: 'libre' })], [agent('y')], cfg(), busy, load, 0)), ['b→y'])
assert.deepStrictEqual(nextUp([q('b', { after: 'gone', to: 'libre', retry: 100 })], [agent('y')], cfg(), busy, load, 50), [])
// What it waits for, in words.
assert.match(waitsFor(q('b', { after: 'a' }), [q('a', { state: 'curso' })], cfg()), /^Empieza cuando apruebes «misión a»/)
assert.match(waitsFor(q('b', { after: 'a' }), [q('a', { state: 'hecha' })], cfg({ paused: true })), /en pausa/)
console.log('ok')
