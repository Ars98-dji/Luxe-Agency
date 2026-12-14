import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import type { FloorType, Room, WallSide } from '@/lib/types';
import { floorTexture, FLOOR_ROUGHNESS } from './textures';
import { RoomFurniture } from './furniture';
import type { Lighting } from './lighting';
import { LIGHTING } from './lighting';

const T = 0.14; // wall thickness

interface Props {
    room: Room;
    floor: FloorType;
    wallColor: string;
    furnished: boolean;
    showDimensions: boolean;
    lighting: Lighting;
    cutaway: boolean;
}

/** Angle that rotates the furniture frame so its back wall faces away from the window. */
const BACK_ROTATION: Record<WallSide, number> = { s: 0, n: Math.PI, w: -Math.PI / 2, e: Math.PI / 2 };

interface WallSpec {
    side: WallSide;
    length: number; // inner length
    position: [number, number, number];
    rotation: number;
    normal: THREE.Vector3; // points into the room
}

function wallSpecs(w: number, l: number): WallSpec[] {
    return [
        { side: 'n', length: w + 2 * T, position: [0, 0, -l / 2 - T / 2], rotation: 0, normal: new THREE.Vector3(0, 0, 1) },
        { side: 's', length: w + 2 * T, position: [0, 0, l / 2 + T / 2], rotation: Math.PI, normal: new THREE.Vector3(0, 0, -1) },
        { side: 'w', length: l, position: [-w / 2 - T / 2, 0, 0], rotation: Math.PI / 2, normal: new THREE.Vector3(1, 0, 0) },
        { side: 'e', length: l, position: [w / 2 + T / 2, 0, 0], rotation: -Math.PI / 2, normal: new THREE.Vector3(-1, 0, 0) },
    ];
}

/** Wall with optional rectangular opening, built from up to four boxes. */
function Wall({ spec, height, color, opening, door, cutaway, sky }: {
    spec: WallSpec;
    height: number;
    color: string;
    opening?: { width: number; bottom: number; top: number };
    door?: { offset: number };
    cutaway: boolean;
    sky: string;
}) {
    const group = useRef<THREE.Group>(null);
    const world = useMemo(() => new THREE.Vector3(...spec.position), [spec]);

    // Hide walls between the camera and the room so the overview reads like a dollhouse.
    useFrame(({ camera }) => {
        if (!group.current) return;
        const toCamera = camera.position.clone().sub(world);
        group.current.visible = !cutaway || toCamera.dot(spec.normal) > -0.2;
    });

    const L = spec.length;
    const parts: { w: number; h: number; x: number; y: number }[] = [];
    if (opening) {
        const side = (L - opening.width) / 2;
        parts.push({ w: side, h: height, x: -L / 2 + side / 2, y: height / 2 });
        parts.push({ w: side, h: height, x: L / 2 - side / 2, y: height / 2 });
        if (opening.bottom > 0) parts.push({ w: opening.width, h: opening.bottom, x: 0, y: opening.bottom / 2 });
        parts.push({ w: opening.width, h: height - opening.top, x: 0, y: (height + opening.top) / 2 });
    } else {
        parts.push({ w: L, h: height, x: 0, y: height / 2 });
    }

    return (
        <group ref={group} position={spec.position} rotation={[0, spec.rotation, 0]}>
            {parts.map((p, i) => (
                <mesh key={i} position={[p.x, p.y, 0]} castShadow receiveShadow>
                    <boxGeometry args={[p.w, p.h, T]} />
                    <meshStandardMaterial color={color} roughness={0.92} />
                </mesh>
            ))}
            {/* skirting board */}
            <mesh position={[0, 0.05, T / 2 + 0.006]}>
                <boxGeometry args={[L - 2 * T, 0.1, 0.012]} />
                <meshStandardMaterial color="#f4f1ea" roughness={0.6} />
            </mesh>
            {opening && (
                <>
                    {/* frame */}
                    {[
                        [opening.width + 0.08, 0.06, 0, opening.top],
                        [opening.width + 0.08, 0.06, 0, opening.bottom],
                        [0.06, opening.top - opening.bottom, -opening.width / 2, (opening.top + opening.bottom) / 2],
                        [0.06, opening.top - opening.bottom, opening.width / 2, (opening.top + opening.bottom) / 2],
                        [0.04, opening.top - opening.bottom, 0, (opening.top + opening.bottom) / 2],
                    ].map(([w, h, x, y], i) => (
                        <mesh key={i} position={[x, y, 0]}>
                            <boxGeometry args={[w, h, T + 0.02]} />
                            <meshStandardMaterial color="#2c3036" roughness={0.4} metalness={0.4} />
                        </mesh>
                    ))}
                    <mesh position={[0, (opening.top + opening.bottom) / 2, 0]}>
                        <planeGeometry args={[opening.width, opening.top - opening.bottom]} />
                        <meshPhysicalMaterial color="#dbe9f0" transparent opacity={0.18} roughness={0.05} side={THREE.DoubleSide} />
                    </mesh>
                    {/* the view outside, only seen from inside the room */}
                    {!cutaway && <mesh position={[0, (opening.top + opening.bottom) / 2, -1.2]}>
                        <planeGeometry args={[opening.width * 3, (opening.top - opening.bottom) * 2.5]} />
                        <meshBasicMaterial color={sky} toneMapped={false} />
                    </mesh>}
                </>
            )}
            {door && (
                <group position={[door.offset, 0, T / 2 + 0.01]}>
                    <mesh position={[0, 1.05, 0]} castShadow>
                        <boxGeometry args={[0.9, 2.1, 0.04]} />
                        <meshStandardMaterial color="#6e5440" roughness={0.6} />
                    </mesh>
                    <mesh position={[0.34, 1.0, 0.04]}>
                        <boxGeometry args={[0.12, 0.025, 0.04]} />
                        <meshStandardMaterial color="#b39360" metalness={0.8} roughness={0.3} />
                    </mesh>
                </group>
            )}
        </group>
    );
}

function DimensionLabel({ position, text }: { position: [number, number, number]; text: string }) {
    return (
        <Html position={position} center zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}>
            <span className="whitespace-nowrap rounded bg-white/95 px-1.5 py-0.5 text-[11px] font-semibold text-ink shadow tabular">{text}</span>
        </Html>
    );
}

export default function RoomModel({ room, floor, wallColor, furnished, showDimensions, lighting, cutaway }: Props) {
    const { width: w, length: l, height: h } = room;
    const preset = LIGHTING[lighting];
    const texture = useMemo(() => floorTexture(floor, w, l), [floor, w, l]);
    const walls = useMemo(() => wallSpecs(w, l), [w, l]);

    const windowSide = room.window_wall;
    const big = room.type === 'living' || room.type === 'office' || room.type === 'dining';
    const doorSide: WallSide = ({ n: 'e', s: 'w', e: 's', w: 'n' } as const)[windowSide];

    const furnitureW = windowSide === 'n' || windowSide === 's' ? w : l;
    const furnitureL = windowSide === 'n' || windowSide === 's' ? l : w;

    return (
        <group>
            {/* floor */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
                <planeGeometry args={[w, l]} />
                <meshStandardMaterial map={texture} roughness={FLOOR_ROUGHNESS[floor]} />
            </mesh>
            {/* slab under the walls */}
            <mesh position={[0, -0.08, 0]} receiveShadow>
                <boxGeometry args={[w + 2 * T, 0.16, l + 2 * T]} />
                <meshStandardMaterial color="#d8d3ca" />
            </mesh>

            {walls.map((spec) => {
                const isWindow = spec.side === windowSide;
                const openingWidth = Math.min(big ? 2.8 : 1.8, spec.length * 0.55);
                return (
                    <Wall
                        key={spec.side}
                        spec={spec}
                        height={h}
                        color={wallColor}
                        cutaway={cutaway}
                        sky={preset.sky}
                        opening={isWindow ? { width: openingWidth, bottom: big ? 0.1 : 0.9, top: Math.min(h - 0.35, 2.3) } : undefined}
                        door={spec.side === doorSide ? { offset: spec.length / 2 - 0.9 } : undefined}
                    />
                );
            })}

            {/* ceiling, only when standing inside */}
            {!cutaway && (
                <mesh position={[0, h, 0]} rotation={[Math.PI / 2, 0, 0]}>
                    <planeGeometry args={[w + 2 * T, l + 2 * T]} />
                    <meshStandardMaterial color="#f3f1ec" roughness={1} />
                </mesh>
            )}

            {/* ceiling light */}
            <group position={[0, h, 0]}>
                <mesh position={[0, -0.35, 0]}>
                    <cylinderGeometry args={[0.005, 0.005, 0.7]} />
                    <meshStandardMaterial color="#222" />
                </mesh>
                <mesh position={[0, -0.75, 0]}>
                    <sphereGeometry args={[0.16, 24, 16]} />
                    <meshStandardMaterial color="#fff6e5" emissive="#ffd9a0" emissiveIntensity={preset.lampsOn ? 2 : 0.05} />
                </mesh>
                {preset.lampsOn && <pointLight position={[0, -0.9, 0]} intensity={preset.lampIntensity} distance={Math.max(w, l) * 1.6} decay={1.2} color="#ffd9a0" castShadow shadow-mapSize={[512, 512]} />}
            </group>

            {furnished && (
                <group rotation={[0, BACK_ROTATION[windowSide], 0]}>
                    <RoomFurniture type={room.type} W={furnitureW} L={furnitureL} night={preset.lampsOn} />
                </group>
            )}

            {showDimensions && (
                <>
                    <DimensionLabel position={[0, 0.05, l / 2 + 0.45]} text={`${w.toFixed(2).replace(/\.?0+$/, '')} m`} />
                    <DimensionLabel position={[w / 2 + 0.45, 0.05, 0]} text={`${l.toFixed(2).replace(/\.?0+$/, '')} m`} />
                    <DimensionLabel position={[-w / 2 - 0.2, h + 0.15, -l / 2 - 0.2]} text={`↕ ${h.toFixed(2).replace(/\.?0+$/, '')} m`} />
                </>
            )}
        </group>
    );
}
