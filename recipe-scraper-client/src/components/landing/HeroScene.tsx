import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

// Hero-Szene: Ein Reel auf dem Handy „zerfällt“ in Zutaten, die zur Rezeptkarte fliegen.
// Wird lazy geladen (three.js ≈ eigener Chunk) und rendert nur, solange sie sichtbar ist.

type Palette = {
    bg: string;
    surface: string;
    elevated: string;
    border: string;
    text: string;
    muted: string;
    lime: string;
    yellow: string;
    red: string;
};

// Farben zur Laufzeit aus @theme (index.css) lesen — keine doppelte Palette pflegen.
const readPalette = (): Palette => {
    const css = getComputedStyle(document.documentElement);
    const get = (token: string, fallback: string) =>
        css.getPropertyValue(token).trim() || fallback;
    return {
        bg: get('--color-bg', '#0e0f0c'),
        surface: get('--color-surface', '#181a16'),
        elevated: get('--color-elevated', '#23251f'),
        border: get('--color-border-strong', '#3a3e35'),
        text: get('--color-text', '#edede6'),
        muted: get('--color-text-muted', '#9a9c92'),
        lime: get('--color-primary', '#c8f25c'),
        yellow: get('--color-warning', '#e0c35a'),
        red: get('--color-danger', '#f0998b'),
    };
};

// Canvas-Textur zeichnen (Handy-Screen, Rezeptkarte). Schrift wie die App.
const texture = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    draw(cv.getContext('2d')!);
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
};

const roundRect = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
    g.beginPath();
    g.roundRect(x, y, w, h, r);
    g.fill();
};

const screenTexture = (C: Palette) =>
    texture(360, 760, (g) => {
        g.fillStyle = C.elevated;
        g.fillRect(0, 0, 360, 760);
        // „Video“: Teller von oben
        g.fillStyle = C.surface;
        g.beginPath();
        g.arc(180, 300, 130, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = C.red;
        for (const [x, y, r] of [[140, 260, 26], [215, 280, 22], [170, 340, 24], [230, 345, 16]] as const) {
            g.beginPath();
            g.arc(x, y, r, 0, Math.PI * 2);
            g.fill();
        }
        g.fillStyle = C.lime;
        for (const [x, y] of [[190, 245], [125, 320], [250, 310]] as const) {
            g.beginPath();
            g.ellipse(x, y, 14, 7, 0.6, 0, Math.PI * 2);
            g.fill();
        }
        // Play-Button
        g.fillStyle = 'rgba(14,15,12,0.55)';
        g.beginPath();
        g.arc(180, 300, 40, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = C.text;
        g.beginPath();
        g.moveTo(168, 280);
        g.lineTo(198, 300);
        g.lineTo(168, 320);
        g.fill();
        // Caption-Zeilen
        g.fillStyle = C.text;
        g.font = '700 26px "Space Grotesk", sans-serif';
        g.fillText('@nonna.kocht', 28, 560);
        g.fillStyle = C.muted;
        for (const [y, w] of [[595, 290], [625, 250], [655, 270], [685, 170]] as const) roundRect(g, 28, y, w, 12, 6);
        // Fortschrittsbalken
        g.fillStyle = C.border;
        g.fillRect(0, 740, 360, 6);
        g.fillStyle = C.lime;
        g.fillRect(0, 740, 150, 6);
    });

const cardTexture = (C: Palette) =>
    texture(560, 720, (g) => {
        g.fillStyle = C.surface;
        g.fillRect(0, 0, 560, 720);
        g.fillStyle = C.lime;
        roundRect(g, 36, 36, 120, 28, 6);
        g.fillStyle = C.bg;
        g.font = '500 16px "JetBrains Mono", monospace';
        g.fillText('ABENDESSEN', 46, 56);
        g.fillStyle = C.muted;
        g.fillText('· 25 MIN · 2 PORT.', 168, 56);
        g.fillStyle = C.text;
        g.font = '700 46px "Space Grotesk", sans-serif';
        g.fillText('Pasta al', 36, 130);
        g.fillText('Pomodoro', 36, 180);
        g.fillStyle = C.muted;
        g.font = '500 16px "JetBrains Mono", monospace';
        g.fillText('ZUTATEN', 36, 240);
        const items = [
            ['200 g', 'Spaghetti'],
            ['400 g', 'Tomaten'],
            ['2', 'Knoblauchzehen'],
            ['1 Bund', 'Basilikum'],
            ['3 EL', 'Olivenöl'],
        ];
        items.forEach(([amt, name], i) => {
            const y = 290 + i * 48;
            g.fillStyle = C.lime;
            g.font = '500 20px "JetBrains Mono", monospace';
            g.fillText(amt, 36, y);
            g.fillStyle = C.text;
            g.font = '400 24px "Space Grotesk", sans-serif';
            g.fillText(name, 150, y);
        });
        g.fillStyle = C.muted;
        g.font = '500 16px "JetBrains Mono", monospace';
        g.fillText('SCHRITTE', 36, 560);
        for (const [y, w] of [[590, 460], [618, 400], [646, 440], [674, 300]] as const) roundRect(g, 36, y, w, 10, 5);
    });

// Kenney „Food Kit“ (CC0, kenney.nl) — Low-Poly-Zutaten aus public/models/food
const FOODS = ['tomato', 'mushroom', 'paprika', 'onionHalf', 'carrot', 'lemonHalf', 'broccoli', 'tomatoSlice', 'egg', 'cheeseCut'];
const FLYERS = 12;
const FOOD_SIZE = 0.46; // längste Kante in Szeneneinheiten — Modelle sind unterschiedlich groß

// Modell zentrieren und auf FOOD_SIZE normieren, damit es um die eigene Mitte rotiert
const normalize = (model: THREE.Object3D) => {
    const box = new THREE.Box3().setFromObject(model);
    const size = box.getSize(new THREE.Vector3());
    model.position.sub(box.getCenter(new THREE.Vector3()));
    const holder = new THREE.Group();
    holder.add(model);
    holder.scale.setScalar(FOOD_SIZE / Math.max(size.x, size.y, size.z));
    return holder;
};

const HeroScene = () => {
    const host = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const el = host.current!;
        const C = readPalette();
        const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

        let renderer: THREE.WebGLRenderer;
        try {
            renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        } catch {
            return; // ohne WebGL bleibt die Fläche leer, der Rest der Seite trägt sich selbst
        }
        renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        el.appendChild(renderer.domElement);

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
        camera.position.set(0, 0.2, 7);

        scene.add(new THREE.HemisphereLight(C.text, C.bg, 1.6));
        const key = new THREE.DirectionalLight('#ffffff', 2.2);
        key.position.set(3, 5, 6);
        scene.add(key);
        const rim = new THREE.DirectionalLight(C.lime, 1.2);
        rim.position.set(-5, 2, -3);
        scene.add(rim);

        const rig = new THREE.Group();
        scene.add(rig);

        // Handy
        const phone = new THREE.Group();
        const body = new THREE.Mesh(
            new RoundedBoxGeometry(1.5, 3.05, 0.16, 6, 0.18),
            new THREE.MeshStandardMaterial({ color: C.elevated, roughness: 0.35, metalness: 0.4 }),
        );
        const screen = new THREE.Mesh(
            new THREE.PlaneGeometry(1.34, 2.83),
            new THREE.MeshBasicMaterial({ map: screenTexture(C) }),
        );
        screen.position.z = 0.081;
        phone.add(body, screen);
        phone.position.set(-1.55, 0, 0);
        phone.rotation.set(0.05, 0.42, -0.06);
        rig.add(phone);

        // Rezeptkarte
        const card = new THREE.Group();
        const cardBody = new THREE.Mesh(
            new RoundedBoxGeometry(2.1, 2.7, 0.06, 4, 0.03),
            new THREE.MeshStandardMaterial({ color: C.surface, roughness: 0.8 }),
        );
        const cardFace = new THREE.Mesh(
            new THREE.PlaneGeometry(2.1, 2.7),
            new THREE.MeshBasicMaterial({ map: cardTexture(C) }),
        );
        cardFace.position.z = 0.031;
        card.add(cardBody, cardFace);
        card.position.set(1.45, -0.05, -0.3);
        card.rotation.set(-0.04, -0.38, 0.05);
        rig.add(card);

        // Zutaten fliegen auf einer Bogenbahn vom Screen zur Karte, versetzt im Loop
        const from = new THREE.Vector3(-1.4, 0.3, 0.4);
        const to = new THREE.Vector3(0.4, 0.15, 0.6); // linker Kartenrand, vor dem Text
        // Hüllen sofort anlegen, Modelle kommen asynchron hinein
        const flyers = Array.from({ length: FLYERS }, (_, i) => {
            const m = new THREE.Group();
            const seed = i * 1.618;
            const curve = new THREE.QuadraticBezierCurve3(
                from.clone().add(new THREE.Vector3(0, Math.sin(seed) * 0.5, 0)),
                new THREE.Vector3(Math.cos(seed) * 0.5, 1.5 + Math.sin(seed * 2) * 1.0, 1.8 + Math.cos(seed) * 0.6),
                to.clone().add(new THREE.Vector3(0, Math.cos(seed) * 0.6, 0)),
            );
            const spin = new THREE.Vector3(Math.sin(seed), Math.cos(seed), Math.sin(seed * 3)).multiplyScalar(1.3);
            rig.add(m);
            return { m, curve, spin, offset: i / FLYERS };
        });

        let disposed = false;
        const loader = new GLTFLoader();
        // ponytail: schlägt ein Modell fehl, fliegt an der Stelle eben nichts — kein Fallback nötig
        FOODS.forEach((name, f) =>
            loader.load(`/models/food/${name}.glb`, ({ scene: model }) => {
                if (disposed) return;
                const food = normalize(model);
                flyers.forEach(({ m }, i) => {
                    if (i % FOODS.length === f) m.add(i < FOODS.length ? food : food.clone());
                });
                if (reduced) frame(2.2);
            }),
        );

        const pointer = { x: 0, y: 0 };
        const onMove = (e: PointerEvent) => {
            pointer.x = (e.clientX / innerWidth) * 2 - 1;
            pointer.y = (e.clientY / innerHeight) * 2 - 1;
        };
        addEventListener('pointermove', onMove, { passive: true });

        const resize = () => {
            const { width, height } = el.getBoundingClientRect();
            renderer.setSize(width, height, false);
            camera.aspect = width / height;
            // Schmal (Mobil): weiter weg, damit Handy + Karte reinpassen
            camera.position.z = width / height < 1 ? 11 : 6.2;
            camera.updateProjectionMatrix();
        };
        const ro = new ResizeObserver(resize);
        ro.observe(el);
        resize();

        const clock = new THREE.Clock();
        const frame = (t: number) => {
            flyers.forEach(({ m, curve, spin, offset }) => {
                const p = (t * 0.12 + offset) % 1;
                curve.getPoint(p, m.position);
                // aus dem Screen herauswachsen, an der Karte schrumpfen
                m.scale.setScalar(Math.min(1, p * 8, (1 - p) * 5));
                m.rotation.set(spin.x * t, spin.y * t, spin.z * t);
            });
            phone.position.y = Math.sin(t * 0.8) * 0.06;
            card.position.y = -0.05 + Math.sin(t * 0.8 + 1.4) * 0.06;
            rig.rotation.y += (pointer.x * 0.18 - rig.rotation.y) * 0.05;
            rig.rotation.x += (pointer.y * 0.08 - rig.rotation.x) * 0.05;
            renderer.render(scene, camera);
        };

        // Nur animieren, solange sichtbar; reduzierte Bewegung → ein Standbild
        let raf = 0;
        const loop = () => {
            frame(clock.getElapsedTime());
            raf = requestAnimationFrame(loop);
        };
        const io = new IntersectionObserver(([entry]) => {
            cancelAnimationFrame(raf);
            if (entry.isIntersecting && !reduced) loop();
        });
        if (reduced) frame(2.2);
        else io.observe(el);
        // Fonts für die Canvas-Texturen kommen evtl. erst nach dem ersten Zeichnen
        document.fonts.ready.then(() => {
            for (const [mesh, make] of [[screen, screenTexture], [cardFace, cardTexture]] as const) {
                const m = mesh.material as THREE.MeshBasicMaterial;
                m.map?.dispose();
                m.map = make(C);
            }
            if (reduced) frame(2.2);
        });

        return () => {
            disposed = true;
            cancelAnimationFrame(raf);
            io.disconnect();
            ro.disconnect();
            removeEventListener('pointermove', onMove);
            scene.traverse((o) => {
                if (o instanceof THREE.Mesh) {
                    o.geometry.dispose();
                    const m = o.material as THREE.MeshStandardMaterial;
                    m.map?.dispose();
                    m.dispose();
                }
            });
            renderer.dispose();
            renderer.domElement.remove();
        };
    }, []);

    return <div ref={host} aria-hidden className="size-full [&>canvas]:size-full" />;
};

export default HeroScene;
