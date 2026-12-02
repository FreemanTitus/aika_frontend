// composables/useSeasonalLogo.ts (or inside your layout/component)
export function useSeasonalLogo(variant: 'dark' | 'light' = 'dark') {
  const isDecember = computed(() => new Date().getMonth() === 11) // Dec 1 - Dec 31

  const logoSrc = computed(() => {
    if (isDecember.value) {
      return variant === 'light'
        ? '/images/logo_white_christmas.png'
        : '/images/logo_christmas.png'
    }
    return variant === 'light' ? '/images/logo_white.png' : '/images/logo.png'
  })

  return { isDecember, logoSrc }
}