/*
 * @Author: tanshaobo
 * @Date: 2026-09-23 02:41:59
 * @LastEditors: tanshaobo
 * @LastEditTime: 2026-12-05 00:27:28
 * @Description:
 * @FilePath: \yuanshen-utils\server\routes\upload.js
 */
const path = require('path')
const fs = require('../utils/fileStore')

module.exports = async (app) => {
  app.post('/upload/header', async (request, reply) => {
    const data = await request.file()
    if (!data) {
      return reply.code(400).send({ error: 'No file uploaded' })
    }
    const ext = path.extname(data.filename) || '.png'
    const safeName = `${Date.now()}${ext}`
    const dest = path.join(fs.STORAGE_HEADER_DIR, safeName)
    await data.toFile(dest)
    return reply.code(201).send({ url: `header/${safeName}` })
  })
}