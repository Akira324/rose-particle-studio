import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  buildGlyphAtlas,
  buildPhraseAtlas,
  createGlyphInstancedMesh,
  createPhraseMesh,
  createTypographicRoseData,
  raycastAnimatedPhrases,
} from './roseBuilder.js';
import './style.css';

const clamp01 = (v) => Math.max(0, Math.min(1, v));

function RoseScene({ selectedId, customText, onPhraseSelect, onProgress, onCountsReady }) {
  const host = useRef(null);
  const selectPhraseRef = useRef(onPhraseSelect);
  const progressRef = useRef(onProgress);
  const countsRef = useRef(onCountsReady);
  const phraseMatRef = useRef(null);
  const glyphMatRef = useRef(null);
  const glyphAtlasRef = useRef(null);
  const phraseMeshRef = useRef(null);
  const replayAnimationRef = useRef(null);

  useEffect(() => { selectPhraseRef.current = onPhraseSelect; }, [onPhraseSelect]);
  useEffect(() => { progressRef.current = onProgress; }, [onProgress]);
  useEffect(() => { countsRef.current = onCountsReady; }, [onCountsReady]);

  useEffect(() => {
    if (phraseMatRef.current) {
      phraseMatRef.current.uniforms.uSelectedId.value = selectedId ?? -1;
    }
    if (glyphMatRef.current) {
      glyphMatRef.current.uniforms.uDimFactor.value = selectedId != null && selectedId >= 0 ? 0.84 : 1.0;
    }
  }, [selectedId]);

  useEffect(() => {
    const el = host.current;
    if (!el) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, el.clientWidth / el.clientHeight, 0.1, 100);
    // Start with the original hero view; OrbitControls lets visitors inspect every side.
    const initialCameraPosition = new THREE.Vector3(0, 0.34, 6.7);
    const initialCameraTarget = new THREE.Vector3(0, -0.18, 0);
    camera.position.copy(initialCameraPosition);
    camera.lookAt(initialCameraTarget);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(el.clientWidth, el.clientHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    el.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(initialCameraTarget);
    controls.enableDamping = true;
    controls.dampingFactor = 0.065;
    controls.enablePan = false;
    controls.enableZoom = true;
    controls.zoomSpeed = 0.72;
    controls.minDistance = 3.35;
    controls.maxDistance = 10.5;
    controls.minPolarAngle = 0.08;
    controls.maxPolarAngle = Math.PI - 0.08;
    controls.rotateSpeed = 0.58;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.42;
    controls.saveState();

    let autoRotateTimer = 0;
    const pauseAutoRotate = () => {
      controls.autoRotate = false;
      window.clearTimeout(autoRotateTimer);
    };
    const resumeAutoRotate = () => {
      window.clearTimeout(autoRotateTimer);
      autoRotateTimer = window.setTimeout(() => {
        controls.autoRotate = true;
      }, 4000);
    };
    controls.addEventListener('start', pauseAutoRotate);
    controls.addEventListener('end', resumeAutoRotate);

    const maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const glyphAtlas = buildGlyphAtlas(maxAnisotropy);
    const phraseAtlas = buildPhraseAtlas(maxAnisotropy);
    glyphAtlasRef.current = glyphAtlas;

    const roseData = createTypographicRoseData(glyphAtlas, phraseAtlas);
    countsRef.current?.({
      glyphs: roseData.glyphs.length,
      phrases: roseData.phrases.length,
    });

    const roseGroup = new THREE.Group();
    scene.add(roseGroup);

    const glyphMeshObj = createGlyphInstancedMesh(roseData.glyphs, glyphAtlas);
    const phraseMeshObj = createPhraseMesh(roseData.phrases, phraseAtlas);
    phraseMeshRef.current = phraseMeshObj;
    phraseMatRef.current = phraseMeshObj.material;
    glyphMatRef.current = glyphMeshObj.material;

    roseGroup.add(glyphMeshObj.mesh);
    roseGroup.add(phraseMeshObj.mesh);

    let disposed = false;
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (!disposed) {
          glyphAtlas.redraw();
          phraseAtlas.redraw();
        }
      });
    }

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const animState = { budGather: 0, stemGrow: 0, leafGrow: 0, bloom: 0 };

    let pointerDown = false;
    let downX = 0;
    let downY = 0;
    let dragDistance = 0;

    const updatePointerNdc = (clientX, clientY) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onDown = (e) => {
      pointerDown = true;
      downX = e.clientX;
      downY = e.clientY;
      dragDistance = 0;
    };

    const onMove = (e) => {
      if (pointerDown) {
        dragDistance = Math.max(
          dragDistance,
          Math.hypot(e.clientX - downX, e.clientY - downY)
        );
        return;
      }

      updatePointerNdc(e.clientX, e.clientY);
      raycaster.setFromCamera(pointer, camera);
      const hit = phraseMeshObj.mesh.visible ? raycastAnimatedPhrases(raycaster.ray, roseGroup, phraseMeshObj, animState) : null;
      phraseMeshObj.material.uniforms.uHoveredId.value = hit ? hit.id : -1;
      el.style.cursor = hit ? 'pointer' : 'grab';
    };

    const onUp = (e) => {
      if (!pointerDown) return;
      pointerDown = false;
      if (dragDistance <= 6) {
        updatePointerNdc(e.clientX, e.clientY);
        raycaster.setFromCamera(pointer, camera);
        const hit = phraseMeshObj.mesh.visible ? raycastAnimatedPhrases(raycaster.ray, roseGroup, phraseMeshObj, animState) : null;
        if (hit) {
          selectPhraseRef.current?.({ id: hit.id, ...hit.phrase });
        } else {
          selectPhraseRef.current?.(null);
        }
      }
    };

    const onCancel = () => {
      pointerDown = false;
    };

    const onLeave = () => {
      phraseMeshObj.material.uniforms.uHoveredId.value = -1;
    };

    const onDoubleClick = (e) => {
      e.preventDefault();
      controls.reset();
      pauseAutoRotate();
      resumeAutoRotate();
    };

    renderer.domElement.addEventListener('pointerdown', onDown);
    renderer.domElement.addEventListener('pointermove', onMove);
    renderer.domElement.addEventListener('pointerup', onUp);
    renderer.domElement.addEventListener('pointercancel', onCancel);
    renderer.domElement.addEventListener('pointerleave', onLeave);
    renderer.domElement.addEventListener('dblclick', onDoubleClick);

    const clock = new THREE.Clock();
    let animationStartTime = 0;
    replayAnimationRef.current = () => {
      // Restart the complete formation sequence without rebuilding the scene
      // or disturbing the visitor's current camera position.
      animationStartTime = clock.getElapsedTime();
      lastStage = '';
    };
    let raf = 0;
    let lastStage = '';

    const animate = () => {
      raf = requestAnimationFrame(animate);
      const t = Math.max(0, clock.getElapsedTime() - animationStartTime);

      // Formation sequence: pink bud -> green stem -> two leaves -> layered unfolding petals
      const budGather = clamp01(t / 1.85);
      const stemGrow = clamp01((t - 1.75) / 2.05);
      const leafGrow = clamp01((t - 3.35) / 1.8);
      const bloom = clamp01((t - 4.65) / 5.5);

      animState.budGather = budGather;
      animState.stemGrow = stemGrow;
      animState.leafGrow = leafGrow;
      animState.bloom = bloom;

      for (const mat of [glyphMeshObj.material, phraseMeshObj.material]) {
        mat.uniforms.uTime.value = t;
        mat.uniforms.uBudGather.value = budGather;
        mat.uniforms.uStemGrow.value = stemGrow;
        mat.uniforms.uLeafGrow.value = leafGrow;
        mat.uniforms.uBloom.value = bloom;
      }

      controls.update();
      roseGroup.position.y = Math.sin(t * 0.35) * 0.016;

      const stage =
        t < 1.85
          ? 'GATHERING THE PINK BUD'
          : t < 3.8
          ? 'CONSTRUCTING THE STEM'
          : t < 5.15
          ? 'EMERGING THE LEAVES'
          : t < 10.15
          ? 'UNFOLDING TYPED PETALS'
          : 'THE ROSE / DRAG TO ORBIT · SCROLL TO ZOOM · CLICK WORDS';
      if (stage !== lastStage) {
        lastStage = stage;
        progressRef.current?.(stage);
      }

      renderer.render(scene, camera);
    };
    animate();

    const resize = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (!w || !h) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(el);

    return () => {
      disposed = true;
      replayAnimationRef.current = null;
      cancelAnimationFrame(raf);
      observer.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onDown);
      renderer.domElement.removeEventListener('pointermove', onMove);
      renderer.domElement.removeEventListener('pointerup', onUp);
      renderer.domElement.removeEventListener('pointercancel', onCancel);
      renderer.domElement.removeEventListener('pointerleave', onLeave);
      renderer.domElement.removeEventListener('dblclick', onDoubleClick);
      controls.removeEventListener('start', pauseAutoRotate);
      controls.removeEventListener('end', resumeAutoRotate);
      window.clearTimeout(autoRotateTimer);
      controls.dispose();
      glyphMeshObj.geometry.dispose();
      glyphMeshObj.material.dispose();
      phraseMeshObj.geometry.dispose();
      phraseMeshObj.material.dispose();
      glyphAtlas.texture.dispose();
      phraseAtlas.texture.dispose();
      renderer.dispose();
      if (el.contains(renderer.domElement)) el.removeChild(renderer.domElement);
    };
  }, []);

  useEffect(() => {
    const atlas = glyphAtlasRef.current;
    const phraseMesh = phraseMeshRef.current;
    if (!atlas || !phraseMesh) return;
    if (customText) {
      atlas.setCustomText(customText);
      phraseMesh.mesh.visible = false;
      selectPhraseRef.current?.(null);
    } else {
      atlas.redraw();
      phraseMesh.mesh.visible = true;
    }
    // Every Bloom / Original Bloom action replays the full rose formation.
    replayAnimationRef.current?.();
  }, [customText]);

  return (
    <div
      className="scene"
      ref={host}
      aria-label="Interactive typographic rose. Drag to orbit horizontally and vertically, scroll or pinch to zoom, double-click to reset, and click an expression to view its language and meaning."
    />
  );
}

function App() {
  const [selected, setSelected] = useState(null);
  const [progress, setProgress] = useState('GATHERING THE PINK BUD');
  const [counts, setCounts] = useState({ glyphs: 0, phrases: 0 });
  const [wordInput, setWordInput] = useState('');
  const [customText, setCustomText] = useState('');
  const closeCard = () => setSelected(null);

  const totalCountLabel =
    counts.glyphs > 0
      ? `${((counts.glyphs + counts.phrases) / 1000).toFixed(1)}K GLYPHS & WORDS`
      : 'TYPOGRAPHIC SCULPTURE';

  return (
    <main className="app">
      <section className="hero">
        <div className="eyebrow">A UNIVERSAL LANGUAGE</div>
        <h1>
          Love, in every
          <br />
          <i>language.</i>
        </h1>
        <p className="sub">A rose made of a thousand little ways to say it.</p>
      </section>
      <section className="stage">
        <RoseScene
          selectedId={selected ? selected.id : -1}
          customText={customText}
          onPhraseSelect={setSelected}
          onProgress={setProgress}
          onCountsReady={setCounts}
        />
        <div className="stage-label">01 — THE ROSE / INTERACTIVE STUDY</div>
        <div className="side-note">
          DRAG TO ORBIT · SCROLL TO ZOOM
          <br />
          ✳︎ {totalCountLabel}
        </div>
        {selected && (
          <div className="phrase-card" role="dialog" aria-live="polite">
            <button className="card-close" onClick={closeCard} aria-label="Close phrase details">
              ×
            </button>
            <div className="card-kicker">A WAY TO SAY IT</div>
            <div className="card-phrase">{selected.text}</div>
            <div className="card-language">{selected.language}</div>
            <div className="card-divider" />
            <div className="card-meaning-label">MEANING</div>
            <div className="card-meaning">{selected.meaning}</div>
          </div>
        )}
      </section>
      <section className="bloom-controls" aria-label="Create a custom typographic rose">
        <div className="bloom-copy">
          <div className="bloom-kicker">MAKE IT YOURS</div>
          <div className="bloom-title">What should <i>bloom?</i></div>
          <p>Turn a word or short phrase into the lettering of the rose.</p>
        </div>
        <form className="bloom-form" onSubmit={(event) => {
          event.preventDefault();
          const next = wordInput.trim().replace(/\s+/g, ' ');
          if (next) {
            setCustomText(Array.from(next).slice(0, 28).join(''));
            setSelected(null);
          }
        }}>
          <label className="sr-only" htmlFor="bloom-word">Word or phrase</label>
          <input
            id="bloom-word"
            value={wordInput}
            onChange={(event) => setWordInput(event.target.value.slice(0, 28))}
            maxLength={28}
            placeholder="Type a word…"
            autoComplete="off"
          />
          <button type="submit" className="bloom-button" disabled={!wordInput.trim()}>BLOOM ↗</button>
          {customText && <button type="button" className="original-button" onClick={() => { setCustomText(''); setWordInput(''); setSelected(null); }}>ORIGINAL BLOOM</button>}
        </form>
      </section>
      <section className="footer">
        <div>
          <div className="quote">{customText ? `“${customText}”` : "I love you"}</div>
          <div className="languages">{customText ? "A little word, turned into a flower." : "Je t’aime · Te amo · 愛してる · Ti amo · 사랑해"}</div>
        </div>
        <div className="footer-hint">{progress}</div>
      </section>
      <div className="bottomline">
        <span>ROSE / 001</span>
        <span>DRAG TO ORBIT · SCROLL TO ZOOM · DOUBLE-CLICK TO RESET</span>
        <span>MADE OF WORDS & FEELING</span>
      </div>
    </main>
  );
}

createRoot(document.getElementById('root')).render(<App />);
