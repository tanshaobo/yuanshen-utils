/*
 * @Author: tanshaobo
 * @Date: 2022-01-27 15:51:23
 * @LastEditors: tanshaobo
 * @LastEditTime: 2026-12-15 00:00:00
 * @Description:
 * @FilePath: \yuanshen-utils\src\store\index.js
 */
import { defineStore } from 'pinia'

export const useTestStore = defineStore('test', {
  state: () => ({
    count: 10
  }),
  actions: {
    setCount(count) {
      this.count = count
    }
  },
  persist: true
})
