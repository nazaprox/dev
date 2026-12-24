import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'

const CUBIES = Array.from({ length: 27 }, (_, i) => ({
  key: i,
  position: [(i % 3) - 1, (Math.floor(i / 3) % 3) - 1, Math.floor(i / 9) - 1] as [number, number, number],
}))

export default function Cube3D() {
  return (
    <div className="aspect-square w-full touch-none">
      <Canvas camera={{ position: [4, 4, 6], fov: 40 }} dpr={[1, 2]}>
        <ambientLight intensity={0.8} />
        <directionalLight position={[5, 5, 5]} intensity={1.2} />
        {CUBIES.map((cubie) => (
          <mesh key={cubie.key} position={cubie.position}>
            <boxGeometry args={[0.94, 0.94, 0.94]} />
            <meshStandardMaterial color="#1e293b" />
          </mesh>
        ))}
        <OrbitControls enablePan={false} />
      </Canvas>
    </div>
  )
}
