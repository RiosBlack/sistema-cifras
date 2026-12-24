import type { ReactNode } from 'react'
import { Image, StyleSheet, Text, View, type ImageSourcePropType } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { type IconName, useUI } from './ui'

export function CollectionBanner({ title, subtitle, icon, image, amber = false, children }: {
  title: string
  subtitle?: string
  icon: IconName
  image?: ImageSourcePropType
  amber?: boolean
  children?: ReactNode
}) {
  const { color } = useUI()
  const ink = image ? '#FFF5E6' : amber ? '#231707' : color.ink
  const muted = image ? '#E6D5BE' : amber ? '#654310' : color.muted
  const accent = image ? '#FFD075' : amber ? '#503007' : color.accent

  return (
    <View style={[
      banner.frame,
      { backgroundColor: image ? '#211B18' : amber ? '#FFBC42' : color.tint },
      !image && !amber && { borderWidth: 1, borderColor: color.border },
      !!image && banner.photoFrame,
    ]}>
      {image ? (
        <>
          <View pointerEvents="none" style={StyleSheet.absoluteFill}>
            <Image source={image} accessible={false} resizeMode="cover" style={banner.photo} />
            <View style={[StyleSheet.absoluteFill, banner.scrim]} />
          </View>
        </>
      ) : (
        <View pointerEvents="none" style={[banner.ring, { borderColor: accent }]}>
          <View style={[banner.innerRing, { borderColor: accent }]} />
        </View>
      )}
      <View style={[
        banner.symbol,
        { backgroundColor: image ? 'rgba(255,208,117,0.14)' : amber ? 'rgba(85,50,0,0.11)' : color.surface },
      ]}>
        <Ionicons name={icon} size={20} color={accent} />
      </View>
      <View style={image ? banner.photoCopy : undefined}>
        <Text accessibilityRole="header" style={[banner.title, { color: ink }]}>{title}</Text>
        {!!subtitle && <Text style={[banner.subtitle, { color: muted }]}>{subtitle}</Text>}
      </View>
      {children && <View style={banner.actions}>{children}</View>}
    </View>
  )
}

const banner = StyleSheet.create({
  frame: { borderRadius: 29, padding: 20, gap: 10, justifyContent: 'center', overflow: 'hidden', minHeight: 150 },
  photoFrame: { minHeight: 175 },
  photo: { width: '100%', height: '100%' },
  scrim: { backgroundColor: 'rgba(15,10,9,0.21)' },
  photoCopy: { maxWidth: '76%', alignSelf: 'flex-start' },
  ring: {
    position: 'absolute', width: 241, height: 241, right: -74, top: -66, borderRadius: 130,
    borderWidth: 1, opacity: 0.21, justifyContent: 'center', alignItems: 'center',
  },
  innerRing: { width: 169, height: 169, borderRadius: 90, borderWidth: 1 },
  symbol: { width: 39, height: 39, borderRadius: 14, justifyContent: 'center', alignItems: 'center' },
  title: { fontSize: 38, lineHeight: 41, fontWeight: '800', letterSpacing: -1.9 },
  subtitle: { fontSize: 14, fontWeight: '600', lineHeight: 20, marginTop: 4 },
  actions: { flexDirection: 'row', marginTop: 2, alignSelf: 'flex-start' },
})
