const light = {
  background: '#F7F4EE',
  surface: '#FFFDFA',
  raised: '#F3EFE7',
  border: '#E4DCD0',
  ink: '#1C1E24',
  muted: '#655E56',
  primary: '#FFB633',
  onPrimary: '#231707',
  accent: '#795019',
  tint: '#F8EBCF',
  orange: '#9D400D',
  orangeTint: '#FAE8D5',
  blue: '#205AB9',
  error: '#A4293B',
  errorTint: '#F9E8E9',
  shadow: '#3C2C11',
}

export type Palette = typeof light

const dark: Palette = {
  background: '#111218',
  surface: '#1B1D26',
  raised: '#262935',
  border: '#323440',
  ink: '#F8F3EA',
  muted: '#B9B7C1',
  primary: '#FFB633',
  onPrimary: '#231707',
  accent: '#FFD075',
  tint: '#3A2E1D',
  orange: '#FFAE72',
  orangeTint: '#392720',
  blue: '#8BB6FF',
  error: '#FF9EA7',
  errorTint: '#39262D',
  shadow: '#000000',
}

export const palettes = { light, dark }
