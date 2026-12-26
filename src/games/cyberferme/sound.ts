let ctx: AudioContext | null = null

// Clic mécanique généré à la volée : la hauteur monte avec la température.
export function playTick(heat: number): void {
  try {
    if (!ctx) ctx = new AudioContext()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'square'
    osc.frequency.value = 400 + (heat - 20) * 9
    gain.gain.setValueAtTime(0.03, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.05)
    osc.connect(gain).connect(ctx.destination)
    osc.start()
    osc.stop(ctx.currentTime + 0.05)
  } catch {
    // Audio indisponible : on ignore.
  }
}
