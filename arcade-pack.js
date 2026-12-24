import { gzipSync } from 'node:zlib'
import { initial } from './public/arcade/search.js'
import { indexPack } from './public/arcade/data.js'

// The catalog object changes even if an upstream correction reuses a week.
const cache = new WeakMap()

export function arcadePack(catalog) {
  if (cache.has(catalog)) return cache.get(catalog)
  const questions = []
  const models = []
  const entities = []
  for (const t of Object.values(catalog)) {
    const ids = new Map()
    for (const { slug, text, label } of t.questions) {
      ids.set(slug, questions.length)
      questions.push({ slug, text, label, topic: t.key })
    }
    for (const e of t.people.values()) {
      // Triples refer to the model dictionary. Preserve actual denominators.
      const signals = []
      for (const [slug, { n, d, by }] of e.signals) {
        const counts = by.flatMap(([name, mentions, trials]) => {
          let m = models.indexOf(name)
          if (m < 0) m = models.push(name) - 1
          return [m, mentions, trials]
        })
        signals.push([ids.get(slug), n, d, ...counts])
      }
      const slug = e.slug === e.name.replaceAll(' ', '-') ? null : e.slug
      const item = [e.id, e.name, slug, initial(e.name), signals]
      if (e.game?.max) item.push(e.game.max)
      entities.push(item)
    }
  }
  const wire = { week: Object.values(catalog)[0].week, models, questions, entities }
  const json = Buffer.from(JSON.stringify(wire))
  const value = { json, gzip: gzipSync(json, { level: 9 }), data: indexPack(wire) }
  cache.set(catalog, value)
  return value
}
