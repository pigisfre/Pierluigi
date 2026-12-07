import { useMemo, useRef } from 'react';
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import * as THREE from 'three';
import { chapter, goTo, introOut } from '../scroll';
import { heroPos, isMobile, keyAt, lerp, lineupSlot, reducedMotion, smooth } from './poses';

// Avatar de "La persona": immagine stile videogioco già scontornata (tools/cutout.py).
// È una sagoma 2D: niente giri completi, solo leggere inclinazioni, fluttuazione
// e parallasse con il mouse, così resta credibile.

const SRC = `${import.meta.env.BASE_URL}img/avatar.webp`;
const ASPECT = 480 / 1400;
const SLOT = 0;
const YAW = [0.2, -0.16, 0.12];

export function Avatar() {
  const group = useRef<THREE.Group>(null!);
  const tex = useTexture(SRC);
  const size = useThree((s) => s.size);
  const st = useRef({ hover: false });
  const v = useMemo(() => ({ pos: new THREE.Vector3(), hero: new THREE.Vector3() }), []);

  useMemo(() => {
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
  }, [tex]);

  useFrame((state, dt) => {
    const g = group.current;
    const mobile = isMobile(size.width, size.height);
    const t = state.clock.elapsedTime;
    const c = chapter('persona');
    const io = introOut();
    let h: number;
    let yaw: number;
    let visible: boolean;
    if (c.enter > 0) {
      const e = smooth(c.enter);
      heroPos(mobile, v.hero);
      if (mobile) v.hero.set(0, 2.05, 0);
      else v.hero.set(v.hero.x + 0.2, v.hero.y + 0.12, 0);
      v.pos.copy(v.hero);
      v.pos.y -= (1 - e) * 4.5;
      const l = smooth(c.leave);
      v.pos.y += l * 5;
      h = (mobile ? 2.9 : 4.1) * (0.85 + 0.15 * e);
      yaw = keyAt(c.p, c.n, YAW) + state.pointer.x * 0.12;
      visible = c.leave < 1;
    } else {
      lineupSlot(SLOT, mobile, v.pos);
      v.pos.y -= smooth(io) * 3.6;
      h = 1.35 * (st.current.hover ? 1.08 : 1);
      yaw = Math.sin(t * 0.6) * 0.25;
      visible = io < 1;
    }
    v.pos.y += Math.sin(t * 1.3) * 0.04;
    const k = reducedMotion() ? 1 : 1 - Math.exp(-dt * 7);
    g.visible = visible;
    g.position.lerp(v.pos, k);
    g.rotation.y = lerp(g.rotation.y, yaw, k);
    g.rotation.x = lerp(g.rotation.x, c.enter > 0 ? -state.pointer.y * 0.05 : 0, k);
    g.scale.setScalar(lerp(g.scale.x, h, k));
  });

  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (group.current.visible && chapter('persona').enter === 0) goTo('persona');
  };

  return (
    <group
      ref={group}
      onClick={onClick}
      onPointerOver={(e) => {
        e.stopPropagation();
        st.current.hover = true;
        if (chapter('persona').enter === 0) document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        st.current.hover = false;
        document.body.style.cursor = '';
      }}
    >
      <mesh>
        <planeGeometry args={[ASPECT, 1]} />
        <meshBasicMaterial map={tex} transparent alphaTest={0.02} toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}
