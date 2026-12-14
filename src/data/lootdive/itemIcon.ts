import itemIcons from './game/itemIcons.json'

// アプリの data/itemIcons.ts の getItemIcon と同じ順で選ぶ:
// 固有アイコン > 回避装備のアイコン > 武器種類（杖）> 部位のアイコン
const ITEM_ICONS = itemIcons as Record<string, string>
const EVASION_SLOTS = new Set(['armor', 'gloves', 'boots', 'accessory'])

export interface IconItemLike {
  id: string
  slot: string
  weaponType?: string
}

export function itemIconPath(item: IconItemLike, gameSlug = 'lootdive'): string {
  const file = ITEM_ICONS[item.id]
    ?? (item.id.includes('_evasion_') && EVASION_SLOTS.has(item.slot) ? `evasion_${item.slot}` : undefined)
    ?? (item.slot === 'weapon' && item.weaponType === 'staff' ? 'staff' : item.slot)
  return `/${gameSlug}/images/items/${file}.png`
}

// アプリの utils/item.ts の isUniqueItem と同じ判定（固定MODがあればユニーク）
export function isUniqueItem(item: { fixedMods?: unknown[] }): boolean {
  return (item.fixedMods?.length ?? 0) > 0
}
