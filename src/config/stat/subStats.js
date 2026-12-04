/*
 * @Author: tanshaobo
 * @Date: 2026-09-25 00:00:00
 * @LastEditors: tanshaobo
 * @LastEditTime: 2026-12-05 01:38:28
 * @Description: 圣遗物副词条 —— 顶层预计算缓存所有可能值
 * @FilePath: \yuanshen-utils\src\config\stat\subStats.js
 */
import { data as subStatData1 } from './subStatData_1.js'
import { data as subStatData2 } from './subStatData_2.js'
import { data as subStatData4 } from './subStatData_4.js'
import { data as subStatData5 } from './subStatData_5.js'
import { data as subStatData6 } from './subStatData_6.js'
import { data as subStatData7 } from './subStatData_7.js'
import { data as subStatData8 } from './subStatData_8.js'
import { data as subStatData9 } from './subStatData_9.js'
import { data as subStatData10 } from './subStatData_10.js'

const subStatTiers = {
  1: [4.08, 4.66, 5.25, 5.83], // 攻击力%
  2: [5.1, 5.83, 6.56, 7.29], // 防御力%
  3: [4.08, 4.66, 5.25, 5.83], // 生命值%
  4: [13.62, 15.56, 17.51, 19.45], // 攻击力
  5: [16.2, 18.52, 20.83, 23.15], // 防御力
  6: [209.13, 239.0, 268.88, 298.75], // 生命值
  7: [2.72, 3.11, 3.5, 3.89], // 暴击率
  8: [5.44, 6.22, 6.99, 7.77], // 暴击伤害
  9: [16.32, 18.65, 20.98, 23.31], // 元素精通
  10: [4.53, 5.18, 5.83, 6.48] // 充能效率
}

const SUB_STAT_DATA_MAP = {
  1: subStatData1,
  2: subStatData2,
  3: subStatData1,
  4: subStatData4,
  5: subStatData5,
  6: subStatData6,
  7: subStatData7,
  8: subStatData8,
  9: subStatData9,
  10: subStatData10
}

const PERCENT_IDS = [1, 2, 3, 7, 8, 10]
const MAX_PRECOMPUTE_TIMES = 5

const POSSIBLE_VALUE_CACHE = {}
const TIERED_VALUE_CACHE = {}
const VALUE_SET_CACHE = {}

;(() => {
  const computeOnce = (tiers, times) => {
    const result = new Set()
    let queue = [...tiers]
    for (let t = 0; t < times; t++) {
      const next = []
      for (const val of queue) for (const tier of tiers) next.push(val + tier)
      queue = next
    }
    for (const v of queue) result.add(+v.toFixed(2))
    return [...result].sort((a, b) => a - b)
  }

  const computeTiered = (tiers, maxTimes) => {
    const result = []
    let queue = [...tiers]
    for (let t = 0; t <= maxTimes; t++) {
      for (const v of queue) result.push({ value: +v.toFixed(2), tier: t })
      if (t < maxTimes) {
        const next = []
        for (const val of queue) for (const tier of tiers) next.push(val + tier)
        queue = next
      }
    }
    return result
  }

  Object.keys(subStatTiers).forEach((id) => {
    const statId = +id
    const tiers = subStatTiers[statId]
    POSSIBLE_VALUE_CACHE[statId] = {}
    TIERED_VALUE_CACHE[statId] = {}
    VALUE_SET_CACHE[statId] = {}

    for (let t = 0; t <= MAX_PRECOMPUTE_TIMES; t++) {
      POSSIBLE_VALUE_CACHE[statId][t] = computeOnce(tiers, t)
      VALUE_SET_CACHE[statId][t] = new Set(POSSIBLE_VALUE_CACHE[statId][t])
    }
    TIERED_VALUE_CACHE[statId][MAX_PRECOMPUTE_TIMES] = computeTiered(tiers, MAX_PRECOMPUTE_TIMES)
  })
})()

export const getAllPossibleValues = (statId, times) => {
  const bucket = POSSIBLE_VALUE_CACHE[statId]
  if (!bucket) return []
  const clamped = Math.min(Math.max(times, 0), MAX_PRECOMPUTE_TIMES)
  return bucket[clamped] ?? []
}

export const getAllTieredValues = (statId, maxTimes) => {
  const full = TIERED_VALUE_CACHE[statId]?.[MAX_PRECOMPUTE_TIMES]
  if (!full) return []
  const clamped = Math.min(Math.max(maxTimes, 0), MAX_PRECOMPUTE_TIMES)
  if (clamped === MAX_PRECOMPUTE_TIMES) return full
  return full.filter((item) => item.tier <= clamped)
}

export const getRange = (statId, times) => {
  const values = getAllPossibleValues(statId, times)
  if (!values.length) return { min: 0, max: 0 }
  return { min: values[0], max: values[values.length - 1] }
}

export const inferUpgradeCount = (statId, currentValue) => {
  const bucket = POSSIBLE_VALUE_CACHE[statId]
  const setBucket = VALUE_SET_CACHE[statId]
  if (!bucket) return { possibleCounts: {}, suggestedRange: '无法匹配' }

  const result = {}
  const matched = []

  for (let t = 0; t <= MAX_PRECOMPUTE_TIMES; t++) {
    const values = bucket[t]
    const valuesSet = setBucket[t]
    const len = values.length
    const possible = valuesSet.has(currentValue)

    result[t] = {
      min: values[0] ?? 0,
      max: values[len - 1] ?? 0,
      possible,
      values
    }
    if (possible) matched.push(t)
  }

  return {
    possibleCounts: result,
    suggestedRange: matched.length
      ? `${Math.min(...matched)}~${Math.max(...matched)} 次`
      : '无法匹配'
  }
}

export const formatValue = (statId, val) => {
  if (val === null || val === undefined || val === '') return ''
  const isPercent = PERCENT_IDS.includes(statId)
  const oneDecimal = +(Math.round(val * 10) / 10).toFixed(2)
  const exact = +val.toFixed(2)
  const decimals = oneDecimal === exact ? 1 : 2
  const display = val.toFixed(decimals)
  return `${display}${isPercent ? '%' : ''}`
}

export { subStatTiers, PERCENT_IDS, POSSIBLE_VALUE_CACHE, VALUE_SET_CACHE, SUB_STAT_DATA_MAP }
export default subStatTiers
