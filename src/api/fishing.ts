import api from '@/config/axios'

export type Habitat = 'lake' | 'river' | 'coast'
export interface FishSpecies {
  id: number
  name: string
  nameZh: string
  scientificName: string
  habitat: Habitat
  rarity: 'common' | 'uncommon' | 'rare' | 'legendary'
  minMm: number
  maxMm: number
  color: string
}
export interface FishRecord {
  id: number
  count: number
  bestMm: number
  firstCaughtAt: number | null
  historical: boolean
}
export const getFishingCatalog = (): Promise<{ version: number; fish: FishSpecies[] }> =>
  api.get('/public/games/pocket-fishing/catalog')
export const getFishingCollection = (): Promise<{ linked: boolean; fish: FishRecord[] }> =>
  api.get('/user/games/pocket-fishing/collection')
