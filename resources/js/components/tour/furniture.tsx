import type { ReactNode } from 'react';
import type { RoomType } from '@/lib/types';

/**
 * Furniture modelled from simple primitives at real-world scale (metres).
 * Layouts are expressed in a local frame where the back wall is at z = -L/2
 * and the window wall at z = +L/2; RoomModel rotates the group into place.
 */

const C = {
    linen: '#e8e2d6',
    fabric: '#5f6f84',
    fabricWarm: '#9c8467',
    wood: '#8b6a4b',
    woodLight: '#b8956c',
    woodDark: '#4d3b2c',
    metal: '#2d3138',
    white: '#f4f2ee',
    ceramic: '#fbfaf7',
    plant: '#4c7448',
    pot: '#b8673f',
    rug: '#c9bba3',
    screen: '#15181d',
};

type V3 = [number, number, number];

function Box({ size, position, color, roughness = 0.7, metalness = 0 }: { size: V3; position: V3; color: string; roughness?: number; metalness?: number }) {
    return (
        <mesh position={position} castShadow receiveShadow>
            <boxGeometry args={size} />
            <meshStandardMaterial color={color} roughness={roughness} metalness={metalness} />
        </mesh>
    );
}

function Cyl({ r, h, position, color, r2 }: { r: number; h: number; position: V3; color: string; r2?: number }) {
    return (
        <mesh position={position} castShadow receiveShadow>
            <cylinderGeometry args={[r, r2 ?? r, h, 24]} />
            <meshStandardMaterial color={color} roughness={0.6} />
        </mesh>
    );
}

function G({ position = [0, 0, 0], rotation = 0, children }: { position?: V3; rotation?: number; children: ReactNode }) {
    return (
        <group position={position} rotation={[0, rotation, 0]}>
            {children}
        </group>
    );
}

/* ---------- pieces (each faces +z, origin on the floor at its centre) ---------- */

function Bed({ w = 1.6 }: { w?: number }) {
    return (
        <>
            <Box size={[w + 0.1, 0.3, 2.1]} position={[0, 0.15, 0]} color={C.woodDark} />
            <Box size={[w, 0.25, 2.0]} position={[0, 0.42, 0]} color={C.white} roughness={0.9} />
            <Box size={[w + 0.1, 1.0, 0.08]} position={[0, 0.5, -1.04]} color={C.fabricWarm} roughness={0.95} />
            <Box size={[w, 0.06, 1.2]} position={[0, 0.57, 0.38]} color={C.fabric} roughness={0.95} />
            <Box size={[w * 0.42, 0.13, 0.36]} position={[-w * 0.24, 0.6, -0.78]} color={C.linen} roughness={1} />
            <Box size={[w * 0.42, 0.13, 0.36]} position={[w * 0.24, 0.6, -0.78]} color={C.linen} roughness={1} />
        </>
    );
}

function Nightstand() {
    return (
        <>
            <Box size={[0.45, 0.5, 0.4]} position={[0, 0.25, 0]} color={C.wood} />
            <Cyl r={0.08} r2={0.1} h={0.05} position={[0, 0.53, 0]} color={C.metal} />
            <Cyl r={0.012} h={0.3} position={[0, 0.7, 0]} color={C.metal} />
            <Cyl r={0.1} r2={0.15} h={0.18} position={[0, 0.92, 0]} color={C.linen} />
        </>
    );
}

function Wardrobe({ w = 1.6 }: { w?: number }) {
    return (
        <>
            <Box size={[w, 2.2, 0.6]} position={[0, 1.1, 0]} color={C.white} roughness={0.5} />
            <Box size={[0.01, 2.1, 0.01]} position={[0, 1.1, 0.305]} color={C.metal} />
            <Box size={[0.02, 0.3, 0.03]} position={[-0.06, 1.1, 0.31]} color={C.metal} metalness={0.6} roughness={0.3} />
            <Box size={[0.02, 0.3, 0.03]} position={[0.06, 1.1, 0.31]} color={C.metal} metalness={0.6} roughness={0.3} />
        </>
    );
}

function Sofa({ w = 2.4 }: { w?: number }) {
    return (
        <>
            <Box size={[w, 0.42, 0.95]} position={[0, 0.21, 0]} color={C.fabric} roughness={0.95} />
            <Box size={[w, 0.45, 0.22]} position={[0, 0.62, -0.37]} color={C.fabric} roughness={0.95} />
            <Box size={[0.2, 0.3, 0.95]} position={[-w / 2 + 0.1, 0.55, 0]} color={C.fabric} roughness={0.95} />
            <Box size={[0.2, 0.3, 0.95]} position={[w / 2 - 0.1, 0.55, 0]} color={C.fabric} roughness={0.95} />
            <Box size={[0.42, 0.38, 0.12]} position={[-w / 2 + 0.5, 0.62, -0.2]} color={C.linen} roughness={1} />
            <Box size={[0.42, 0.38, 0.12]} position={[w / 2 - 0.5, 0.62, -0.2]} color={C.fabricWarm} roughness={1} />
        </>
    );
}

function Armchair() {
    return (
        <>
            <Box size={[0.8, 0.4, 0.8]} position={[0, 0.2, 0]} color={C.fabricWarm} roughness={0.95} />
            <Box size={[0.8, 0.45, 0.18]} position={[0, 0.62, -0.31]} color={C.fabricWarm} roughness={0.95} />
            <Box size={[0.14, 0.25, 0.8]} position={[-0.33, 0.52, 0]} color={C.fabricWarm} roughness={0.95} />
            <Box size={[0.14, 0.25, 0.8]} position={[0.33, 0.52, 0]} color={C.fabricWarm} roughness={0.95} />
        </>
    );
}

function CoffeeTable() {
    return (
        <>
            <Box size={[1.1, 0.05, 0.6]} position={[0, 0.4, 0]} color={C.woodLight} roughness={0.4} />
            <Box size={[1.0, 0.04, 0.5]} position={[0, 0.12, 0]} color={C.woodLight} />
            {[[-0.5, -0.25], [0.5, -0.25], [-0.5, 0.25], [0.5, 0.25]].map(([x, z]) => (
                <Box key={`${x}${z}`} size={[0.04, 0.4, 0.04]} position={[x, 0.2, z]} color={C.metal} />
            ))}
            <Cyl r={0.08} h={0.12} position={[0.25, 0.49, 0]} color={C.ceramic} />
        </>
    );
}

function Rug({ w, l, color = C.rug }: { w: number; l: number; color?: string }) {
    return (
        <mesh position={[0, 0.006, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[w, l]} />
            <meshStandardMaterial color={color} roughness={1} />
        </mesh>
    );
}

function TvUnit({ w = 1.8 }: { w?: number }) {
    return (
        <>
            <Box size={[w, 0.45, 0.42]} position={[0, 0.225, 0]} color={C.woodDark} />
            <Box size={[1.3, 0.75, 0.05]} position={[0, 1.25, -0.15]} color={C.screen} roughness={0.2} metalness={0.3} />
        </>
    );
}

function Bookshelf({ w = 1.2, h = 2 }: { w?: number; h?: number }) {
    const shelves = Math.floor(h / 0.4);
    const books = ['#7a4b3a', '#2f4858', '#c9a66b', '#55635a', '#8c8c8c'];
    return (
        <>
            <Box size={[w, h, 0.35]} position={[0, h / 2, 0]} color={C.woodLight} />
            {Array.from({ length: shelves }).map((_, i) => (
                <Box key={i} size={[w - 0.12, 0.26, 0.22]} position={[(i % 2 ? 0.05 : -0.05), 0.2 + i * 0.4, 0.07]} color={books[i % books.length]} roughness={0.9} />
            ))}
        </>
    );
}

function Plant({ scale = 1 }: { scale?: number }) {
    return (
        <group scale={scale}>
            <Cyl r={0.17} r2={0.13} h={0.4} position={[0, 0.2, 0]} color={C.pot} />
            <mesh position={[0, 0.75, 0]} castShadow>
                <sphereGeometry args={[0.32, 12, 10]} />
                <meshStandardMaterial color={C.plant} roughness={0.9} flatShading />
            </mesh>
            <mesh position={[0.12, 1.05, 0.05]} castShadow>
                <sphereGeometry args={[0.2, 10, 8]} />
                <meshStandardMaterial color="#5d8a55" roughness={0.9} flatShading />
            </mesh>
        </group>
    );
}

function FloorLamp({ on }: { on: boolean }) {
    return (
        <>
            <Cyl r={0.14} h={0.03} position={[0, 0.015, 0]} color={C.metal} />
            <Cyl r={0.015} h={1.5} position={[0, 0.77, 0]} color={C.metal} />
            <mesh position={[0, 1.58, 0]}>
                <cylinderGeometry args={[0.14, 0.2, 0.28, 24, 1, true]} />
                <meshStandardMaterial color={C.linen} emissive="#ffcf8a" emissiveIntensity={on ? 1.4 : 0} side={2} />
            </mesh>
            {on && <pointLight position={[0, 1.5, 0]} intensity={2.2} distance={5} color="#ffcf8a" decay={1.5} />}
        </>
    );
}

function DiningSet({ w = 1.8 }: { w?: number }) {
    const chairsPerSide = w >= 1.8 ? 3 : 2;
    const chairs: { x: number; z: number; r: number }[] = [];
    for (let i = 0; i < chairsPerSide; i++) {
        const x = (i - (chairsPerSide - 1) / 2) * (w / chairsPerSide);
        chairs.push({ x, z: -0.75, r: 0 }, { x, z: 0.75, r: Math.PI });
    }
    return (
        <>
            <Box size={[w, 0.05, 0.95]} position={[0, 0.75, 0]} color={C.wood} roughness={0.45} />
            {[[-w / 2 + 0.1, -0.35], [w / 2 - 0.1, -0.35], [-w / 2 + 0.1, 0.35], [w / 2 - 0.1, 0.35]].map(([x, z]) => (
                <Box key={`${x}${z}`} size={[0.06, 0.73, 0.06]} position={[x, 0.365, z]} color={C.woodDark} />
            ))}
            {chairs.map((c, i) => (
                <G key={i} position={[c.x, 0, c.z]} rotation={c.r}>
                    <Box size={[0.44, 0.05, 0.44]} position={[0, 0.46, 0]} color={C.fabricWarm} />
                    <Box size={[0.44, 0.45, 0.04]} position={[0, 0.7, -0.2]} color={C.woodDark} />
                    <Box size={[0.4, 0.44, 0.4]} position={[0, 0.22, 0]} color={C.woodDark} />
                </G>
            ))}
        </>
    );
}

function KitchenRun({ w }: { w: number }) {
    return (
        <>
            <Box size={[w, 0.86, 0.6]} position={[0, 0.43, 0]} color={C.white} roughness={0.4} />
            <Box size={[w, 0.04, 0.62]} position={[0, 0.88, 0.01]} color="#3a3d42" roughness={0.25} />
            <Box size={[w, 0.7, 0.35]} position={[0, 1.85, -0.12]} color={C.white} roughness={0.4} />
            <Box size={[0.6, 0.02, 0.45]} position={[-w / 4, 0.905, 0.02]} color="#9aa0a6" metalness={0.7} roughness={0.25} />
            <Box size={[0.6, 0.015, 0.5]} position={[w / 4, 0.905, 0]} color="#111" roughness={0.2} />
        </>
    );
}

function Fridge() {
    return (
        <>
            <Box size={[0.7, 1.9, 0.68]} position={[0, 0.95, 0]} color="#c9cdd2" metalness={0.5} roughness={0.3} />
            <Box size={[0.03, 0.5, 0.03]} position={[0.28, 1.3, 0.35]} color={C.metal} />
        </>
    );
}

function Island({ w = 1.8 }: { w?: number }) {
    return (
        <>
            <Box size={[w, 0.9, 0.8]} position={[0, 0.45, 0]} color={C.woodDark} />
            <Box size={[w + 0.1, 0.04, 0.9]} position={[0, 0.92, 0]} color="#e9e6e0" roughness={0.2} />
            {[-0.5, 0, 0.5].slice(0, w > 1.6 ? 3 : 2).map((x) => (
                <G key={x} position={[x * (w / 1.8), 0, 0.65]}>
                    <Cyl r={0.17} h={0.05} position={[0, 0.66, 0]} color={C.fabricWarm} />
                    <Cyl r={0.025} h={0.64} position={[0, 0.32, 0]} color={C.metal} />
                </G>
            ))}
        </>
    );
}

function Bathtub() {
    return (
        <>
            <Box size={[1.7, 0.55, 0.78]} position={[0, 0.275, 0]} color={C.ceramic} roughness={0.15} />
            <mesh position={[0, 0.553, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[1.5, 0.6]} />
                <meshStandardMaterial color="#cfe3ea" roughness={0.05} />
            </mesh>
        </>
    );
}

function Vanity() {
    return (
        <>
            <Box size={[1.0, 0.5, 0.48]} position={[0, 0.6, 0]} color={C.woodLight} />
            <Box size={[0.5, 0.12, 0.36]} position={[0, 0.91, 0.02]} color={C.ceramic} roughness={0.15} />
            <Box size={[0.8, 0.9, 0.02]} position={[0, 1.6, -0.23]} color="#cfd8dc" metalness={0.9} roughness={0.05} />
        </>
    );
}

function Toilet() {
    return (
        <>
            <Box size={[0.38, 0.4, 0.55]} position={[0, 0.2, 0.05]} color={C.ceramic} roughness={0.15} />
            <Box size={[0.4, 0.38, 0.17]} position={[0, 0.6, -0.2]} color={C.ceramic} roughness={0.15} />
        </>
    );
}

function Desk({ w = 1.4 }: { w?: number }) {
    return (
        <>
            <Box size={[w, 0.04, 0.7]} position={[0, 0.74, 0]} color={C.woodLight} roughness={0.45} />
            <Box size={[0.04, 0.72, 0.65]} position={[-w / 2 + 0.03, 0.36, 0]} color={C.metal} />
            <Box size={[0.04, 0.72, 0.65]} position={[w / 2 - 0.03, 0.36, 0]} color={C.metal} />
            <Box size={[0.55, 0.34, 0.03]} position={[0, 1.0, -0.2]} color={C.screen} roughness={0.2} />
            <Box size={[0.05, 0.12, 0.05]} position={[0, 0.82, -0.2]} color={C.metal} />
        </>
    );
}

function OfficeChair() {
    return (
        <>
            <Cyl r={0.28} h={0.04} position={[0, 0.06, 0]} color={C.metal} />
            <Cyl r={0.03} h={0.38} position={[0, 0.25, 0]} color={C.metal} />
            <Box size={[0.48, 0.07, 0.46]} position={[0, 0.47, 0]} color="#30343a" />
            <Box size={[0.46, 0.55, 0.06]} position={[0, 0.8, 0.22]} color="#30343a" />
        </>
    );
}

function Sideboard({ w = 1.6 }: { w?: number }) {
    return (
        <>
            <Box size={[w, 0.75, 0.45]} position={[0, 0.4, 0]} color={C.woodDark} />
            <Cyl r={0.09} r2={0.06} h={0.3} position={[w / 2 - 0.3, 0.92, 0]} color={C.pot} />
        </>
    );
}

/* ---------- room layouts ---------- */

interface LayoutProps {
    type: RoomType;
    W: number; // along the back wall
    L: number; // depth, back wall → window wall
    night: boolean;
}

export function RoomFurniture({ type, W, L, night }: LayoutProps) {
    const back = -L / 2;
    const left = -W / 2;
    const right = W / 2;
    const front = L / 2;

    switch (type) {
        case 'bedroom': {
            const bedW = W < 3.4 ? 1.4 : 1.6;
            return (
                <>
                    <G position={[0, 0, back + 1.08]}>
                        <Bed w={bedW} />
                    </G>
                    <G position={[-(bedW / 2 + 0.35), 0, back + 0.25]}><Nightstand /></G>
                    <G position={[bedW / 2 + 0.35, 0, back + 0.25]}><Nightstand /></G>
                    <G position={[0, 0, back + 2.1]}><Rug w={Math.min(bedW + 1.2, W - 0.4)} l={1.2} /></G>
                    {L > 3.5 && W > 3 && (
                        <G position={[left + 0.31, 0, front - 1.1]} rotation={Math.PI / 2}><Wardrobe w={Math.min(1.8, L - 2.8)} /></G>
                    )}
                    {W > 4.2 && (
                        <G position={[right - 0.4, 0, front - 1]} rotation={-Math.PI / 2}>
                            <Desk w={1.2} />
                            <G position={[0, 0, 0.55]} rotation={Math.PI}><OfficeChair /></G>
                        </G>
                    )}
                    <G position={[right - 0.35, 0, front - 0.35]}><Plant /></G>
                </>
            );
        }
        case 'living': {
            const sofaW = Math.min(2.6, L * 0.55);
            return (
                <>
                    <G position={[left + 0.55, 0, 0]} rotation={Math.PI / 2}><Sofa w={sofaW} /></G>
                    <G position={[left + 1.75, 0, 0]} rotation={Math.PI / 2}><CoffeeTable /></G>
                    <G position={[left + 1.7, 0, 0]}><Rug w={2.4} l={Math.min(3, L - 1)} /></G>
                    <G position={[right - 0.25, 0, 0]} rotation={-Math.PI / 2}><TvUnit w={Math.min(2, L * 0.5)} /></G>
                    {W > 4.5 && <G position={[left + 2.8, 0, front - 1]} rotation={-Math.PI * 0.85}><Armchair /></G>}
                    <G position={[0, 0, back + 0.2]}><Bookshelf w={Math.min(1.6, W * 0.3)} h={2} /></G>
                    <G position={[left + 0.35, 0, back + 0.35]}><FloorLamp on={night} /></G>
                    <G position={[right - 0.4, 0, front - 0.4]}><Plant scale={1.2} /></G>
                    {W > 7 && (
                        <G position={[right - 2.2, 0, back + 1.4]}><DiningSet w={1.6} /></G>
                    )}
                </>
            );
        }
        case 'kitchen': {
            const runW = W - 0.8;
            return (
                <>
                    <G position={[-0.4, 0, back + 0.3]}><KitchenRun w={runW} /></G>
                    <G position={[right - 0.38, 0, back + 0.36]}><Fridge /></G>
                    {W > 3.8 && L > 3.4 ? (
                        <G position={[0, 0, back + 2.1]}><Island w={Math.min(2, W - 1.8)} /></G>
                    ) : (
                        <G position={[0, 0, front - 0.9]}><DiningSet w={1.2} /></G>
                    )}
                    <G position={[left + 0.3, 0, front - 0.3]}><Plant scale={0.8} /></G>
                </>
            );
        }
        case 'dining':
            return (
                <>
                    <G position={[0, 0, 0]}><Rug w={Math.min(3, W - 0.8)} l={Math.min(2.4, L - 0.8)} color="#b9aa8f" /></G>
                    <G position={[0, 0, 0]}><DiningSet w={Math.min(2, W - 1.6)} /></G>
                    <G position={[0, 0, back + 0.25]}><Sideboard w={Math.min(1.8, W - 1)} /></G>
                    <G position={[right - 0.35, 0, front - 0.35]}><Plant /></G>
                </>
            );
        case 'bathroom':
            return (
                <>
                    <G position={[0, 0, back + 0.4]}><Bathtub /></G>
                    <G position={[left + 0.25, 0, front - 0.8]} rotation={Math.PI / 2}><Vanity /></G>
                    <G position={[right - 0.3, 0, front - 0.6]} rotation={-Math.PI / 2}><Toilet /></G>
                </>
            );
        case 'office': {
            if (W * L > 40) {
                // Open-plan: rows of facing desks.
                const cols = Math.max(1, Math.floor((W - 1.5) / 1.6));
                const rows = Math.max(1, Math.floor((L - 2) / 2.4));
                const desks: ReactNode[] = [];
                for (let c = 0; c < cols; c++) {
                    for (let r = 0; r < rows; r++) {
                        const x = (c - (cols - 1) / 2) * 1.6;
                        const z = back + 1.6 + r * 2.4;
                        desks.push(
                            <G key={`${c}-${r}-a`} position={[x, 0, z - 0.36]} rotation={Math.PI}>
                                <Desk w={1.4} />
                                <G position={[0, 0, 0.6]}><OfficeChair /></G>
                            </G>,
                            <G key={`${c}-${r}-b`} position={[x, 0, z + 0.36]}>
                                <Desk w={1.4} />
                                <G position={[0, 0, 0.6]}><OfficeChair /></G>
                            </G>,
                        );
                    }
                }
                return (
                    <>
                        {desks}
                        <G position={[left + 0.4, 0, front - 0.4]}><Plant scale={1.3} /></G>
                        <G position={[right - 0.4, 0, back + 0.4]}><Plant scale={1.3} /></G>
                    </>
                );
            }
            return (
                <>
                    <G position={[0, 0, front - 0.9]} rotation={Math.PI}>
                        <Desk w={1.5} />
                    </G>
                    <G position={[0, 0, front - 1.5]} rotation={Math.PI}><OfficeChair /></G>
                    <G position={[0, 0, back + 0.2]}><Bookshelf w={Math.min(2, W - 1)} h={2.1} /></G>
                    <G position={[left + 0.6, 0, 0]} rotation={Math.PI / 2}><Armchair /></G>
                    <G position={[right - 0.35, 0, back + 0.4]}><Plant /></G>
                </>
            );
        }
    }
}
