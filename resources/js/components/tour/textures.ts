import * as THREE from 'three';
import type { FloorType } from '@/lib/types';

/**
 * Floor textures are painted on a canvas at runtime: no image files to host,
 * nothing to download, and they tile at the real scale of the room.
 */
const cache = new Map<FloorType, THREE.CanvasTexture>();

function rand(seed: number) {
    let s = seed;
    return () => {
        s = (s * 16807) % 2147483647;
        return (s - 1) / 2147483646;
    };
}

function paint(type: FloorType): HTMLCanvasElement {
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    const r = rand(42);

    if (type === 'wood') {
        const plankH = size / 6;
        for (let row = 0; row < 6; row++) {
            const offset = (row % 2) * (size / 3) + r() * 60;
            for (let x = -offset; x < size; x += size / 1.5) {
                const tone = 150 + r() * 35;
                ctx.fillStyle = `rgb(${tone}, ${tone * 0.72}, ${tone * 0.48})`;
                ctx.fillRect(x, row * plankH, size / 1.5, plankH);
                ctx.strokeStyle = 'rgba(60,35,15,0.10)';
                for (let g = 0; g < 9; g++) {
                    ctx.beginPath();
                    const y = row * plankH + r() * plankH;
                    ctx.moveTo(x, y);
                    ctx.bezierCurveTo(x + 100, y + r() * 6 - 3, x + 220, y + r() * 6 - 3, x + size / 1.5, y);
                    ctx.stroke();
                }
                ctx.strokeStyle = 'rgba(40,25,10,0.45)';
                ctx.strokeRect(x, row * plankH, size / 1.5, plankH);
            }
        }
    } else if (type === 'tile') {
        ctx.fillStyle = '#d9d4cb';
        ctx.fillRect(0, 0, size, size);
        const n = 4;
        const t = size / n;
        for (let i = 0; i < n; i++) {
            for (let j = 0; j < n; j++) {
                const tone = 222 + r() * 14;
                ctx.fillStyle = `rgb(${tone}, ${tone - 3}, ${tone - 8})`;
                ctx.fillRect(i * t + 3, j * t + 3, t - 6, t - 6);
            }
        }
    } else if (type === 'marble') {
        ctx.fillStyle = '#efede8';
        ctx.fillRect(0, 0, size, size);
        for (let v = 0; v < 14; v++) {
            ctx.strokeStyle = `rgba(120,118,112,${0.08 + r() * 0.18})`;
            ctx.lineWidth = 0.6 + r() * 2;
            ctx.beginPath();
            let x = r() * size;
            let y = 0;
            ctx.moveTo(x, y);
            while (y < size) {
                x += r() * 40 - 20;
                y += 18 + r() * 20;
                ctx.lineTo(x, y);
            }
            ctx.stroke();
        }
        ctx.strokeStyle = 'rgba(160,155,145,0.35)';
        ctx.lineWidth = 1;
        ctx.strokeRect(0, 0, size, size);
    } else {
        ctx.fillStyle = '#b9b5ae';
        ctx.fillRect(0, 0, size, size);
        const image = ctx.getImageData(0, 0, size, size);
        for (let i = 0; i < image.data.length; i += 4) {
            const n = (r() - 0.5) * 18;
            image.data[i] += n;
            image.data[i + 1] += n;
            image.data[i + 2] += n;
        }
        ctx.putImageData(image, 0, 0);
    }

    return canvas;
}

/** Real-world size covered by one texture repeat, in metres. */
const TILE_METRES: Record<FloorType, number> = { wood: 2.4, tile: 2.4, marble: 1.6, concrete: 3 };

export function floorTexture(type: FloorType, width: number, length: number): THREE.CanvasTexture {
    let base = cache.get(type);
    if (!base) {
        base = new THREE.CanvasTexture(paint(type));
        base.colorSpace = THREE.SRGBColorSpace;
        base.wrapS = base.wrapT = THREE.RepeatWrapping;
        base.anisotropy = 8;
        cache.set(type, base);
    }
    const texture = base.clone();
    texture.needsUpdate = true;
    texture.repeat.set(width / TILE_METRES[type], length / TILE_METRES[type]);
    return texture;
}

export const FLOOR_ROUGHNESS: Record<FloorType, number> = { wood: 0.65, tile: 0.35, marble: 0.18, concrete: 0.8 };
