<template>
  <el-form :model="form" label-width="100px">
    <el-row :gutter="20">
      <el-col :span="8">
        <el-form-item label="所属套装">
          <el-select v-model="form.relics" clearable filterable placeholder="请选择套装">
            <el-option
              v-for="item in relicsList"
              :key="item.id"
              :label="item.label"
              :value="item.id"
            />
          </el-select>
        </el-form-item>
      </el-col>
      <el-col :span="8">
        <el-form-item label="部位">
          <el-select v-model="form.parts" clearable filterable placeholder="请选择部位">
            <el-option
              v-for="item in partsList"
              :key="item.id"
              :label="item.label"
              :value="item.id"
            />
          </el-select>
        </el-form-item>
      </el-col>
      <el-col :span="8">
        <el-form-item label="当前强化次数">
          <el-select v-model="form.upgradeCount" placeholder="请选择强化次数">
            <el-option v-for="n in upgradeCountOptions" :key="n" :label="n" :value="n" />
          </el-select>
        </el-form-item>
      </el-col>
    </el-row>
    <el-row :gutter="20">
      <el-col :span="8">
        <el-form-item>
          <el-checkbox v-model="form.isThree">初始三词条</el-checkbox>
        </el-form-item>
      </el-col>
      <el-col :span="8">
        <el-form-item label="主属性">
          <el-select
            v-model="form.mainStat"
            :disabled="!form.parts"
            clearable
            filterable
            :placeholder="form.parts ? '请选择主属性' : '请先选择部位'"
          >
            <el-option
              v-for="item in mainStatOptions"
              :key="item.id"
              :label="`${item.label} - ${item.desc}`"
              :value="item.id"
            />
          </el-select>
        </el-form-item>
      </el-col>
    </el-row>

    <el-divider content-position="left">
      副属性
      <span class="divider-tip"> 总剩余次数：{{ upgradeRemaining }} </span>
    </el-divider>

    <el-row :gutter="20">
      <el-col :span="24" v-for="i in 4" :key="`sub-${i - 1}`">
        <el-form-item :label="`副属性 ${i}`">
          <el-row :gutter="10" style="width: 100%">
            <el-col :span="9">
              <el-select
                v-model="form.subStats[i - 1]"
                :disabled="getSubStatDisabled(i - 1)"
                clearable
                filterable
                :placeholder="getSubStatPlaceholder(i - 1)"
              >
                <el-option
                  v-for="item in getSubStatPool(i - 1)"
                  :key="item.id"
                  :label="`${item.label} - ${item.desc}`"
                  :value="item.id"
                />
              </el-select>
            </el-col>
            <el-col :span="5">
              <el-select
                v-model="form.subStatCounts[i - 1]"
                :disabled="!form.subStats[i - 1]"
                :placeholder="form.subStats[i - 1] ? '次数' : '—'"
              >
                <el-option
                  v-for="n in getCountOptions(i - 1)"
                  :key="n"
                  :label="`+${n}`"
                  :value="n"
                />
              </el-select>
            </el-col>
            <el-col :span="10">
              <div class="sub-stat-value-row">
                <el-select
                  v-model="form.subStatValues[i - 1]"
                  :disabled="!form.subStatCounts[i - 1] && form.subStatCounts[i - 1] !== 0"
                  clearable
                  filterable
                  :placeholder="getValPlaceholder(i - 1)"
                  class="value-select"
                >
                  <el-option
                    v-for="opt in getValueOptions(i - 1)"
                    :key="opt.val"
                    :label="opt.label"
                    :value="opt.val"
                  />
                </el-select>
                <el-checkbox
                  v-model="form.subStatTargets[i - 1]"
                  :disabled="isTargetDisabled(i - 1)"
                  class="target-check"
                >
                  标记当前指标
                </el-checkbox>
              </div>
            </el-col>
          </el-row>
        </el-form-item>
      </el-col>
    </el-row>
  </el-form>
</template>

<script setup>
import { reactive, computed, watch, nextTick, onMounted } from 'vue'
import { relicsList, partsList } from '@/config/relics'
import { getMainStatsByPart, subStatsPool } from '@/config/stats'
import { getAllPossibleValues, formatValue } from '@/config/subStats'

const emit = defineEmits(['update:form'])

/** 表单响应式结构定义（不含初始赋值） */
const form = reactive({
  /** 所属套装 ID */
  relics: '',
  /** 圣遗物部位 ID（花/羽/沙/杯/头） */
  parts: '',
  /** 强化总次数：三词条最多 4，四词条最多 5 */
  upgradeCount: 0,
  /** 是否为初始三词条圣遗物（决定最大强化次数） */
  isThree: false,
  /** 主属性 ID，由部位决定候选池 */
  mainStat: null,
  /** 四条副属性的词条 ID（null 表示未选） */
  subStats: [null, null, null, null],
  /** 四条副属性各自分配到的强化次数（null 表示未分配） */
  subStatCounts: [null, null, null, null],
  /** 四条副属性各自的实际数值档位（null 表示未选） */
  subStatValues: [null, null, null, null],
  /** 四条副属性是否标记为目标指标（上限 MAX_TARGETS=2） */
  subStatTargets: [false, false, false, false]
})

/**
 * 初始化表单默认值
 * 从静态配置的首项回填 relics / parts / mainStat
 */
const initForm = () => {
  const firstPart = partsList[0]?.id ?? ''
  form.relics = relicsList[0]?.id ?? ''
  form.parts = firstPart
  form.mainStat = getMainStatsByPart(firstPart)?.[0]?.id ?? null
}

/** 组件挂载后初始化默认值并同步给父组件 */
onMounted(() => {
  initForm()
  emit('update:form', form)
})

/** 目标指标标记的最大数量 */
const MAX_TARGETS = 2

/**
 * 从指定索引开始，级联重置副属性链上的指定字段
 * @param {number} from - 重置起始索引（0 ~ 3）
 * @param {Object} [options] - 控制重置范围，默认全部重置
 * @param {boolean} [options.stats=true] - 是否重置词条 ID
 * @param {boolean} [options.counts=true] - 是否重置强化次数
 * @param {boolean} [options.values=true] - 是否重置数值
 * @param {boolean} [options.targets=true] - 是否重置目标标记
 */
const resetSubChain = (from = 0, options = {}) => {
  const { stats = true, counts = true, values = true, targets = true } = options
  for (let j = from; j < 4; j++) {
    if (stats) form.subStats[j] = null
    if (counts) form.subStatCounts[j] = null
    if (values) form.subStatValues[j] = null
    if (targets) form.subStatTargets[j] = false
  }
}

/** 根据当前圣遗物部位，返回该部位可出现的主属性选项列表 */
const mainStatOptions = computed(() => getMainStatsByPart(form.parts))

/**
 * 根据「初始三词条」开关，计算强化次数下拉的可选项列表
 * 三词条圣遗物最多强化 4 次，四词条最多 5 次
 */
const upgradeCountOptions = computed(() => (form.isThree ? [0, 1, 2, 3, 4] : [0, 1, 2, 3, 4, 5]))

/**
 * 累计计算前 i 项已消耗的强化次数总和
 * @param {number} i - 当前位置索引（不含）
 * @returns {number} 前 i 项分配的次数之和
 */
const allocatedBefore = (i) => form.subStatCounts.slice(0, i).reduce((sum, n) => sum + (n ?? 0), 0)

/** 剩余可用强化次数 = 总强化次数 - 已分配给四条副属性的次数 */
const upgradeRemaining = computed(() => {
  const total = form.upgradeCount ?? 0
  return Math.max(0, total - allocatedBefore(4))
})

/**
 * 计算第 i 条副属性的可选词条池
 * 排除主属性和 i 之前已选中的副属性（圣遗物不重复）
 * @param {number} i - 副属性索引（0 ~ 3）
 * @returns {Array} 可选项列表
 */
const getSubStatPool = (i) => {
  const excluded = [form.mainStat, ...form.subStats.slice(0, i)].filter(Boolean)
  return subStatsPool.filter((s) => !excluded.includes(s.id))
}

/**
 * 判断第 i 条副属性下拉框是否应禁用
 * 第 0 条依赖主属性，后续条目依赖前一条副属性的选择
 * @param {number} i - 副属性索引
 * @returns {boolean}
 */
const getSubStatDisabled = (i) => {
  if (i === 0) return !form.mainStat
  return !form.subStats[i - 1]
}

/**
 * 根据前置依赖状态，返回副属性下拉框的占位提示文本
 * @param {number} i - 副属性索引
 * @returns {string}
 */
const getSubStatPlaceholder = (i) => {
  if (!form.mainStat && i === 0) return '请先选择主属性'
  if (i > 0 && !form.subStats[i - 1]) return `请先选择副属性${i}`
  return '请选择属性'
}

/**
 * 计算第 i 条副属性可分配的强化次数选项
 * 受剩余次数、是否末位等约束：末位在已确定词条时会锁定剩余全部次数
 * @param {number} i - 副属性索引
 * @returns {number[]} 可选次数数组
 */
const getCountOptions = (i) => {
  const total = form.upgradeCount ?? 0
  const remaining = total - allocatedBefore(i)
  const isLast = i === 3
  const isLocked = isLast && remaining === 0

  if (isLocked && form.subStats[i]) return [0]
  if (remaining <= 0 && !form.subStats[i]) return [0]
  if (remaining < 0) return []

  const max = Math.max(0, remaining)
  const arr = []
  for (let n = 0; n <= max; n++) arr.push(n)
  if (isLast && form.subStats[i] && remaining >= 0) return [arr[arr.length - 1]]
  return arr
}

/**
 * 根据词条 ID 和强化次数，返回所有可能出现的数值选项
 * 数值由圣遗物词条的档位表 + 强化次数共同决定
 * @param {number} i - 副属性索引
 * @returns {Array<{val: number, label: string}>}
 */
const getValueOptions = (i) => {
  const statId = form.subStats[i]
  const times = form.subStatCounts[i]
  if (!statId || times === null || times === undefined) return []

  const isInitial = times === 0
  return getAllPossibleValues(statId, times).map((val) => ({
    val,
    label: isInitial
      ? `${formatValue(statId, val)} (初始)`
      : `${formatValue(statId, val)} (+${times})`
  }))
}

/**
 * 根据前置依赖状态，返回数值下拉框的占位提示文本
 * @param {number} i - 副属性索引
 * @returns {string}
 */
const getValPlaceholder = (i) => {
  if (!form.subStats[i]) return '—'
  if (form.subStatCounts[i] === null || form.subStatCounts[i] === undefined) return '请先选择次数'
  return '请选择数值'
}

/** 当前已标记为「目标指标」的副属性数量 */
const targetSelectedCount = computed(() => form.subStatTargets.filter(Boolean).length)

/**
 * 判断第 i 条副属性的目标标记复选框是否应禁用
 * 未选词条时禁用；已达 MAX_TARGETS 上限且当前条未被选中时禁用
 * @param {number} i - 副属性索引
 * @returns {boolean}
 */
const isTargetDisabled = (i) => {
  if (!form.subStats[i]) return true
  if (form.subStatTargets[i]) return false
  return targetSelectedCount.value >= MAX_TARGETS
}

/**
 * 自动填充指定副属性的次数和数值
 * 选择词条后，按剩余次数的首个可用档位和该档位的首个数值自动填入，减少用户操作
 * @param {number} i - 副属性索引
 */
const autoFillSubStat = (i) => {
  const countOpts = getCountOptions(i)
  if (countOpts.length === 0) return
  form.subStatCounts[i] = countOpts[0]
  nextTick(() => {
    const valOpts = getValueOptions(i)
    if (valOpts.length > 0) {
      form.subStatValues[i] = valOpts[0].val
    }
  })
}

/** 监听部位变化：切换默认主属性 + 级联重置全部副属性 */
watch(
  () => form.parts,
  () => {
    form.mainStat = getMainStatsByPart(form.parts)?.[0]?.id ?? null
    resetSubChain(0)
  }
)

/** 监听主属性变化：主属性不允许出现在副属性中，重置全部副属性 */
watch(
  () => form.mainStat,
  () => {
    resetSubChain(0)
  }
)

/** 监听强化次数变化：重新分配次数后所有副属性的次数/数值都可能失效 */
watch(
  () => form.upgradeCount,
  () => {
    resetSubChain(0)
  }
)

/** 监听三词条开关：开关切换会改变最大允许强化次数，超限自动截断并重置副属性 */
watch(
  () => form.isThree,
  (val) => {
    const max = val ? 4 : 5
    if (form.upgradeCount !== null && form.upgradeCount > max) {
      form.upgradeCount = max
    }
    resetSubChain(0)
  }
)

/** 为每条副属性分别建立 watch，实现链式依赖和自动填充 */
for (let i = 0; i < 4; i++) {
  /** 监听第 i 条副属性词条变化：重置后续链 + 自动填充当前条的次数和数值 */
  watch(
    () => form.subStats[i],
    () => {
      resetSubChain(i + 1)
      autoFillSubStat(i)
    }
  )

  /** 监听第 i 条副属性次数变化：清空当前条数值 + 重置后续条的次数/数值/目标标记（保留词条） + 自动填当前条的首个可选数值 */
  watch(
    () => form.subStatCounts[i],
    () => {
      form.subStatValues[i] = null
      resetSubChain(i + 1, { stats: false })
      nextTick(() => {
        if (form.subStats[i] && form.subStatCounts[i] !== null) {
          const valOpts = getValueOptions(i)
          if (valOpts.length > 0) {
            form.subStatValues[i] = valOpts[0].val
          }
        }
      })
    }
  )
}
</script>

<style lang="stylus" scoped>
.divider-tip
  font-size 12px
  color #909399
  margin-left 12px
  font-weight normal
.sub-stat-value-row
  display flex
  align-items center
  gap 10px
  width 100%
.value-select
  flex 1
  min-width 0
.target-check
  flex-shrink 0
  white-space nowrap
</style>
