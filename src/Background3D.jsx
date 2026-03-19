import { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, Stars, MeshDistortMaterial } from '@react-three/drei';
import * as THREE from 'three';

function Scene() {
  const groupRef = useRef();
  const scrollRef = useRef(0);
  
  useFrame(() => {
    // Lerp the scroll position for buttery smooth feel
    const currentScroll = window.scrollY || document.documentElement.scrollTop;
    const maxScroll = document.body.scrollHeight - window.innerHeight;
    const scrollProgress = maxScroll > 0 ? currentScroll / maxScroll : 0;
    
    // Smooth scroll interpolation
    scrollRef.current = THREE.MathUtils.lerp(scrollRef.current, scrollProgress, 0.07);

    if (groupRef.current) {
       // Rotate and move the main group based on scroll
       groupRef.current.rotation.y = scrollRef.current * Math.PI * 4;
       groupRef.current.position.y = Math.sin(scrollRef.current * Math.PI) * 5; // Arch movement
       groupRef.current.rotation.z = scrollRef.current * Math.PI * 0.5;
    }
  });

  return (
    <>
      <ambientLight intensity={0.2} />
      <directionalLight position={[5, 10, 5]} intensity={1.5} color="#FF6B35" />
      <directionalLight position={[-5, -10, -5]} intensity={1} color="#845EF7" />
      <spotLight position={[0, 10, 0]} intensity={3} color="#00C9A7" penumbra={1} distance={20} />
      
      {/* Deep space background */}
      <Stars radius={100} depth={50} count={3000} factor={4} saturation={1} fade speed={1} />
      
      <group ref={groupRef}>
        {/* Floating geometric core */}
        <Float speed={2} rotationIntensity={1.5} floatIntensity={2}>
          <mesh position={[0, 0, -2]}>
            <octahedronGeometry args={[3.5, 0]} />
            <MeshDistortMaterial color="#0b0b14" emissive="#FF6B35" emissiveIntensity={0.2} wireframe distort={0.3} speed={2} />
          </mesh>
        </Float>

        <Float speed={1.5} rotationIntensity={2} floatIntensity={3}>
          <mesh position={[0, 0, -2]} scale={1.1}>
            <octahedronGeometry args={[3.5, 0]} />
            <MeshDistortMaterial color="#00C9A7" transparent opacity={0.1} distort={0.5} speed={3} />
          </mesh>
        </Float>

        {/* Orbiting elements */}
        {Array.from({ length: 20 }).map((_, i) => (
          <OrbitingRing key={i} index={i} />
        ))}
      </group>
    </>
  );
}

function OrbitingRing({ index }) {
  const ref = useRef();
  const radius = 6 + Math.random() * 8;
  const speed = (0.2 + Math.random() * 0.4) * (Math.random() > 0.5 ? 1 : -1);
  const angle = (index / 20) * Math.PI * 2;
  const yOffset = (Math.random() - 0.5) * 15;
  const colors = ["#FF6B35", "#00C9A7", "#845EF7", "#FF4D6D"];
  const color = colors[Math.floor(Math.random() * colors.length)];

  useFrame((state) => {
    const t = state.clock.getElapsedTime() * speed;
    ref.current.position.x = Math.cos(angle + t) * radius;
    ref.current.position.z = Math.sin(angle + t) * radius;
    ref.current.position.y = yOffset + Math.sin(t * 2) * 2;
    ref.current.rotation.x += 0.01;
    ref.current.rotation.y += 0.01;
  });

  return (
    <mesh ref={ref}>
      <torusGeometry args={[0.2 + Math.random() * 0.3, 0.02, 16, 32]} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.5} toneMapped={false} />
    </mesh>
  );
}

export default function Background3D() {
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: -1, pointerEvents: 'none', background: '#05050A' }}>
      <Canvas camera={{ position: [0, 0, 12], fov: 45 }}>
        {/* Adds bloom/glow if we want later, but emissive looks good in standard ACES too */}
        <Scene />
      </Canvas>
    </div>
  );
}
