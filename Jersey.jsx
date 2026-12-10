import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { makeTexture } from "./textures";


/* ---------- Geometri jersey ---------- */
function panelGeometry(neckDepth) {
  const geo = new THREE.PlaneGeometry(1, 1, 64, 80);
  const pos = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const u = uv.getX(i), v = uv.getY(i), s = u * 2 - 1;
    const half = 0.96 - 0.09 * Math.sin(Math.PI * Math.min(1, v * 1.4));
    const x = s * half, ax = Math.abs(x);
    const top = ax < 0.38 ? 1.5 - neckDepth * (1 - (ax / 0.38) ** 2) : 1.5 - 0.37 * (ax - 0.38);
    const z = 0.34 * Math.pow(Math.max(0, 1 - s * s), 0.4) * (1 - v ** 6);
    pos.setXYZ(i, x, -1.5 + v * (top + 1.5), z);
  }
  geo.computeVertexNormals();
  return geo;
}

export function Jersey({ series, fontsReady }) {
  const group = useRef();
  const spin = useRef(0);
  const geo = useMemo(() => {
    const collar = new THREE.CatmullRomCurve3(
      [[-0.38, 1.5, 0], [0, 1.22, 0.03], [0.38, 1.5, 0], [0, 1.4, -0.03]].map((p) => new THREE.Vector3(...p)), true);
    return {
      front: panelGeometry(0.28),
      back: panelGeometry(0.1).rotateY(Math.PI),
      collar: new THREE.TubeGeometry(collar, 80, 0.045, 12, true),
    };
  }, []);
  const tex = useMemo(() => ({
    front: makeTexture(series, "front"),
    back: makeTexture(series, "back"),
    sleeve: makeTexture(series, "sleeve"),
  }), [series, fontsReady]);
  useEffect(() => () => Object.values(tex).forEach((t) => t.dispose()), [tex]);
  useEffect(() => { spin.current = -Math.PI * 2; }, [series]);
  useFrame((_, dt) => {
    spin.current = THREE.MathUtils.damp(spin.current, 0, 6, dt);
    group.current.rotation.y = spin.current;
  });
  const fabric = (map) => <meshStandardMaterial map={map} roughness={0.72} side={THREE.DoubleSide} />;

  /* GANTI DENGAN MODEL ASLI:
     const { nodes } = useGLTF('/models/jersey.glb')   // import { useGLTF } dari drei
     lalu render nodes.Front / nodes.Back / nodes.Sleeves (sesuaikan nama mesh)
     dan pasang tex.front / tex.back / tex.sleeve (set texture.flipY = false untuk GLB).
     Bungkus <Jersey /> dengan <Suspense>. Mesh di bawah adalah fallback prosedural. */
  return (
    <group ref={group}>
      <mesh geometry={geo.front}>{fabric(tex.front)}</mesh>
      <mesh geometry={geo.back}>{fabric(tex.back)}</mesh>
      <mesh geometry={geo.collar}><meshStandardMaterial color={series.ink} /></mesh>
      {[-1, 1].map((d) => (
        <group key={d} position={[d * 1.14, 0.79, 0]} rotation={[0, 0, d * 1.0]} scale={[1, 1, 0.6]}>
          <mesh>
            <cylinderGeometry args={[0.34, 0.215, 0.85, 40, 1, true]} />
            {fabric(tex.sleeve)}
          </mesh>
          <mesh position={[0, -0.425, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.215, 0.022, 10, 48]} />
            <meshStandardMaterial color={series.ink} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/* Menggerakkan kamera ke Front / Back View */
export function CameraRig({ controls, goal }) {
  useFrame(({ camera }, dt) => {
    const c = controls.current;
    if (!c || goal.current === null) return;
    const sph = new THREE.Spherical().setFromVector3(camera.position.clone().sub(c.target));
    const diff = Math.atan2(Math.sin(goal.current - sph.theta), Math.cos(goal.current - sph.theta));
    const k = 1 - Math.exp(-8 * dt);
    sph.theta += diff * k;
    sph.phi += (Math.PI / 2 - sph.phi) * k;
    camera.position.setFromSpherical(sph).add(c.target);
    c.update();
    if (Math.abs(diff) < 0.005) goal.current = null;
  });
  return null;
}
