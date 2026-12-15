/*
 * @Author: tanshaobo
 * @Date: 2026-10-01 22:49:47
 * @LastEditors: tanshaobo
 * @LastEditTime: 2026-12-05 00:27:28
 * @Description:
 * @FilePath: \yuanshen-utils\src\views\Artifacts\Potential\index.vue
 */
<template>
  <div class="potential">
    <StatForm v-model:form="form" />
    <AnalysisPanel :form="form" />
    <StrategyGroup :form="form" />
  </div>
</template>

<script setup>
import { ref } from 'vue'
import StatForm from './components/StatForm.vue'
import AnalysisPanel from './components/AnalysisPanel.vue'
import StrategyGroup from './components/StrategyGroup.vue'

// 从 StatForm v-model:form 接收的表单引用
const form = ref({})
</script>

<style lang="stylus" scoped>
.potential
  padding 20px
</style>
