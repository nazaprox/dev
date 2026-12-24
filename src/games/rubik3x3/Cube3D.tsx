import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { DIRECTIONS, type Cubie } from './cubeState'

export default function Cube3D({ cube }: { cube: Cubie[] }) {
  return (
    <div className="aspect-square w-full max-w-md touch-none">
      <Canvas camera={{ position: [4.5, 4, 6], fov: 40 }} dpr={[1, 2]}>
        {cube.map((cubie) => (
          <mesh key={cubie.id} position={cubie.pos}>
            <boxGeometry args={[0.93, 0.93, 0.93]} />
            {DIRECTIONS.map((dir, i) => (
              <meshBasicMaterial
                key={i}
                attach={`material-${i}`}
                color={cubie.stickers.find((s) => s.dir.every((d, a) => d === dir[a]))?.color ?? '#0b1220'}
              />
            ))}
          </mesh>
        ))}
        <OrbitControls enablePan={false} enableZoom={false} />
      </Canvas>
    </div>
  )
}
