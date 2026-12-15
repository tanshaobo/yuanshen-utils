/*
 * @Author: tanshaobo
 * @Date: 2022-08-18 01:22:08
 * @LastEditors: tanshaobo
 * @LastEditTime: 2022-08-18 01:22:08
 * @Description:
 * @FilePath: \yuanshen-utils\src\store\modules\test.js
 */
const state = {
  count: 10
}

const mutations = {
  SET_COUNT(state, count) {
    state.count = count
  }
}

const actions = {
  set_count({ commit }, count) {
    commit('SET_COUNT', count)
  }
}

export default {
  namespaced: true,
  state,
  mutations,
  actions
}
