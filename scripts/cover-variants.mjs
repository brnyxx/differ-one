// Build once from the same frames as the share cards. The app serves the
// committed WebP files and doesn't require an image codec on the server.
import { spawnSync } from 'node:child_process'
import { mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { sceneFrame } from '../public/arcade/art.js'
import { games } from '../public/arcade/games.js'

const root = fileURLToPath(new URL('../public/arcade/', import.meta.url))
await mkdir(root + 'covers', { recursive: true })

function encode(file, options, output) {
  const run = spawnSync('cwebp', ['-quiet', '-m', '5', ...options.map(String), file + '.webp', '-o', output + '.webp'],
    { cwd: root, stdio: 'inherit' })
  if (run.error || run.status !== 0) throw run.error || new Error('Failed to encode ' + output)
}

for (const { slug } of games) {
  const { file, x, y, width, height } = sceneFrame(slug)
  for (const [suffix, size] of [['-sm', 240], ['', 564]]) {
    encode(file, ['-crop', x, y, width, height, '-resize', size, size * 2 / 3, '-q', 84],
      'covers/' + slug + suffix)
  }
}
encode('travel', ['-resize', 990, 396, '-q', 88], 'travel-sm')
