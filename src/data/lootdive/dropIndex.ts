// ビルド時に「アイテム → 入手元」の逆引きインデックスを構築
import dungeonsData from './game/dungeons.json'
import monstersData from './game/monsters.json'
import itemsData from './game/items.json'

// Sources keep only IDs; callers resolve localized names via i18n.ts helpers.
export interface DungeonDropSource {
  dungeonId: string
  category: 'common' | 'dungeon'
  dropRate: number | null
}

export interface MonsterDropSource {
  monsterId: string
  dropRate: number
}

type DungeonEntry = {
  id: string
  dropTable?: {
    common?: { itemId: string; dropRate: number }[]
    dungeon?: { itemId: string; dropRate: number }[]
  }
}

type MonsterEntry = {
  id: string
  uniqueDrop?: { itemId: string; dropRate: number } | null
  uniqueDrops?: { itemId: string; dropRate: number }[]
}

const dungeonDrops: Record<string, DungeonDropSource[]> = {}
const monsterDrops: Record<string, MonsterDropSource[]> = {}

for (const [key, v] of Object.entries(dungeonsData.dungeons as Record<string, unknown>)) {
  if (key.startsWith('_') || key.startsWith('debug_')) continue
  const d = v as DungeonEntry
  if (!d?.id) continue
  for (const cat of ['common', 'dungeon'] as const) {
    const list = d.dropTable?.[cat] ?? []
    for (const drop of list) {
      if (!dungeonDrops[drop.itemId]) dungeonDrops[drop.itemId] = []
      dungeonDrops[drop.itemId].push({
        dungeonId: d.id,
        category: cat,
        dropRate: drop.dropRate,
      })
    }
  }
}

for (const [key, v] of Object.entries(monstersData.monsters as Record<string, unknown>)) {
  if (key.startsWith('_')) continue
  const m = v as MonsterEntry
  if (!m?.id) continue
  const drops = m.uniqueDrops?.length
    ? m.uniqueDrops
    : m.uniqueDrop
      ? [m.uniqueDrop]
      : []
  for (const drop of drops) {
    if (!monsterDrops[drop.itemId]) monsterDrops[drop.itemId] = []
    monsterDrops[drop.itemId].push({
      monsterId: m.id,
      dropRate: drop.dropRate,
    })
  }
}

// 異次元ラッシュ・次元回廊で、敵1体ごとに落ちる新ユニーク。
// アプリ側では data/items.ts の END_CONTENT_UNIQUE_POOL にあり、JSON に無いので手で写す。ドロップ率は載せない
const END_CONTENT_UNIQUE_POOL = [
  'retaliation_bulwark',
  'frost_sigil',
  'execution_blade',
  'annihilation_staff',
  'world_tree_branch',
  'torment_fang',
  'duality_gauntlet',
  'arcane_step',
  'funeral_shroud',
  'void_compass',
]
const endContentUniqueIds = new Set(END_CONTENT_UNIQUE_POOL)
const endContentDungeonIds = Object.keys(dungeonsData.dungeons as Record<string, unknown>).filter(
  (key) => key.startsWith('dimensional_rush_') || key === 'dimensional_corridor'
)
for (const itemId of END_CONTENT_UNIQUE_POOL) {
  if (!dungeonDrops[itemId]) dungeonDrops[itemId] = []
  for (const dungeonId of endContentDungeonIds) {
    dungeonDrops[itemId].push({ dungeonId, category: 'dungeon', dropRate: null })
  }
}

export function isEndContentUnique(itemId: string): boolean {
  return endContentUniqueIds.has(itemId)
}

export const END_CONTENT_UNIQUE_INFO = {
  count: END_CONTENT_UNIQUE_POOL.length,
}

const commonDropIds = new Set<string>((itemsData.commonDrops as string[]) ?? [])

export function isCommonDrop(itemId: string): boolean {
  return commonDropIds.has(itemId)
}

export function getDungeonSources(itemId: string): DungeonDropSource[] {
  return dungeonDrops[itemId] ?? []
}

export function getMonsterSources(itemId: string): MonsterDropSource[] {
  return monsterDrops[itemId] ?? []
}
