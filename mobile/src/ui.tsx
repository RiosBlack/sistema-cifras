import { useRef, useState, type ReactNode } from 'react'
import { ActivityIndicator, Alert, Keyboard, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native'
import { Ionicons } from '@expo/vector-icons'

import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useAppearance } from './appearance'
import { palettes, type Palette } from './palette'

export function useUI() {
  const { mode } = useAppearance()
  return { mode, color: palettes[mode], styles: themedStyles[mode] }
}

export type IconName = React.ComponentProps<typeof Ionicons>['name']

interface ButtonProps {
  label: string
  accessibilityLabel?: string
  onPress: () => void
  icon?: IconName
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'dark'
  disabled?: boolean
  selected?: boolean
  compact?: boolean
  size?: 'regular' | 'small'
}

export function Button({ label, accessibilityLabel = label, onPress, icon, variant = 'secondary', disabled, selected, compact, size = 'regular' }: ButtonProps) {
  const { color, styles } = useUI()
  const foreground = variant === 'primary' ? color.onPrimary
    : variant === 'dark' ? '#FFF4DE'
    : variant === 'danger' ? color.error
    : variant === 'ghost' ? color.muted : color.ink
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled, selected }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        variant === 'primary' && styles.primaryButton,
        variant === 'ghost' && styles.ghostButton,
        variant === 'danger' && styles.dangerButton,
        variant === 'dark' && styles.darkButton,
        size === 'small' && styles.smallButton,
        compact && styles.iconButton,
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}
    >
      {icon && <Ionicons name={icon} size={compact ? 20 : 17} color={foreground} />}
      {!compact && <Text style={[styles.buttonText, { color: foreground }]}>{label}</Text>}
    </Pressable>
  )
}

export function Field({ label, icon, style, onFocus, onBlur, ...props }: TextInputProps & { label?: string; icon?: IconName }) {
  const { mode, color, styles } = useUI()
  const [focused, setFocused] = useState(false)
  return (
    <View style={styles.field}>
      {!!label && <Text style={styles.label}>{label}</Text>}
      <View style={[styles.inputFrame, focused && styles.inputFocused]}>
        {icon && <Ionicons name={icon} size={20} color={focused ? color.accent : color.muted} />}
        <TextInput
          accessibilityLabel={label ?? props.accessibilityLabel ?? props.placeholder}
          placeholderTextColor={color.muted}
          cursorColor={color.accent}
          selectionColor={color.primary}
          keyboardAppearance={mode}
          {...props}
          onFocus={(event) => { setFocused(true); onFocus?.(event) }}
          onBlur={(event) => { setFocused(false); onBlur?.(event) }}
          style={[styles.input, props.multiline && styles.multiline, style]}
        />
      </View>
    </View>
  )
}

export function Heading({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  const { styles } = useUI()
  return (
    <View style={styles.heading}>
      <View style={styles.flex}>
        <Text accessibilityRole="header" style={styles.title}>{title}</Text>
        {!!subtitle && <Text style={styles.muted}>{subtitle}</Text>}
      </View>
      {actions}
    </View>
  )
}

export function Page({ children, narrow = false }: { children: ReactNode; narrow?: boolean }) {
  const { mode, styles } = useUI()
  return (
    <ScrollView
      indicatorStyle={mode === 'dark' ? 'white' : 'black'}
      contentContainerStyle={[styles.page, narrow && styles.narrowPage]}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
    >
      {children}
    </ScrollView>
  )
}

export function Notice({ text, error = false }: { text: string; error?: boolean }) {
  const { color, styles } = useUI()
  return (
    <View style={[styles.notice, error && styles.errorNotice]}>
      <Ionicons name={error ? 'alert-circle-outline' : 'information-circle-outline'} size={18} color={error ? color.error : color.accent} />
      <Text accessibilityLiveRegion="polite" style={[styles.flex, styles.muted, error && { color: color.error }]}>{text}</Text>
    </View>
  )
}

export function Loading() {
  const { color } = useUI()
  return <ActivityIndicator accessibilityLabel="Carregando" style={{ padding: 16 }} color={color.accent} />
}

export function Empty({ title, hint, icon }: { title: string; hint?: string; icon: IconName }) {
  const { color, styles } = useUI()
  return (
    <View style={styles.empty}>
      <View style={styles.symbol}><Ionicons name={icon} size={24} color={color.accent} /></View>
      <Text style={styles.cardTitle}>{title}</Text>
      {!!hint && <Text style={[styles.muted, { textAlign: 'center' }]}>{hint}</Text>}
    </View>
  )
}

export function Chip({ label, icon, accent = false }: { label: string; icon?: IconName; accent?: boolean }) {
  const { color, styles } = useUI()
  return (
    <View style={[styles.chip, accent && styles.accentChip]}>
      {icon && <Ionicons name={icon} size={13} color={accent ? color.accent : color.muted} />}
      <Text style={[styles.chipText, accent && { color: color.accent }]}>{label}</Text>
    </View>
  )
}

export function CardRow({ title, subtitle, icon, onPress, children, action }: {
  title: string
  subtitle?: string
  icon: IconName
  onPress: () => void
  children?: ReactNode
  action?: ReactNode
}) {
  const { color, styles } = useUI()
  return (
    <View style={styles.card}>
      <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.cardMain, pressed && styles.pressed]}>
        <View style={styles.symbol}><Ionicons name={icon} size={20} color={color.accent} /></View>
        <View style={styles.flex}>
          <Text style={styles.cardTitle}>{title}</Text>
          {!!subtitle && <Text style={styles.muted}>{subtitle}</Text>}
          {children && <View style={[styles.flow, { marginTop: 8 }]}>{children}</View>}
        </View>
        <Ionicons name="chevron-forward" size={15} color={color.muted} />
      </Pressable>
      {!!action && <View style={styles.cardActions}>{action}</View>}
    </View>
  )
}

export function Choice<T extends string>({ label, value, choices, onChange }: {
  label: string
  value: T
  choices: readonly T[]
  onChange: (value: T) => void
}) {
  const [open, setOpen] = useState(false)
  const { color, styles } = useUI()
  const insets = useSafeAreaInsets()
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel={label + ', ' + (value || 'Selecionar')}
        accessibilityState={{ expanded: open }} onPress={() => { Keyboard.dismiss(); setOpen(true) }}
        style={({ pressed }) => [styles.choice, pressed && styles.pressed]}>
        <Text style={styles.label}>{value || 'Selecionar'}</Text>
        <Ionicons name="chevron-down" size={17} color={color.accent} />
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <View style={styles.overlay}>
          <Pressable style={StyleSheet.absoluteFill} importantForAccessibility="no" onPress={() => setOpen(false)} />
          <View accessibilityViewIsModal style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 18) }]}>
            <View style={styles.heading}>
              <Text accessibilityRole="header" style={styles.subtitle}>{label}</Text>
              <Button label="Fechar seleção" icon="close" compact variant="ghost" onPress={() => setOpen(false)} />
            </View>
            <ScrollView>
              <View style={styles.flow}>
                {choices.map((choice) => (
                  <Button key={choice} label={choice} variant={choice === value ? 'primary' : 'secondary'} selected={choice === value}
                    onPress={() => { onChange(choice); setOpen(false) }} />
                ))}
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  )
}

export function confirm(title: string, message: string, onConfirm: () => void, label = 'Excluir') {
  Alert.alert(title, message, [
    { text: 'Cancelar', style: 'cancel' },
    { text: label, style: 'destructive', onPress: onConfirm },
  ])
}

export function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Ocorreu um erro. Tente novamente.'
}

export function useAction() {
  const running = useRef(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  async function run(action: () => Promise<void>, success = '') {
    if (running.current) return
    running.current = true
    setBusy(true)
    setError('')
    setMessage('')
    try {
      await action()
      setMessage(success)
    } catch (cause) {
      setError(errorMessage(cause))
    } finally {
      running.current = false
      setBusy(false)
    }
  }

  return { busy, error, message, run }
}

export function ActionStatus({ action }: { action: ReturnType<typeof useAction> }) {
  if (action.busy) return <Loading />
  if (action.error) return <Notice text={action.error} error />
  return action.message ? <Notice text={action.message} /> : null
}

function makeStyles(color: Palette) {
  return StyleSheet.create({
    flex: { flex: 1, minWidth: 0 },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    page: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 26, gap: 14, width: '100%', maxWidth: 720, alignSelf: 'center' },
    narrowPage: { maxWidth: 464, paddingTop: 26 },
    heading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
    title: { fontSize: 34, lineHeight: 38, fontWeight: '800', letterSpacing: -1.4, color: color.ink },
    subtitle: { fontSize: 19, lineHeight: 25, fontWeight: '700', letterSpacing: -0.4, color: color.ink },
    cardTitle: { fontSize: 17, lineHeight: 22, fontWeight: '700', letterSpacing: -0.32, color: color.ink },
    muted: { fontSize: 14, lineHeight: 20, color: color.muted },
    label: { fontSize: 14, fontWeight: '700', color: color.ink },
    flow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
    field: { gap: 7 },
    inputFrame: {
      flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 14,
      borderWidth: 1, borderColor: color.border, borderRadius: 16, backgroundColor: color.surface,
    },
    inputFocused: { borderColor: color.accent },
    input: { flex: 1, minWidth: 0, color: color.ink, fontSize: 16, paddingVertical: 12, minHeight: 47 },
    multiline: { minHeight: 98, textAlignVertical: 'top' },
    button: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, minHeight: 44,
      paddingHorizontal: 14, paddingVertical: 8, backgroundColor: color.raised, borderRadius: 30,
    },
    buttonText: { fontSize: 14, fontWeight: '700', flexShrink: 1, textAlign: 'center' },
    primaryButton: { backgroundColor: color.primary },
    darkButton: { backgroundColor: '#242018' },
    ghostButton: { backgroundColor: 'transparent' },
    dangerButton: { backgroundColor: color.errorTint },
    smallButton: { paddingHorizontal: 11, paddingVertical: 6, minWidth: 44 },
    iconButton: { minWidth: 44, paddingHorizontal: 8 },
    pressed: { opacity: 0.65 },
    disabled: { opacity: 0.42 },
    card: { backgroundColor: color.surface, borderWidth: 1, borderColor: color.border, borderRadius: 24 },
    cardMain: { flexDirection: 'row', alignItems: 'center', gap: 13, padding: 14, borderRadius: 24 },
    cardActions: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: color.border, paddingHorizontal: 12, paddingVertical: 5 },
    panel: { backgroundColor: color.surface, borderWidth: 1, borderColor: color.border, borderRadius: 24, padding: 16, gap: 12 },
    section: { gap: 8, marginTop: 4 },
    symbol: { width: 46, height: 46, borderRadius: 16, backgroundColor: color.tint, alignItems: 'center', justifyContent: 'center' },
    chip: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: color.raised, borderRadius: 20, paddingHorizontal: 9, paddingVertical: 4 },
    accentChip: { backgroundColor: color.tint },
    chipText: { color: color.muted, fontWeight: '700', fontSize: 12 },
    empty: { alignItems: 'center', gap: 9, padding: 24, backgroundColor: color.surface, borderRadius: 24, borderWidth: 1, borderColor: color.border },
    notice: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, borderRadius: 16, backgroundColor: color.tint },
    errorNotice: { backgroundColor: color.errorTint },
    choice: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, minHeight: 46,
      paddingHorizontal: 14, paddingVertical: 8, backgroundColor: color.raised, borderRadius: 14,
    },
    overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(8,9,14,0.66)' },
    sheet: {
      width: '100%', maxWidth: 640, maxHeight: '75%', alignSelf: 'center', padding: 19, gap: 8,
      backgroundColor: color.surface, borderTopLeftRadius: 28, borderTopRightRadius: 28,
      borderColor: color.border, borderWidth: 1,
    },
  })
}

const themedStyles = { light: makeStyles(palettes.light), dark: makeStyles(palettes.dark) }
