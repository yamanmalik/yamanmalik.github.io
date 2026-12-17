// Countries visited. `id` is the ISO 3166-1 numeric code used by the globe's map data.
// Photos are placeholders (public domain / CC0, no credit needed). Replace with trip photos
// by dropping files in public/travel/ and listing them here.
export const PLACES = [
  { id: '124', name: 'Canada', flag: '🇨🇦', continent: 'North America', photos: ['canada-1'] },
  { id: '840', name: 'United States', flag: '🇺🇸', continent: 'North America', photos: ['usa-1', 'usa-2'] },
  { id: '620', name: 'Portugal', flag: '🇵🇹', continent: 'Europe', photos: ['portugal-1', 'portugal-2'] },
  { id: 'madeira', name: 'Madeira', flag: '🇵🇹', continent: 'Europe', partOf: 'Portugal', lat: 32.75, lng: -16.95, photos: ['portugal-1'] },
  { id: '336', name: 'Vatican City', flag: '🇻🇦', continent: 'Europe', lat: 41.903, lng: 12.453, photos: ['vatican-1', 'vatican-2'] },
  { id: '380', name: 'Italy', flag: '🇮🇹', continent: 'Europe', photos: ['italy-1', 'italy-2'] },
  { id: '250', name: 'France', flag: '🇫🇷', continent: 'Europe', photos: ['france-1', 'france-2'] },
  { id: '756', name: 'Switzerland', flag: '🇨🇭', continent: 'Europe', photos: ['switzerland-1', 'switzerland-2'] },
  { id: '826', name: 'United Kingdom', flag: '🇬🇧', continent: 'Europe', photos: ['uk-1', 'uk-2'] },
  { id: '352', name: 'Iceland', flag: '🇮🇸', continent: 'Europe', photos: ['iceland-1', 'iceland-2'] },
  { id: '682', name: 'Saudi Arabia', flag: '🇸🇦', continent: 'Asia', photos: ['saudi-1', 'saudi-2'] },
  { id: '586', name: 'Pakistan', flag: '🇵🇰', continent: 'Asia', photos: ['pakistan-1', 'pakistan-2'] },
  { id: '792', name: 'Türkiye', flag: '🇹🇷', continent: 'Asia', photos: ['turkiye-1', 'turkiye-2'] },
]

// Number of sovereign countries per continent (UN members + observers).
export const CONTINENT_TOTALS = {
  Europe: 44,
  Asia: 48,
  'North America': 23,
  'South America': 12,
  Africa: 54,
  Oceania: 14,
}

export const WORLD_TOTAL = 195

export const photoUrl = (key) => `/travel/${key}.jpg`
