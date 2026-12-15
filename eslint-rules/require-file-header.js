'use strict'

const path = require('path')

const HEADER_BODY_REGEX =
  /^\/\*\s*\n \* @Author: (.+)\n \* @Date: (.+)\n \* @LastEditors: (.+)\n \* @LastEditTime: (.+)\n \* @Description: (.*)\n \* @FilePath: (.+)\n \*\//

const WRAPPED_REGEX =
  /^\/\* prettier-ignore-start \*\/\s*\n\/\*\s*\n \* @Author: (.+)\n \* @Date: (.+)\n \* @LastEditors: (.+)\n \* @LastEditTime: (.+)\n \* @Description: (.*)\n \* @FilePath: (.+)\n \*\/\s*\n\/\* prettier-ignore-end \*\/\s*\n?/

const LOOSE_HEADER_REGEX = /^\/\*[\s\S]*?@Author:[\s\S]*?\*\/\s*/

function generateHeader(filename, rootDir, options) {
  const author = options.author || 'tanshaobo'
  const projectName = options.projectName || 'yuanshen-utils'
  const relPath = path.relative(rootDir, filename).replace(/\//g, path.sep)
  const filePathStr = '\\' + projectName + '\\' + relPath

  const now = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  const dateStr = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`

  const body = [
    '/*',
    ` * @Author: ${author}`,
    ` * @Date: ${dateStr}`,
    ` * @LastEditors: ${author}`,
    ` * @LastEditTime: ${dateStr}`,
    ' * @Description: ',
    ` * @FilePath: ${filePathStr}`,
    ' */'
  ].join('\n')

  if (options.wrapPrettierIgnore !== false) {
    return `/* prettier-ignore-start */\n${body}\n/* prettier-ignore-end */\n`
  }
  return body + '\n'
}

function findLooseHeaderEnd(text) {
  const m = text.match(LOOSE_HEADER_REGEX)
  if (m) return m.index + m[0].length
  return -1
}

module.exports = {
  meta: {
    type: 'suggestion',
    docs: {
      description: 'Require file header comment with standardized format',
      category: 'Stylistic Issues',
      recommended: true
    },
    fixable: 'code',
    schema: [
      {
        type: 'object',
        properties: {
          roots: { type: 'array', items: { type: 'string' } },
          extensions: { type: 'array', items: { type: 'string' } },
          author: { type: 'string' },
          projectName: { type: 'string' },
          wrapPrettierIgnore: { type: 'boolean' }
        },
        additionalProperties: false
      }
    ],
    messages: {
      malformed: 'File header format is malformed',
      unwrapped: 'Header should be wrapped with prettier-ignore-start/end comments',
      missing: 'File header comment is required'
    }
  },

  create(context) {
    const options = context.options[0] || {}
    const filename = context.getFilename()
    const rootDir = context.getCwd()

    const extensions = options.extensions || ['.js', '.vue']
    const ext = path.extname(filename)
    if (!extensions.includes(ext)) return {}

    if (options.roots) {
      const relToRoot = path.relative(rootDir, filename)
      const topDir = relToRoot.split(path.sep)[0]
      if (!options.roots.includes(topDir)) return {}
    }

    const text = context.getSourceCode().text

    return {
      Program(node) {
        const wrappedMatch = text.match(WRAPPED_REGEX)
        if (wrappedMatch) return

        const bodyMatch = text.match(HEADER_BODY_REGEX)
        if (bodyMatch) {
          context.report({
            node,
            messageId: 'unwrapped',
            fix(fixer) {
              const fullHeader = generateHeader(filename, rootDir, options)
              const end = bodyMatch.index + bodyMatch[0].length
              return fixer.replaceTextRange([0, end], fullHeader)
            }
          })
          return
        }

        const looseEnd = findLooseHeaderEnd(text)
        if (looseEnd > 0) {
          context.report({
            node,
            messageId: 'malformed',
            fix(fixer) {
              const fullHeader = generateHeader(filename, rootDir, options)
              return fixer.replaceTextRange([0, looseEnd], fullHeader)
            }
          })
          return
        }

        context.report({
          node,
          messageId: 'missing',
          fix(fixer) {
            const fullHeader = generateHeader(filename, rootDir, options)
            return fixer.insertTextBeforeRange([0, 0], fullHeader)
          }
        })
      }
    }
  }
}
