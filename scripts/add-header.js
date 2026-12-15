const fs = require('node:fs')
const path = require('node:path')
const { execSync } = require('node:child_process')

const ROOT = path.resolve(__dirname, '..')
const AUTHOR = 'tanshaobo'
const PROJECT_NAME = path.basename(ROOT)
const DATE_FMT = '%Y-%m-%d %H:%M:%S'

const EXCLUDES = new Set(['node_modules', 'docs', '.husky', '.git', 'scripts'])

const HEADER_RE = /^\/\*[\s\S]*?@Author:[\s\S]*?\*\/\s*/

function walk(dir, list = []) {
  const entries = fs.readdirSync(dir, { withFileTypes: true })
  for (const entry of entries) {
    if (EXCLUDES.has(entry.name)) continue
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      walk(full, list)
    } else if (/\.(js|vue)$/.test(entry.name)) {
      list.push(full)
    }
  }
  return list
}

function gitDate(filePath, type) {
  try {
    const rel = path.relative(ROOT, filePath).replace(/\\/g, '/')
    let cmd
    if (type === 'first') {
      cmd = `git log --diff-filter=A --format="%ad" --date=format:"${DATE_FMT}" -- "${rel}"`
    } else {
      cmd = `git log -1 --format="%ad" --date=format:"${DATE_FMT}" -- "${rel}"`
    }
    const out = execSync(cmd, {
      cwd: ROOT,
      encoding: 'utf-8',
      stdio: ['pipe', 'pipe', 'ignore']
    }).trim()
    if (!out) return '2026-12-15 00:00:00'
    return out.split('\n')[0]
  } catch {
    return '2026-12-15 00:00:00'
  }
}

function buildHeader(filePath) {
  const rel = path.relative(ROOT, filePath).replace(/\\/g, '/')
  const firstDate = gitDate(filePath, 'first')
  const lastDate = gitDate(filePath, 'last')
  return `/*
 * @Author: ${AUTHOR}
 * @Date: ${firstDate}
 * @LastEditors: ${AUTHOR}
 * @LastEditTime: ${lastDate}
 * @Description:
 * @FilePath: \\${PROJECT_NAME}\\${rel.replace(/\//g, '\\')}
 */
`
}

function injectJs(content, header) {
  if (HEADER_RE.test(content)) return content
  return header + content
}

function injectVue(content, header) {
  if (HEADER_RE.test(content)) return content
  return header + content
}

const files = walk(ROOT)
let added = 0
let skipped = 0
let total = files.length

for (const file of files) {
  const content = fs.readFileSync(file, 'utf-8')

  if (HEADER_RE.test(content)) {
    skipped++
    continue
  }

  const header = buildHeader(file)
  let newContent

  if (file.endsWith('.vue')) {
    newContent = injectVue(content, header)
  } else {
    newContent = injectJs(content, header)
  }

  if (newContent !== content) {
    fs.writeFileSync(file, newContent, 'utf-8')
    added++
    console.log(`  + ${path.relative(ROOT, file)}`)
  } else {
    skipped++
  }
}

console.log(`\n完成: 共扫描 ${total} 个文件, 新增 header ${added} 个, 跳过已有 ${skipped} 个`)
