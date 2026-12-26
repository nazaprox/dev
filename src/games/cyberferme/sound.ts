let ctx: AudioContext | null = null

// Petit « tic » mécanique à chaque clic. Silencieux si le navigateur bloque l'audio.
export function playTick(): void {
  try {
    if (!ctx) ctx = new AudioContext()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'square'
    osc.frequency.value = 900
    gain.gain.value = 0.03
    osc.connect(gain).connect(ctx.destination)
    osc.start()
    osc.stop(ctx.currentTime + 0.03)
  } catch {
    // Audio indisponible : on ignore.
  }
}
