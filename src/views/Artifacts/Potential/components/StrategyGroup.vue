<template>
  <el-divider content-position="left">策略组</el-divider>

  <div v-if="targetStatIds.length < 2" class="analysis-empty">
    策略组需要同时标记两个期望副属性指标才能启用
  </div>

  <div v-else class="strategy-container">
    <div class="strategy-toolbar">
      <span class="strategy-context">
        目标指标：
        <strong>{{ getStrategyTargetLabel(targetStatIds[0]) }}</strong>
        已分配 {{ targetAlloc.get(targetStatIds[0]) ?? 0 }} 次 /
        <strong>{{ getStrategyTargetLabel(targetStatIds[1]) }}</strong>
        已分配 {{ targetAlloc.get(targetStatIds[1]) ?? 0 }} 次
        <span class="strategy-context-sep">|</span>
        剩余槽位：<strong>{{ strategyRemaining }}</strong>
      </span>
      <el-button type="primary" :icon="Plus" @click="addStrategyRule">添加条件</el-button>
    </div>

    <div class="strategy-rules">
      <el-card
        v-for="(rule, idx) in strategyList"
        :key="rule.id"
        :body-style="{ padding: '12px 16px' }"
        class="strategy-rule-card"
      >
        <div class="strategy-rule-row">
          <span class="strategy-rule-index">{{ idx + 1 }}</span>

          <el-select
            v-model="rule.targetA"
            clearable
            filterable
            placeholder="指标 A"
            class="strategy-select"
          >
            <el-option
              v-for="opt in getStrategyTargetOptions(null)"
              :key="opt.value"
              :label="opt.label"
              :value="opt.value"
            />
          </el-select>

          <el-select v-model="rule.opA" class="strategy-op">
            <el-option label=">" value=">" />
            <el-option label="=" value="=" />
          </el-select>

          <el-select
            v-model="rule.ruleValueA"
            class="strategy-threshold"
            :disabled="!rule.targetA"
            filterable
            placeholder="数值"
          >
            <el-option
              v-for="opt in buildValueOptions(rule.targetA, 0)"
              :key="opt.val"
              :label="`${formatValue(rule.targetA, opt.val)} (+${opt.times})`"
              :value="opt.val"
            />
          </el-select>

          <el-select v-model="rule.logic" class="strategy-logic" :disabled="!rule.targetA">
            <el-option label="且" value="AND" />
            <el-option label="或" value="OR" />
          </el-select>

          <el-select
            v-model="rule.targetB"
            clearable
            filterable
            :placeholder="rule.targetA ? '指标 B（可选）' : '—'"
            class="strategy-select"
            :disabled="!rule.targetA"
          >
            <el-option
              v-for="opt in getStrategyTargetOptions(rule.targetA)"
              :key="opt.value"
              :label="opt.label"
              :value="opt.value"
            />
          </el-select>

          <el-select v-model="rule.opB" class="strategy-op" :disabled="!rule.targetB">
            <el-option label=">" value=">" />
            <el-option label="=" value="=" />
          </el-select>

          <el-select
            v-model="rule.ruleValueB"
            class="strategy-threshold"
            :disabled="!rule.targetB"
            filterable
            placeholder="数值"
          >
            <el-option
              v-for="opt in buildValueOptions(rule.targetB, 0, rule)"
              :key="opt.val"
              :label="`${formatValue(rule.targetB, opt.val)} (+${opt.times})`"
              :value="opt.val"
            />
          </el-select>

          <span class="strategy-prob">
            概率：
            <template v-if="strategyResults.find((r) => r.id === rule.id)?.valid">
              <strong class="prob-success">
                {{ (strategyResults.find((r) => r.id === rule.id).probability * 100).toFixed(4) }}%
              </strong>
            </template>
            <template v-else>
              <strong class="prob-muted">待计算</strong>
            </template>
          </span>

          <el-button
            type="danger"
            link
            :icon="Delete"
            class="strategy-delete"
            @click="removeStrategyRule(rule.id)"
          />
        </div>
      </el-card>
    </div>

    <div class="strategy-footer">
      <el-button @click="accumulateProbabilities">概率累加</el-button>
      <el-button type="primary" @click="recalcStrategies">计算概率</el-button>
    </div>

    <div v-if="accumulatedProb !== null" class="strategy-accumulated">
      <span
        >有效策略数：<strong>{{ accumulatedValidCount }}</strong></span
      >
      <span
        >累加概率：<strong class="prob-success"
          >{{ (accumulatedProb * 100).toFixed(4) }}%</strong
        ></span
      >
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { Plus, Delete } from '@element-plus/icons-vue'
import { getAllPossibleValues, inferUpgradeCount, formatValue } from '@/config/subStats'
import { calcAllStrategies } from '@/utils/strategyProbability'
import { subStatsPool } from '@/config/stats'
const props = defineProps({
  form: { type: Object, required: true }
})

// ========== 自算：从 form 中派生所有输入数据 ==========

const TOTAL_MAX_TIMES = computed(() => (props.form.isThree ? 4 : 5))

const targetStatIds = computed(() => {
  const ids = []
  for (let i = 0; i < 4; i++) {
    if (props.form.subStatTargets?.[i] && props.form.subStats?.[i]) ids.push(props.form.subStats[i])
  }
  return ids
})

const targetStatsInfo = computed(() => {
  const map = new Map()
  for (let i = 0; i < 4; i++) {
    if (props.form.subStatTargets?.[i] && props.form.subStats?.[i]) {
      map.set(props.form.subStats[i], {
        currentValue: props.form.subStatValues?.[i] ?? 0,
        currentAlloc: props.form.subStatCounts?.[i] ?? 0
      })
    }
  }
  return map
})

const totalAllocatedAll = computed(
  () => props.form.subStatCounts?.reduce((sum, n) => sum + (n ?? 0), 0) ?? 0
)

const strategyContext = computed(() => ({
  totalMax: TOTAL_MAX_TIMES.value,
  remainingSlots: Math.max(0, TOTAL_MAX_TIMES.value - totalAllocatedAll.value),
  totalSlots: 4
}))

const targetAlloc = computed(() => {
  const map = new Map()
  for (const [statId, info] of targetStatsInfo.value.entries()) {
    map.set(statId, info.currentAlloc)
  }
  return map
})

const strategyRemaining = computed(() => strategyContext.value.remainingSlots)

// ========== 工厂函数（必须先于 strategyList 声明，否则 const 初始化时 TDZ） ==========

/**
 * 创建一条空的策略规则对象
 * @param {number} id - 唯一标识
 * @returns {{ id: number, targetA: number|null, opA: string, thresholdA: number|null, ruleValueA: number|null, logic: string, targetB: number|null, opB: string, thresholdB: number|null, ruleValueB: number|null }}
 */
const createEmptyRule = (id) => ({
  id,
  targetA: null,
  opA: '>',
  thresholdA: null,
  ruleValueA: null,
  logic: 'AND',
  targetB: null,
  opB: '>',
  thresholdB: null,
  ruleValueB: null
})

// ========== 状态 ==========

let strategyRuleIdSeed = 1
const strategyList = ref([createEmptyRule(strategyRuleIdSeed)])
const strategyResults = ref([])
const accumulatedProb = ref(null)
const accumulatedValidCount = ref(0)

// ========== 业务函数 ==========

/**
 * 从 targetStatsInfo 派生 Map 中读取指定指标的当前值和已分配次数，
 * 找不到时返回零值兜底
 * @param {number} statId - 副属性 ID
 * @returns {{ currentValue: number, currentAlloc: number }}
 */
const getStatCurrentInfo = (statId) =>
  targetStatsInfo.value.get(statId) ?? {
    currentValue: 0,
    currentAlloc: 0
  }

/**
 * 根据用户选中的具体数值，反推最可能对应的强化次数（取最小值）
 * 一个给定数值可能对应多种强化次数组合，此处取最小匹配值
 * @param {number} statId - 副属性 ID
 * @param {number} pickedValue - 用户在下拉中选中的数值
 * @returns {number|null} 反推得到的强化次数，无法匹配时返回 null
 */
const inferTimesFromValue = (statId, pickedValue) => {
  const inferred = inferUpgradeCount(statId, pickedValue)
  const matched = Object.entries(inferred.possibleCounts)
    .filter(([, v]) => v.possible)
    .map(([k]) => +k)
  if (matched.length === 0) return null
  return Math.min(...matched)
}

/**
 * 构建指定指标的可选数值下拉项列表
 * 每项包含 val（实际值）和 times（该值可由哪些强化次数达成，多档用 | 连接）
 * 当 ruleCtx 存在且已选定 targetA 时，会扣除该指标在策略 A 上的最低需求次数，
 * 避免总分配超出剩余槽位
 * @param {number} statId - 当前目标指标 ID
 * @param {number} _ignored - 占位参数（模板调用签名保留）
 * @param {object|null} ruleCtx - 所在规则上下文，用于处理 A/B 指标之间的剩余槽位联动约束
 * @returns {Array<{val: number, times: string}>}
 */
const buildValueOptions = (statId, _ignored, ruleCtx = null) => {
  if (!statId) return []
  const { currentValue, currentAlloc } = getStatCurrentInfo(statId)
  let effectiveRemaining = strategyContext.value.remainingSlots

  if (ruleCtx && ruleCtx.targetA && ruleCtx.targetA !== statId && ruleCtx.thresholdA !== null) {
    const aInfo = getStatCurrentInfo(ruleCtx.targetA)
    const aExtra = Math.max(0, ruleCtx.thresholdA - aInfo.currentAlloc)
    effectiveRemaining = Math.max(0, effectiveRemaining - aExtra)
  }

  const valToTimes = new Map()
  for (let t = 0; t <= effectiveRemaining; t++) {
    const totalTimes = currentAlloc + t
    const absValues = getAllPossibleValues(statId, totalTimes)
    absValues.forEach((v) => {
      const fixed = +v.toFixed(2)
      if (fixed >= currentValue - 0.05) {
        if (!valToTimes.has(fixed)) valToTimes.set(fixed, new Set())
        valToTimes.get(fixed).add(t)
      }
    })
  }
  return [...valToTimes.entries()]
    .sort(([a], [b]) => a - b)
    .map(([val, timesSet]) => ({
      val,
      times: [...timesSet].sort((a, b) => a - b).join('|')
    }))
}

/**
 * 生成策略指标下拉的候选项，排除指定的 excludeId（用于 B 指标排除 A）
 * @param {number|null} excludeId - 需要排除的指标 ID，null 表示不排除
 * @returns {Array<{value: number, label: string}>}
 */
const getStrategyTargetOptions = (excludeId) =>
  targetStatIds.value
    .filter((id) => id !== excludeId)
    .map((id) => {
      const info = subStatsPool.find((s) => s.id === id)
      return { value: id, label: info ? `${info.label}(${info.desc})` : String(id) }
    })

/**
 * 将副属性 ID 转为展示文案（中文名）
 * @param {number} statId - 副属性 ID
 * @returns {string} 展示名，找不到时返回空字符串
 */
const getStrategyTargetLabel = (statId) => {
  if (!statId) return ''
  const info = subStatsPool.find((s) => s.id === statId)
  return info ? info.label : String(statId)
}

/**
 * 在策略列表末尾追加一条空规则，并绑定联动 watcher
 */
const addStrategyRule = () => {
  strategyRuleIdSeed++
  const rule = createEmptyRule(strategyRuleIdSeed)
  strategyList.value.push(rule)
  bindRuleWatchers(rule)
}

/**
 * 删除指定规则。至少保留一条，否则弹出警告。
 * 删除后立即重新计算所有剩余规则的概率
 * @param {number} id - 要删除的规则 ID
 */
const removeStrategyRule = (id) => {
  if (strategyList.value.length <= 1) {
    ElMessage.warning('至少保留一条条件')
    return
  }
  strategyList.value = strategyList.value.filter((r) => r.id !== id)
  recalcStrategies()
}

/**
 * 为单条策略规则绑定 4 个 watcher，处理字段间的级联联动：
 *   - targetA 变化 → 清空 thresholdA/ruleValueA/thresholdB/ruleValueB
 *   - targetB 变化 → 清空 thresholdB/ruleValueB
 *   - ruleValueA 变化 → 反推 thresholdA，同时清空 B 侧
 *   - ruleValueB 变化 → 反推 thresholdB
 * @param {object} rule - 策略规则对象
 */
const bindRuleWatchers = (rule) => {
  watch(
    () => rule.targetA,
    () => {
      rule.thresholdA = null
      rule.ruleValueA = null
      rule.thresholdB = null
      rule.ruleValueB = null
    }
  )

  watch(
    () => rule.targetB,
    () => {
      rule.thresholdB = null
      rule.ruleValueB = null
    }
  )

  watch(
    () => rule.ruleValueA,
    (val) => {
      if (val === null || val === undefined) {
        rule.thresholdA = null
        return
      }
      const finalTimes = inferTimesFromValue(rule.targetA, val)
      if (finalTimes === null) {
        ElMessage.warning('所选数值不在可计算范围内，请重新选择')
        rule.ruleValueA = null
        rule.thresholdA = null
        return
      }
      rule.thresholdA = finalTimes
      rule.thresholdB = null
      rule.ruleValueB = null
    }
  )

  watch(
    () => rule.ruleValueB,
    (val) => {
      if (val === null || val === undefined) {
        rule.thresholdB = null
        return
      }
      const finalTimes = inferTimesFromValue(rule.targetB, val)
      if (finalTimes === null) {
        ElMessage.warning('所选数值不在可计算范围内，请重新选择')
        rule.ruleValueB = null
        rule.thresholdB = null
        return
      }
      rule.thresholdB = finalTimes
    }
  )
}

strategyList.value.forEach(bindRuleWatchers)

/**
 * 调用概率计算工具，用当前策略列表和上下文（剩余槽位等）刷新每条规则的 probability。
 * 目标指标不足时清空所有结果，并重置累加状态
 */
const recalcStrategies = () => {
  if (targetStatIds.value.length === 0) {
    strategyResults.value = []
    accumulatedProb.value = null
    accumulatedValidCount.value = 0
    return
  }
  strategyResults.value = calcAllStrategies(strategyList.value, strategyContext.value)
  accumulatedProb.value = null
  accumulatedValidCount.value = 0
}

/**
 * 累加所有有效（valid=true 且 probability 非 null）策略的概率值，
 * 用于展示「至少命中一条」的联合概率估计
 */
const accumulateProbabilities = () => {
  const validItems = strategyResults.value.filter((r) => r.valid && r.probability !== null)
  accumulatedValidCount.value = validItems.length
  if (validItems.length === 0) {
    accumulatedProb.value = 0
    return
  }
  accumulatedProb.value = validItems.reduce((sum, r) => sum + r.probability, 0)
}

watch(
  [targetStatIds, strategyContext],
  () => {
    recalcStrategies()
  },
  { deep: true }
)
</script>

<style lang="stylus" scoped>
.analysis-empty
  text-align center
  padding 40px 0
  color #909399
  font-size 14px
.strategy-container
  margin-bottom 20px
.strategy-alert
  margin-bottom 12px
.strategy-toolbar
  display flex
  justify-content space-between
  align-items center
  margin-bottom 12px
.strategy-context
  font-size 13px
  color #606266
  strong
    color #303133
.strategy-context-sep
  margin 0 10px
  color #dcdfe6
.strategy-rules
  display flex
  flex-direction column
  gap 10px
.strategy-rule-card
.strategy-rule-row
  display flex
  align-items center
  gap 8px
  flex-wrap nowrap
.strategy-rule-index
  width 20px
  height 20px
  line-height 20px
  text-align center
  border-radius 50%
  background #ecf5ff
  color #409eff
  font-size 12px
  font-weight 600
  flex-shrink 0
.strategy-select
  width 170px
  flex-shrink 0
.strategy-op
  width 60px
  flex-shrink 0
.strategy-threshold
  width 120px
  flex-shrink 0
.strategy-logic
  width 60px
  flex-shrink 0
.strategy-prob
  margin-left auto
  font-size 13px
  color #606266
  white-space nowrap
  .prob-success
    color #67c23a
  .prob-muted
    color #909399
.strategy-delete
  flex-shrink 0
.strategy-footer
  margin-top 12px
  display flex
  justify-content flex-end
  gap 8px
.strategy-accumulated
  margin-top 12px
  padding 10px 16px
  background #f0f9eb
  border 1px solid #e1f3d8
  border-radius 4px
  display flex
  justify-content flex-end
  gap 24px
  font-size 14px
  span
    color #606266
    strong
      color #303133
      margin-left 4px
</style>
