<template>
  <el-divider content-position="left">目标指标分析</el-divider>

  <div v-if="targetAnalysis.length === 0" class="analysis-empty">
    请先标记最多两个期望副属性指标
  </div>

  <div v-else class="analysis-container">
    <el-row :gutter="20">
      <el-col :span="12" v-for="(item, idx) in targetAnalysis" :key="item.index">
        <el-card :body-style="{ padding: '16px' }">
          <template #header>
            <div class="analysis-header">
              <span class="analysis-title">
                指标 {{ idx + 1 }}：{{ item.statInfo.label }}（{{ item.statInfo.desc }}）
              </span>
              <div class="analysis-header-meta">
                <span
                  v-if="item.currentValue !== null && item.currentValue !== undefined"
                  class="analysis-inline"
                >
                  当前值：<strong>{{ formatValue(item.statId, item.currentValue) }}</strong>
                  <span
                    v-if="item.currentCount !== null && item.currentCount !== undefined"
                    class="count-badge"
                  >
                    +{{ item.currentCount }}
                  </span>
                </span>
                <span v-else class="analysis-inline muted">当前值：未选择</span>
                <span v-if="item.inferInfo" class="analysis-inline">
                  反推次数：<strong>{{ item.inferInfo.suggestedRange }}</strong>
                </span>
              </div>
            </div>
          </template>

          <div v-if="item.fromCurrentValues" class="analysis-section">
            <div class="analysis-section-head">
              <div class="analysis-section-title">
                ① 剩余 {{ item.remaining }} 次全部投入该指标
                <span v-if="item.remaining === 0" class="remaining-zero">（已无剩余）</span>
              </div>
              <div class="analysis-section-body">
                <span class="analysis-inline">
                  可达区间：
                  <strong>
                    {{ formatValue(item.statId, item.fromCurrentRange.min) }} ~
                    {{ formatValue(item.statId, item.fromCurrentRange.max) }}
                  </strong>
                </span>
              </div>
            </div>
            <div class="analysis-values">
              <el-tag
                v-for="v in item.fromCurrentValues"
                :key="`from-${v.val}-${v.times}`"
                size="small"
                :type="Math.abs(v.val - item.currentValue) < 0.05 ? 'danger' : ''"
                class="value-tag"
              >
                {{ formatValue(item.statId, v.val)
                }}<span class="value-times">({{ v.times }})</span>
              </el-tag>
            </div>
          </div>

          <div class="analysis-section">
            <div class="analysis-section-head">
              <div class="analysis-section-title">
                ② 最大次数（{{ item.totalMax }}次）全部投入该指标
              </div>
              <div class="analysis-section-body">
                <span class="analysis-inline">
                  理论区间：
                  <strong>
                    {{ formatValue(item.statId, item.maxRange.min) }} ~
                    {{ formatValue(item.statId, item.maxRange.max) }}
                  </strong>
                </span>
              </div>
            </div>
            <div class="analysis-values">
              <el-tag
                v-for="v in item.maxAllValues"
                :key="`max-${v.val}-${v.times}`"
                size="small"
                class="value-tag"
              >
                {{ formatValue(item.statId, v.val)
                }}<span class="value-times">({{ v.times }})</span>
              </el-tag>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import {
  getAllPossibleValues,
  getAllTieredValues,
  inferUpgradeCount,
  getRange,
  formatValue
} from '@/config/subStats'
import { subStatsPool } from '@/config/stats'

const props = defineProps({
  form: { type: Object, required: true }
})

const targetAnalysis = computed(() => {
  const result = []
  const totalMax = props.form.isThree ? 4 : 5
  const totalAllocated = props.form.subStatCounts?.reduce((sum, n) => sum + (n ?? 0), 0) ?? 0

  for (let i = 0; i < 4; i++) {
    if (!props.form.subStatTargets?.[i]) continue
    const statId = props.form.subStats?.[i]
    if (!statId) continue

    const statInfo = subStatsPool.find((s) => s.id === statId)
    const currentValue = props.form.subStatValues?.[i]
    const currentCount = props.form.subStatCounts?.[i]

    const maxTiered = getAllTieredValues(statId, totalMax)
    const maxValMap = new Map()
    for (const { value, tier } of maxTiered) {
      if (!maxValMap.has(value)) maxValMap.set(value, new Set())
      maxValMap.get(value).add(tier)
    }
    const maxAllValues = [...maxValMap.entries()]
      .sort(([a], [b]) => a - b)
      .map(([val, ts]) => ({ val, times: [...ts].join('|') }))
    const maxRange = getRange(statId, totalMax)

    let inferInfo = null
    let remaining = null
    let fromCurrentValues = null
    let fromCurrentRange = null

    if (currentValue !== null && currentValue !== undefined && currentValue !== '') {
      inferInfo = inferUpgradeCount(statId, currentValue)
      if (currentCount !== null && currentCount !== undefined) {
        remaining = Math.max(0, totalMax - totalAllocated)
        const valMap = new Map()
        for (let t = 0; t <= remaining; t++) {
          const absVals = getAllPossibleValues(statId, currentCount + t)
          for (const v of absVals) {
            if (v < currentValue - 0.001) continue
            if (!valMap.has(v)) valMap.set(v, new Set())
            valMap.get(v).add(t)
          }
        }
        fromCurrentValues = [...valMap.entries()]
          .sort(([a], [b]) => a - b)
          .map(([val, ts]) => ({ val, times: [...ts].join('|') }))
        const len = fromCurrentValues.length
        fromCurrentRange = {
          min: fromCurrentValues[0]?.val ?? currentValue,
          max: fromCurrentValues[len - 1]?.val ?? currentValue
        }
      }
    }

    result.push({
      index: i,
      statId,
      statInfo,
      currentValue,
      currentCount,
      totalMax,
      remaining,
      maxAllValues,
      maxRange,
      inferInfo,
      fromCurrentValues,
      fromCurrentRange
    })
  }
  return result
})
</script>

<style lang="stylus" scoped>
.analysis-empty
  text-align center
  padding 40px 0
  color #909399
  font-size 14px
.analysis-container
  margin-bottom 20px
.analysis-header
  display flex
  justify-content space-between
  align-items center
.analysis-title
  font-size 14px
  font-weight 600
  color #303133
  white-space nowrap
.analysis-header-meta
  display flex
  justify-content flex-end
  align-items center
  gap 16px
  flex-shrink 0
.analysis-section
  margin-bottom 14px
  &:last-child
    margin-bottom 0
.analysis-section-head
  display flex
  justify-content space-between
  align-items center
  gap 16px
.analysis-section-title
  font-size 12px
  color #606266
  padding-left 8px
  border-left 3px solid #409eff
  flex-shrink 0
.analysis-section-body
  display flex
  justify-content flex-end
  align-items center
  gap 16px
  flex 1
  min-width 0
.analysis-inline
  font-size 13px
  color #303133
  white-space nowrap
  strong
    color #409eff
  &.muted
    color #909399
.count-badge
  display inline-block
  margin-left 6px
  padding 1px 6px
  background #ecf5ff
  color #409eff
  border-radius 10px
  font-size 11px
.value-tag
  margin 2px 4px 2px 0
.value-times
  opacity 0.65
  font-size 11px
  margin-left 1px
.remaining-zero
  color #f56c6c
  font-size 12px
  margin-left 6px
.analysis-values
  margin-top 8px
</style>
