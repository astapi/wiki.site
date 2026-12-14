import { t, type Lang } from '../../i18n/site'
import appJa from './locales/ja.json'
import appKo from './locales/ko.json'
import appZh from './locales/zh.json'
import appEn from './locales/en.json'

export interface ModLike {
  type: string
  value?: number
  min?: number
  max?: number
}

type AppLocale = {
  modDescriptions?: Record<string, string>
  modDetails?: Record<string, string>
  passiveNodes?: Record<string, { name?: string }>
}
const APP_LOCALES: Record<Lang, AppLocale> = {
  ja: appJa as AppLocale,
  ko: appKo as AppLocale,
  zh: appZh as AppLocale,
  en: appEn as AppLocale,
}

// アプリ側 core/uniqueEffects.ts / data/passiveTree.ts の定数を写したもの
const CHILL_STACK_MAX = 5
const CHILL_STACK_SLOW_PCT = 5
const CRIT_OVERFLOW_CAP_PCT = 150
const IGNITE_PARALLEL_REDUCE_PCT = 45
const KEYSTONE_COMPASS_RADIUS = 3
const KEYSTONE_COMPASS_TARGETS = [
  'cri_b3_k',
  'def_b2_k',
  'def_b3_k',
  'poi_b2_k',
  'poi_b3_k',
  'pet_b3_k',
  'frz_b3_k',
  'ign_b3_k',
  'min_b2_k',
  'min_b3_k',
]

// 名前だけで出るMOD（アプリでは名前をタップで中身を出す）。
// wiki では「名前: 中身」で出す。文言はアプリのロケール (modDescriptions / modDetails) から引く
const NAMED_MOD_KEYS: Record<string, string> = {
  block_retaliate_pct: 'blockRetaliate',
  chill_stacking: 'chillStacking',
  crit_overflow_to_crit_damage: 'critOverflowToCritDamage',
  ignite_parallel: 'igniteParallel',
  overheal_to_shield: 'overhealToShield',
  crit_ailment_damage_pct: 'critAilmentDamage',
  direct_damage_less_pct: 'directDamageLess',
  fire_ice_inc_pct: 'fireIceInc',
  crit_skill_cooldown_pct: 'critSkillCooldown',
  temp_minion_burst_pct: 'tempMinionBurst',
  keystone_compass: 'keystoneCompass',
}

function interpolate(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, k) => (vars[k] === undefined ? '' : String(vars[k])))
}

function appText(lang: Lang, ns: 'modDescriptions' | 'modDetails', key: string): string | undefined {
  return APP_LOCALES[lang][ns]?.[key] ?? APP_LOCALES.ja[ns]?.[key]
}

function keystoneName(lang: Lang, id: string): string {
  return APP_LOCALES[lang].passiveNodes?.[id]?.name ?? APP_LOCALES.ja.passiveNodes?.[id]?.name ?? id
}

function getNamedModDescription(mod: ModLike, lang: Lang, val: string): string {
  const key = NAMED_MOD_KEYS[mod.type]
  const name = appText(lang, 'modDescriptions', key)
  const detail = appText(lang, 'modDetails', key)
  if (!name) return ''

  const vars: Record<string, string | number> = {
    value: val,
    max: CHILL_STACK_MAX,
    slow: CHILL_STACK_SLOW_PCT,
    cap: CRIT_OVERFLOW_CAP_PCT,
    reduce: IGNITE_PARALLEL_REDUCE_PCT,
    radius: KEYSTONE_COMPASS_RADIUS,
  }

  if (mod.type === 'keystone_compass') {
    const hasRange = typeof mod.min === 'number' && typeof mod.max === 'number' && mod.min !== mod.max
    if (hasRange) {
      const targets = KEYSTONE_COMPASS_TARGETS.map((id) => keystoneName(lang, id)).join(' / ')
      vars.keystone = t(lang, 'modDescriptions.keystoneCompassRandom')
      const head = interpolate(name, vars)
      vars.keystone = t(lang, 'modDescriptions.keystoneCompassChosen')
      const body = detail ? interpolate(detail, vars) : ''
      const list = t(lang, 'modDescriptions.keystoneCompassTargets', { list: targets })
      return [body ? `${head}: ${body}` : head, list].join(' ')
    }
    const id = KEYSTONE_COMPASS_TARGETS[Math.round(mod.value ?? 0) - 1]
    vars.keystone = id ? keystoneName(lang, id) : '?'
  }

  const head = interpolate(name, vars)
  return detail ? `${head}: ${interpolate(detail, vars)}` : head
}

// Returns a localized description for the given MOD. String templates live in
// src/i18n/lootdive/{lang}.json under `modDescriptions`. Returns '' for unknown
// types (preserves existing behavior).
export function getModDescription(mod: ModLike, lang: Lang = 'ja'): string {
  const hasRange = typeof mod.min === 'number' && typeof mod.max === 'number'
  const val = hasRange ? `${mod.min}~${mod.max}` : String(mod.value ?? 0)
  const numeric = typeof mod.value === 'number' ? mod.value : 0
  const sign = hasRange ? '' : numeric >= 0 ? '+' : ''

  if (mod.type in NAMED_MOD_KEYS) return getNamedModDescription(mod, lang, val)

  // Existence check: only known types have a template in the dictionary.
  const template = t(lang, `modDescriptions.${mod.type}`)
  if (template === `modDescriptions.${mod.type}`) return ''

  return t(lang, `modDescriptions.${mod.type}`, { value: val, sign })
}
