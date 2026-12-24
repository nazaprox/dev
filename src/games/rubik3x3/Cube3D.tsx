import { useLayoutEffect, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import type { Group } from 'three'
import { DIRECTIONS, moveInfo, type Cubie } from './cubeState'

interface Props {
  cube: Cubie[]
  move: string | undefined
  duration: number
  onMoveEnd: () => void
}

function Cubies({ cube, move, duration, onMoveEnd }: Props) {
  const groups = useRef<(Group | null)[]>([])
  const progress = useRef(0)
  const done = useRef(false)

  // Remise à zéro dans le même rendu que le nouvel état, pour éviter un clignotement.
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
    cube.forEach((cubie) => {
      const group = groups.current[cubie.id]
      if (group && cubie.pos[axis] === layer) group.rotation[(['x', 'y', 'z'] as const)[axis]] = angle
    })
    if (progress.current === 1) {
      done.current = true
      onMoveEnd()
    }
  })

  return cube.map((cubie) => (
    <group key={cubie.id} ref={(g) => { groups.current[cubie.id] = g }}>
      <mesh position={cubie.pos}>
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

export default function Cube3D(props: Props) {
  return (
    <div className="aspect-square w-full max-w-md touch-none">
      <Canvas camera={{ position: [4.5, 4, 6], fov: 40 }} dpr={[1, 2]}>
        <Cubies {...props} />
        <OrbitControls enablePan={false} enableZoom={false} />
      </Canvas>
    </div>
  )
}
