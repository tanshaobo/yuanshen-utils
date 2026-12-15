/*
 * @Author: tanshaobo
 * @Date: 2026-02-02 23:12:41
 * @LastEditors: tanshaobo
 * @LastEditTime: 2026-12-05 00:27:28
 * @Description:
 * @FilePath: \yuanshen-utils\src\utils\ArrayExpand.js
 */

/**
 * @description 计算数组交集
 * @param {Array} arr1 
 * @param {Array} arr2 
 * @returns 
 */
export const intersect = (arr1, arr2, id) => {
  if(!Array.isArray(arr1) || (!Array.isArray(arr2))){
    return '存在非数组'
  }
  
  let result 
  if(id){
    result = arr1.reduce((r, i) => {
      let tempR = arr2.find(j =>j.id === i.id)
      if(tempR){
        r.push(tempR)
      }
    }, [])
  }else{
    result = arr1.filter(i => arr2.includes(i))
  }
  
  return result

}
