/*
 * @Author: tanshaobo
 * @Date: 2022-01-27 15:51:23
 * @LastEditors: tanshaobo
 * @LastEditTime: 2026-12-15 00:00:00
 * @Description:
 * @FilePath: \yuanshen-utils\src\router\index.js
 */
import { createRouter, createWebHashHistory } from 'vue-router'
import routes from './modules'
// 创建路由
const router = createRouter({
  history: createWebHashHistory(),
  routes
})
export default router
