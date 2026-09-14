import type { LocalizedText } from '@/i18n/language'

/** Continents — the first level of the region tree. */
export const Continent = {
  Europe: 'europe',
  Asia: 'asia',
  Africa: 'africa',
  NorthAmerica: 'north-america',
  SouthAmerica: 'south-america',
  Oceania: 'oceania',
  Antarctica: 'antarctica',
} as const

export type Continent = (typeof Continent)[keyof typeof Continent]

/**
 * Subregions — the leaves of the tree. Every country belongs to exactly one.
 * Antarctica has no subdivision, so it is a leaf itself.
 */
export const Subregion = {
  // Europe
  Scandinavia: 'scandinavia',
  NordicEurope: 'nordic-europe',
  BritishIsles: 'british-isles',
  WesternEurope: 'western-europe',
  CentralEurope: 'central-europe',
  Balkans: 'balkans',
  SouthernEurope: 'southern-europe',
  EasternEurope: 'eastern-europe',

  // Asia
  Siberia: 'siberia',
  CentralAsia: 'central-asia',
  Caucasus: 'caucasus',
  MiddleEast: 'middle-east',
  SouthAsia: 'south-asia',
  EastAsia: 'east-asia',
  SoutheastAsia: 'southeast-asia',

  // Africa
  Maghreb: 'maghreb',
  Sahara: 'sahara',
  Sahel: 'sahel',
  WestAfrica: 'west-africa',
  CentralAfrica: 'central-africa',
  HornOfAfrica: 'horn-of-africa',
  EastAfrica: 'east-africa',
  SouthernAfrica: 'southern-africa',
  IslandAfrica: 'island-africa',

  // North America
  Canada: 'canada',
  UnitedStates: 'united-states',
  Mexico: 'mexico',
  CentralAmerica: 'central-america',
  Caribbean: 'caribbean',

  // South America
  Andes: 'andes',
  Amazonia: 'amazonia',
  Guianas: 'guianas',
  Brazil: 'brazil',
  SouthernCone: 'southern-cone',

  // Oceania
  AustraliaAndNewZealand: 'australia-and-new-zealand',
  Melanesia: 'melanesia',
  Micronesia: 'micronesia',
  Polynesia: 'polynesia',

  // Antarctica (a leaf with no siblings)
  Antarctica: 'antarctica',
} as const

export type Subregion = (typeof Subregion)[keyof typeof Subregion]

export type RegionNode = {
  id: string
  name: LocalizedText
  children?: RegionNode[]
}

const leaf = (id: Subregion, pl: string, en: string): RegionNode => ({
  id,
  name: { pl, en },
})

/** The full region tree: World → continents → subregions. */
export const REGION_TREE: RegionNode = {
  id: 'world',
  name: { pl: 'Świat', en: 'World' },
  children: [
    {
      id: Continent.Europe,
      name: { pl: 'Europa', en: 'Europe' },
      children: [
        leaf(Subregion.Scandinavia, 'Skandynawia', 'Scandinavia'),
        leaf(Subregion.NordicEurope, 'Europa Nordycka', 'Nordic Europe'),
        leaf(Subregion.BritishIsles, 'Wyspy Brytyjskie', 'British Isles'),
        leaf(Subregion.WesternEurope, 'Europa Zachodnia', 'Western Europe'),
        leaf(Subregion.CentralEurope, 'Europa Środkowa', 'Central Europe'),
        leaf(Subregion.Balkans, 'Bałkany', 'Balkans'),
        leaf(Subregion.SouthernEurope, 'Europa Południowa', 'Southern Europe'),
        leaf(Subregion.EasternEurope, 'Europa Wschodnia', 'Eastern Europe'),
      ],
    },
    {
      id: Continent.Asia,
      name: { pl: 'Azja', en: 'Asia' },
      children: [
        leaf(Subregion.Siberia, 'Syberia', 'Siberia'),
        leaf(Subregion.CentralAsia, 'Azja Centralna', 'Central Asia'),
        leaf(Subregion.Caucasus, 'Kaukaz', 'Caucasus'),
        leaf(Subregion.MiddleEast, 'Bliski Wschód', 'Middle East'),
        leaf(Subregion.SouthAsia, 'Azja Południowa', 'South Asia'),
        leaf(Subregion.EastAsia, 'Azja Wschodnia', 'East Asia'),
        leaf(Subregion.SoutheastAsia, 'Azja Południowo-Wschodnia', 'Southeast Asia'),
      ],
    },
    {
      id: Continent.Africa,
      name: { pl: 'Afryka', en: 'Africa' },
      children: [
        leaf(Subregion.Maghreb, 'Maghreb', 'Maghreb'),
        leaf(Subregion.Sahara, 'Sahara', 'Sahara'),
        leaf(Subregion.Sahel, 'Sahel', 'Sahel'),
        leaf(Subregion.WestAfrica, 'Afryka Zachodnia', 'West Africa'),
        leaf(Subregion.CentralAfrica, 'Afryka Środkowa', 'Central Africa'),
        leaf(Subregion.HornOfAfrica, 'Róg Afryki', 'Horn of Africa'),
        leaf(Subregion.EastAfrica, 'Afryka Wschodnia', 'East Africa'),
        leaf(Subregion.SouthernAfrica, 'Afryka Południowa', 'Southern Africa'),
        leaf(Subregion.IslandAfrica, 'Afryka Wyspiarska', 'Island Africa'),
      ],
    },
    {
      id: Continent.NorthAmerica,
      name: { pl: 'Ameryka Północna', en: 'North America' },
      children: [
        leaf(Subregion.Canada, 'Kanada', 'Canada'),
        leaf(Subregion.UnitedStates, 'Stany Zjednoczone', 'United States'),
        leaf(Subregion.Mexico, 'Meksyk', 'Mexico'),
        leaf(Subregion.CentralAmerica, 'Ameryka Środkowa', 'Central America'),
        leaf(Subregion.Caribbean, 'Karaiby', 'Caribbean'),
      ],
    },
    {
      id: Continent.SouthAmerica,
      name: { pl: 'Ameryka Południowa', en: 'South America' },
      children: [
        leaf(Subregion.Andes, 'Andy', 'Andes'),
        leaf(Subregion.Amazonia, 'Amazonia', 'Amazonia'),
        leaf(Subregion.Guianas, 'Gujana', 'Guianas'),
        leaf(Subregion.Brazil, 'Brazylia', 'Brazil'),
        leaf(Subregion.SouthernCone, 'Stożek Południowy', 'Southern Cone'),
      ],
    },
    {
      id: Continent.Oceania,
      name: { pl: 'Oceania', en: 'Oceania' },
      children: [
        leaf(
          Subregion.AustraliaAndNewZealand,
          'Australia i Nowa Zelandia',
          'Australia and New Zealand',
        ),
        leaf(Subregion.Melanesia, 'Melanezja', 'Melanesia'),
        leaf(Subregion.Micronesia, 'Mikronezja', 'Micronesia'),
        leaf(Subregion.Polynesia, 'Polinezja', 'Polynesia'),
      ],
    },
    leaf(Subregion.Antarctica, 'Antarktyda', 'Antarctica'),
  ],
}

/** Flat lookup of subregion names, derived from the tree. */
export const SUBREGION_NAMES: Record<string, LocalizedText> = (() => {
  const names: Record<string, LocalizedText> = {}

  const walk = (node: RegionNode) => {
    if (node.children && node.children.length > 0) {
      node.children.forEach(walk)

      return
    }

    names[node.id] = node.name
  }

  walk(REGION_TREE)

  return names
})()
