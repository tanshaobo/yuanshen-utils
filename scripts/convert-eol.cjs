const { execSync } = require('node:child_process')
const fs = require('node:fs')
const path = require('node:path')

const root = path.resolve(__dirname, '..')

const trackedFiles = execSync('git ls-files', { cwd: root, encoding: 'utf-8' })
  .split(/\r?\n/)
  .filter(Boolean)

const textExts = new Set([
  '.js', '.cjs', '.mjs', '.ts', '.tsx',
  '.vue', '.jsx',
  '.json', '.yaml', '.yml',
  '.html', '.css', '.scss', '.styl', '.less',
  '.md', '.txt',
  '.xml', '.svg',
  '.gitignore', '.gitattributes',
  '.editorconfig', '.eslintrc', '.prettierrc',
  '.babelrc', '.czrc',
  'Makefile', 'Dockerfile'
])

const specialNames = new Set([
  '.gitignore', '.gitattributes', '.editorconfig',
  '.eslintrc', '.prettierrc', '.cz-config.js',
  'commitlint.config.js', 'husky.config.js',
  'Makefile', 'Dockerfile'
])

let converted = 0
let skipped = 0

for (const relPath of trackedFiles) {
  const absPath = path.join(root, relPath)

  let isText = textExts.has(path.extname(relPath).toLowerCase()) || specialNames.has(path.basename(relPath))

  if (!fs.existsSync(absPath)) continue

  const stat = fs.statSync(absPath)
  if (!stat.isFile()) continue

  const raw = fs.readFileSync(absPath)

  if (!isText) {
    const nullIdx = raw.indexOf(0)
    if (nullIdx !== -1 && nullIdx < Math.min(8192, raw.length / 2)) {
      skipped++
      continue
    }
    isText = true
  }

  if (!isText) continue

  const content = raw.toString('utf-8')
  if (!content.includes('\r')) {
    skipped++
    continue
  }

  const normalized = content.replace(/\r\n/g, '\n').replace(/\r/g, '\n')

  if (normalized !== content) {
    fs.writeFileSync(absPath, normalized, 'utf-8')
    console.log(`CONVERTED  ${relPath}`)
    converted++
  }
}

console.log(`\nDone. Converted: ${converted}, Skipped (already LF or binary): ${skipped}`)