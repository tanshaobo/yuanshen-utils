/*
 * @Author: tanshaobo
 * @Date: 2022-08-19 22:45:05
 * @LastEditors: tanshaobo
 * @LastEditTime: 2026-10-27 22:27:16
 * @Description: 角色配置
 * @FilePath: \yuanshen-utils\src\config\role.js
 */
import { AnemoRoleList } from './Elemental/Anemo'
import { CryoRoleList } from './Elemental/Cryo'
import { DendroRoleList } from './Elemental/Dendro'
import { ElectroRoleList } from './Elemental/Electro'
import { GeoRoleList } from './Elemental/Geo'
import { HydroRoleList } from './Elemental/Hydro'
import { PryoRoleList } from './Elemental/Pryo'

export const roleList = [
  ...AnemoRoleList,
  ...CryoRoleList,
  ...DendroRoleList,
  ...ElectroRoleList,
  ...GeoRoleList,
  ...HydroRoleList,
  ...PryoRoleList
]

export default roleList