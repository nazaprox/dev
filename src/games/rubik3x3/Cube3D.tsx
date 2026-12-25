import { useCallback, useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { Group, Plane, Raycaster, Spherical, Vector2, Vector3 } from 'three'
import { DIRECTIONS, dragToMove, moveInfo, type Cubie, type Vec } from './cubeState'

export interface ViewApi {
  rotate: (dYaw: number, dPolar: number) => void
}

interface Props {
  cube: Cubie[]
  move: string | undefined
  duration: number
  busy: boolean
  onMoveEnd: () => void
  onMove: (move: string) => void
}

const MIN_PHI = 0.35
const MAX_PHI = 2.8

// Rotation de la couche animée. Le cube logique est mis à jour à la fin de l'animation.
function Cubies({ cube, move, duration, busy, onMoveEnd, onMove, onGrab }: Props & { onGrab: (on: boolean) => void }) {
  const groups = useRef<(Group | null)[]>([])
  const progress = useRef(0)
  const done = useRef(false)
  const drag = useRef<{ start: Vector3; normal: Vec; pos: Vec } | null>(null)
  const { gl, camera } = useThree()
  const raycaster = useMemo(() => new Raycaster(), [])

  useLayoutEffect(() => {
    progress.current = 0
    done.current = false
    groups.current.forEach((g) => g?.rotation.set(0, 0, 0))
  }, [cube, move])

  useFrame((_, delta) => {
    if (!move || done.current) return
    const { axis, layer, turns } = moveInfo(move)
    progress.current = Math.min(1, progress.current + Math.min(delta, 0.05) / duration)
    const angle = (turns === 3 ? -1 : turns) * (Math.PI / 2) * progress.current
    const name = (['x', 'y', 'z'] as const)[axis]
    cube.forEach((cubie) => {
      const group = groups.current[cubie.id]
      if (group && cubie.pos[axis] === layer) group.rotation[name] = angle
    })
    if (progress.current === 1) {
      done.current = true
      onMoveEnd()
    }
  })

  // Fin du glissement : on projette le doigt sur le plan de la face pour mesurer le déplacement.
  useEffect(() => {
    const up = (e: PointerEvent) => {
      const d = drag.current
      if (!d) return
      drag.current = null
      onGrab(false)
      const rect = gl.domElement.getBoundingClientRect()
      const ndc = new Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1,
      )
      raycaster.setFromCamera(ndc, camera)
      const plane = new Plane().setFromNormalAndCoplanarPoint(new Vector3(...d.normal), d.start)
      const end = new Vector3()
      if (!raycaster.ray.intersectPlane(plane, end)) return
      const delta = end.sub(d.start)
      const result = dragToMove(d.pos, d.normal, [delta.x, delta.y, delta.z])
      if (result) onMove(result)
    }
    window.addEventListener('pointerup', up)
    return () => window.removeEventListener('pointerup', up)
  }, [gl, camera, raycaster, onMove, onGrab])

  const grab = useCallback(
    (e: ThreeEvent<PointerEvent>, cubie: Cubie) => {
      if (busy || !e.face) return
      e.stopPropagation()
      const n = e.face.normal
      drag.current = {
        start: e.point.clone(),
        normal: [Math.round(n.x), Math.round(n.y), Math.round(n.z)],
        pos: cubie.pos,
      }
      onGrab(true)
    },
    [busy, onGrab],
  )

  return cube.map((cubie) => (
    <group key={cubie.id} ref={(g) => { groups.current[cubie.id] = g }}>
      <mesh position={cubie.pos} onPointerDown={(e) => grab(e, cubie)}>
        <boxGeometry args={[0.93, 0.93, 0.93]} />
        {DIRECTIONS.map((dir, i) => (
          <meshBasicMaterial
            key={i}
            attach={`material-${i}`}
            color={cubie.stickers.find((s) => s.dir.every((d, a) => d === dir[a]))?.color ?? '#0b1220'}
          />
        ))}
      </mesh>
    </group>
  ))
}

// Fait tourner la caméra autour du cube, avec une transition douce.
function ViewRig({ api }: { api: { current: ViewApi | null } }) {
  const { camera } = useThree()
  const target = useRef<{ theta: number; phi: number } | null>(null)

  useEffect(() => {
    api.current = {
      rotate(dYaw, dPolar) {
        const s = new Spherical().setFromVector3(camera.position)
        const base = target.current ?? { theta: s.theta, phi: s.phi }
        target.current = {
          theta: base.theta + dYaw,
          phi: Math.min(MAX_PHI, Math.max(MIN_PHI, base.phi + dPolar)),
        }
      },
    }
    return () => {
      api.current = null
    }
  }, [api, camera])

  useFrame(() => {
    const t = target.current
    if (!t) return
    const s = new Spherical().setFromVector3(camera.position)
    s.theta += (t.theta - s.theta) * 0.18
    s.phi += (t.phi - s.phi) * 0.18
    camera.position.setFromSpherical(s)
    camera.lookAt(0, 0, 0)
    if (Math.abs(t.theta - s.theta) < 0.002 && Math.abs(t.phi - s.phi) < 0.002) target.current = null
  })

  return null
}

const ARROW =
  'pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full bg-slate-800/90 text-lg font-semibold text-white shadow-lg ring-1 ring-white/10 transition active:scale-90'

function ViewArrows({ onRotate }: { onRotate: (dYaw: number, dPolar: number) => void }) {
  return (
    <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3 p-2">
      <div />
      <div className="flex items-start justify-center">
        <button type="button" aria-label="Voir la face du dessus" className={ARROW} onClick={() => onRotate(0, -0.7)}>↑</button>
      </div>
      <div />
      <div className="flex items-center justify-start">
        <button type="button" aria-label="Tourner la vue vers la gauche" className={ARROW} onClick={() => onRotate(-Math.PI / 2, 0)}>←</button>
      </div>
      <div />
      <div className="flex items-center justify-end">
        <button type="button" aria-label="Tourner la vue vers la droite" className={ARROW} onClick={() => onRotate(Math.PI / 2, 0)}>→</button>
      </div>
      <div />
      <div className="flex items-end justify-center">
        <button type="button" aria-label="Voir la face du dessous" className={ARROW} onClick={() => onRotate(0, 0.7)}>↓</button>
      </div>
      <div />
    </div>
  )
}

export default function Cube3D(props: Props) {
  const api = useRef<ViewApi | null>(null)
  const controls = useRef<any>(null)
  const onGrab = useCallback((on: boolean) => {
    if (controls.current) controls.current.enabled = !on
  }, [])
  const rotate = useCallback((dYaw: number, dPolar: number) => api.current?.rotate(dYaw, dPolar), [])

  return (
    <div className="relative w-full max-w-md">
      <div className="aspect-square w-full touch-none">
        <Canvas camera={{ position: [4.5, 4, 6], fov: 40 }} dpr={[1, 2]}>
          <ViewRig api={api} />
          <Cubies {...props} onGrab={onGrab} />
          <OrbitControls ref={controls} enablePan={false} enableZoom={false} />
        </Canvas>
      </div>
      <ViewArrows onRotate={rotate} />
    </div>
  )
}
