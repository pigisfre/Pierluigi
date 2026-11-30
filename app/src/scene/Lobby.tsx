import { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import type { Lang } from '../content/i18n';

const ROOM = { w: 14, d: 12, h: 5 };
const WALL = '#f1f0ea';
const INK = '#171717';

// Titolo a parete: stesso sistema tipografico del sito (Archivo largo per la parete,
// Newsreader corsivo solo per i titoli di opere, etichette maiuscole con tracking).
function useWallTitle(lang: Lang) {
  const [fontsReady, setFontsReady] = useState(false);
  useEffect(() => {
    Promise.all([
      document.fonts.load('expanded 800 100px Archivo'),
      document.fonts.load('400 40px Archivo'),
      document.fonts.load('500 40px Archivo'),
    ]).finally(() => setFontsReady(true));
  }, []);
  return useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 2048; c.height = 1024;
    const g = c.getContext('2d')! as CanvasRenderingContext2D & { letterSpacing?: string; fontStretch?: string };
    g.clearRect(0, 0, c.width, c.height);
    g.fillStyle = INK;
    const label = (text: string, y: number) => {
      g.fontStretch = 'normal';
      g.letterSpacing = '4px';
      g.font = '500 40px Archivo, Arial, sans-serif';
      g.fillText(text.toUpperCase(), 8, y);
      g.letterSpacing = '0px';
    };
    label(lang === 'it' ? 'Mostra permanente · 2026' : 'Permanent exhibition · 2026', 70);
    g.fontStretch = 'expanded';
    g.letterSpacing = '-5px';
    g.font = 'expanded 800 200px Archivo, Arial, sans-serif';
    g.fillText('Pierluigi', 0, 320);
    g.fillText('Sfregola', 0, 540);
    g.letterSpacing = '0px';
    g.fontStretch = 'normal';
    g.font = '400 56px Archivo, Arial, sans-serif';
    g.fillStyle = '#55534e';
    g.fillText('Full Stack Developer — Java, Spring Boot, React, Angular', 8, 700);
    g.fillStyle = INK;
    label(lang === 'it' ? 'Ingresso → Sala 01 · La persona' : 'Entrance → Room 01 · The person', 880);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
    // fontsReady forza il ridisegno quando i font sono caricati
  }, [lang, fontsReady]);
}

function Spot({ x, z, target }: { x: number; z: number; target: [number, number, number] }) {
  const light = useMemo(() => new THREE.SpotLight('#fff4e5', 60, 14, 0.42, 0.6, 1.4), []);
  const tgt = useMemo(() => new THREE.Object3D(), []);
  useEffect(() => {
    tgt.position.set(...target);
    light.target = tgt;
    light.castShadow = true;
    light.shadow.mapSize.set(1024, 1024);
    light.shadow.bias = -0.0004;
  }, [light, tgt, target]);
  return (
    <group>
      <primitive object={light} position={[x, ROOM.h - 0.1, z]} />
      <primitive object={tgt} />
      <mesh position={[x, ROOM.h - 0.22, z]}>
        <cylinderGeometry args={[0.07, 0.09, 0.24, 16]} />
        <meshStandardMaterial color="#1d1d1c" roughness={0.4} />
      </mesh>
    </group>
  );
}

export function Lobby({ lang }: { lang: Lang }) {
  const title = useWallTitle(lang);
  return (
    <group>
      <hemisphereLight args={['#ffffff', '#c9c7bf', 2.6]} />
      <ambientLight intensity={0.7} />

      {/* pavimento in cemento chiaro */}
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[ROOM.w, ROOM.d]} />
        <meshStandardMaterial color="#cfcec8" roughness={0.6} />
      </mesh>
      {/* pareti e soffitto */}
      <mesh position={[0, ROOM.h / 2, -ROOM.d / 2]} receiveShadow>
        <planeGeometry args={[ROOM.w, ROOM.h]} />
        <meshStandardMaterial color={WALL} roughness={0.95} />
      </mesh>
      <mesh position={[-ROOM.w / 2, ROOM.h / 2, 0]} rotation-y={Math.PI / 2} receiveShadow>
        <planeGeometry args={[ROOM.d, ROOM.h]} />
        <meshStandardMaterial color={WALL} roughness={0.95} />
      </mesh>
      <mesh position={[ROOM.w / 2, ROOM.h / 2, 0]} rotation-y={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[ROOM.d, ROOM.h]} />
        <meshStandardMaterial color={WALL} roughness={0.95} />
      </mesh>
      <mesh position={[0, ROOM.h, 0]} rotation-x={Math.PI / 2}>
        <planeGeometry args={[ROOM.w, ROOM.d]} />
        <meshStandardMaterial color="#f6f5f0" />
      </mesh>

      {/* titolo della mostra sulla parete di fondo */}
      <mesh position={[-1.2, 2.55, -ROOM.d / 2 + 0.01]}>
        <planeGeometry args={[5.6, 2.8]} />
        <meshStandardMaterial map={title} transparent roughness={1} />
      </mesh>

      {/* varco verso la Sala 1 */}
      <mesh position={[4.3, 1.5, -ROOM.d / 2 + 0.02]}>
        <planeGeometry args={[2, 3]} />
        <meshStandardMaterial color="#8f8e89" roughness={1} />
      </mesh>

      {/* piedistallo con il busto (segnaposto) */}
      <mesh position={[1.6, 0.55, -2.2]} castShadow receiveShadow>
        <boxGeometry args={[0.7, 1.1, 0.7]} />
        <meshStandardMaterial color="#f7f6f1" roughness={0.7} />
      </mesh>
      <mesh position={[1.6, 1.42, -2.2]} castShadow>
        <sphereGeometry args={[0.2, 32, 32]} />
        <meshStandardMaterial color="#f2f1ec" roughness={0.5} />
      </mesh>
      <mesh position={[1.6, 1.2, -2.2]} castShadow>
        <cylinderGeometry args={[0.14, 0.3, 0.32, 24]} />
        <meshStandardMaterial color="#f2f1ec" roughness={0.5} />
      </mesh>

      {/* binario e faretti */}
      <mesh position={[0, ROOM.h - 0.05, -2.6]}>
        <boxGeometry args={[11, 0.04, 0.06]} />
        <meshStandardMaterial color="#1d1d1c" />
      </mesh>
      <Spot x={-2.2} z={-2.6} target={[-1.2, 2.4, -ROOM.d / 2]} />
      <Spot x={1.6} z={-2.6} target={[1.6, 1, -2.2]} />
      <Spot x={4.2} z={-2.6} target={[4.3, 1.2, -ROOM.d / 2]} />

      {/* panca */}
      <mesh position={[-0.4, 0.46, 1.6]} castShadow receiveShadow>
        <boxGeometry args={[2.2, 0.08, 0.55]} />
        <meshStandardMaterial color="#1b1b1a" roughness={0.5} />
      </mesh>
    </group>
  );
}
