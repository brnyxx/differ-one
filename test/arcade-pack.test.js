import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'
import { createCatalog } from '../match.js'
import { arcadePack } from '../arcade-pack.js'
import { grades, indexPack, initialsOf, matchesAnswer, searchCards } from '../public/arcade/data.js'
import { byGame, games, zones } from '../public/arcade/games.js'
import { telepathyRounds } from '../public/arcade/party.js'

test('the weekly pack round trips every named answer, source, AI and denominator under 150 KB', async () => {
  const snapshot = JSON.parse(await readFile(new URL('../data/index.json', import.meta.url)))
  const catalog = createCatalog(snapshot)
  const pack = arcadePack(catalog)
  assert.equal(pack, arcadePack(catalog))
  assert.ok(pack.gzip.length < 150000, pack.gzip.length)
  assert.deepEqual(gunzipSync(pack.gzip), pack.json)
  const data = indexPack(JSON.parse(pack.json))
  assert.equal(data.week, snapshot.week)
  assert.equal(data.byId.size, data.cards.length)
  let total = 0
  for (const topic of Object.values(catalog)) {
    for (const item of topic.people.values()) {
      const card = data.byId.get(topic.key + ':' + item.id)
      assert.equal(card.slug, item.slug)
      assert.equal(card.name, item.name)
      assert.equal(card.maxPlayers, item.game?.max)
      for (const [q, s] of item.signals) {
        const { n, d, by } = data.signal(card.id, q)
        assert.deepEqual([n, d, by], [s.n, s.d, s.by])
        total++
      }
    }
  }
  assert.equal(total, data.rows.length)
  if (snapshot.week === '2026-12-20') {
    assert.equal(total, 3285)
    assert.equal(data.cards.length, 2386)
    assert.equal(new Set(data.cards.map((c) => c.raw)).size, 2385)
    assert.deepEqual(grades.map((g) => data.cards.filter((c) => c.grade === g).length), [142, 289, 491, 111, 1353])
  }
  const card = data.cards.find((c) => /^[가-힣]{3,}$/.test(c.name))
  assert.ok(searchCards(data.cards, initialsOf(card), Infinity).some((c) => c.id === card.id))
  assert.ok(matchesAnswer(data, card, card.name))
  assert.ok(!matchesAnswer(data, card, initialsOf(card)))
})

test('telepathy only deals games the whole group can play and skips undersized pools', async () => {
  const snapshot = JSON.parse(await readFile(new URL('../data/index.json', import.meta.url)))
  const { data } = arcadePack(createCatalog(snapshot))
  const seen = new Set()
  for (let size = 2; size <= 6; size++) {
    for (let i = 0; i < 40; i++) {
      const rounds = telepathyRounds(data, 'room' + i, size)
      assert.equal(rounds.length, 3)
      assert.equal(new Set(rounds.map((r) => r.topic)).size, 3)
      for (const { topic, cards } of rounds) {
        assert.equal(new Set(cards.map((c) => c.id)).size, 12)
        if (topic !== 'game') continue
        seen.add(size)
        assert.ok(cards.every((c) => data.byId.get(c.id).maxPlayers >= size))
      }
    }
  }
  if (snapshot.week === '2026-12-20') {
    assert.ok(seen.has(2))
    assert.ok(!seen.has(6))
  }
})

test('each game has a unique URL and a playable follow-up', () => {
  assert.equal(byGame.size, 24)
  assert.equal(new Set(games.map((g) => g.href)).size, 24)
  assert.deepEqual(zones.map((_, z) => games.filter((g) => g.zone === z).length), Array(6).fill(4))
  for (const game of games) {
    assert.equal(games[game.id - 1], game)
    assert.ok(games[game.next - 1] && game.next !== game.id)
    assert.ok(game.time && game.people && game.price && game.tip)
  }
})
