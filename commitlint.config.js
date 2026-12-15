/*
 * @Author: tanshaobo
 * @Date: 2022-08-18 01:22:08
 * @LastEditors: tanshaobo
 * @LastEditTime: 2026-09-23 02:44:00
 * @Description:
 * @FilePath: \yuanshen-utils\commitlint.config.js
 */
module.exports = {
  extends: ['@commitlint/config-conventional'],
  rules: {
    'body-max-line-length': [0],
    'subject-max-length': [2, 'always', 100]
  }
}