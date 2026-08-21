window.addEventListener('DOMContentLoaded', () => {
    gsap.registerPlugin(ScrollTrigger);

    const canvas = document.querySelector('#experience');
    const scene = new THREE.Scene();
    
    // Default green atmospheric fog for outer space / bottle section
    const defaultFog = new THREE.FogExp2(0x041410, 0.012);
    scene.fog = defaultFog;

    // Blue underwater fog for the realistic ocean dive
    const oceanFog = new THREE.FogExp2(0x0a4a66, 0.028);
    const defaultFogColor = defaultFog.color.clone();
    const oceanFogColor = oceanFog.color.clone();
    const defaultHemiColor = new THREE.Color(0x6ee7b7);
    const oceanHemiColor = new THREE.Color(0x9fd0ef);
    const defaultSunColor = new THREE.Color(0xffffff);
    const oceanSunColor = new THREE.Color(0xcfe8ff);
    let oceanBlend = 0;
    let oceanBlendTarget = 0;

    const camera = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, 0.1, 200);
    camera.position.z = 8.5;

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(innerWidth, innerHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;

    // --- HOVER TRANSLATION TOOLTIP ---
    // Some 3D objects (bottle label, soda can, plastic bag) have English words
    // painted onto their textures. Hovering the mouse over them shows the
    // Portuguese translation in a floating tooltip.
    const translationRaycaster = new THREE.Raycaster();
    const translationPointer = new THREE.Vector2();
    const tooltipEl = document.querySelector('#word-tooltip');

    function isEffectivelyVisible(object) {
        let node = object;
        while (node) {
            if (node.visible === false) return false;
            node = node.parent;
        }
        return true;
    }

    function onPointerMoveForTranslation(event) {
        if (!tooltipEl) return;
        translationPointer.x = (event.clientX / innerWidth) * 2 - 1;
        translationPointer.y = -(event.clientY / innerHeight) * 2 + 1;
        translationRaycaster.setFromCamera(translationPointer, camera);
        const hits = translationRaycaster.intersectObjects(scene.children, true);

        let translation = null;
        for (const hit of hits) {
            const obj = hit.object;
            if (obj.userData && obj.userData.translation && isEffectivelyVisible(obj)) {
                translation = obj.userData.translation;
                break;
            }
        }

        if (translation) {
            tooltipEl.innerHTML =
                `<span class="word-tooltip-en">${translation.en}</span>` +
                `<span class="word-tooltip-arrow">→</span>${translation.pt}`;
            tooltipEl.style.transform = `translate(${event.clientX + 16}px, ${event.clientY + 16}px)`;
            tooltipEl.classList.add('is-visible');
        } else {
            tooltipEl.classList.remove('is-visible');
        }
    }
    window.addEventListener('mousemove', onPointerMoveForTranslation);

    // --- PROCEDURAL TEXTURE GENERATORS ---

    // 1. Earth Texture Generator
    function generateEarthTexture() {
        const c = document.createElement('canvas');
        c.width = 2048; c.height = 1024;
        const ctx = c.getContext('2d');
        
        const oceanGrad = ctx.createLinearGradient(0, 0, 0, c.height);
        oceanGrad.addColorStop(0, '#04162e');
        oceanGrad.addColorStop(0.5, '#0b2d59');
        oceanGrad.addColorStop(1, '#04162e');
        ctx.fillStyle = oceanGrad;
        ctx.fillRect(0, 0, c.width, c.height);

        ctx.fillStyle = '#1e5e3a';
        for (let i = 0; i < 350; i++) {
            const x = Math.random() * c.width;
            const y = (Math.random() * 0.7 + 0.15) * c.height;
            const r = Math.random() * 90 + 30;
            ctx.beginPath();
            ctx.arc(x, y, r, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.fillStyle = '#2d8a54';
        for (let i = 0; i < 200; i++) {
            const x = Math.random() * c.width;
            const y = (Math.random() * 0.6 + 0.2) * c.height;
            const r = Math.random() * 50 + 15;
            ctx.beginPath();
            ctx.arc(x, y, r, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.fillStyle = '#e2f1f8';
        ctx.beginPath();
        ctx.ellipse(c.width / 2, 40, c.width / 2, 45, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(c.width / 2, c.height - 40, c.width / 2, 45, 0, 0, Math.PI * 2);
        ctx.fill();

        return new THREE.CanvasTexture(c);
    }

    // 2. Earth Cloud Texture Generator
    function generateCloudTexture() {
        const c = document.createElement('canvas');
        c.width = 1024; c.height = 512;
        const ctx = c.getContext('2d');
        ctx.fillStyle = 'rgba(0,0,0,0)';
        ctx.fillRect(0, 0, c.width, c.height);

        ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
        for (let i = 0; i < 180; i++) {
            const x = Math.random() * c.width;
            const y = (Math.random() * 0.8 + 0.1) * c.height;
            const rx = Math.random() * 120 + 40;
            const ry = Math.random() * 35 + 15;
            ctx.beginPath();
            ctx.ellipse(x, y, rx, ry, Math.random() * Math.PI, 0, Math.PI * 2);
            ctx.fill();
        }
        return new THREE.CanvasTexture(c);
    }

    // 3. Recycling Symbol Texture Generator
    function generateRecycleSymbolTexture() {
        const c = document.createElement('canvas');
        c.width = 512; c.height = 512;
        const ctx = c.getContext('2d');
        ctx.fillStyle = '#146b45';
        ctx.fillRect(0, 0, c.width, c.height);

        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 18;
        ctx.lineCap = 'round';

        ctx.save();
        ctx.translate(256, 256);
        ctx.font = 'bold 320px "Segoe UI Symbol", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('♻', 0, 10);
        ctx.restore();

        const tex = new THREE.CanvasTexture(c);
        tex.anisotropy = 8;
        return tex;
    }

    // 4. PET Bottle Label Texture Generator
    function generatePetLabelTexture() {
        const c = document.createElement('canvas');
        c.width = 1024; c.height = 256;
        const ctx = c.getContext('2d');

        const grad = ctx.createLinearGradient(0, 0, c.width, 0);
        grad.addColorStop(0, '#064e3b');
        grad.addColorStop(0.3, '#047857');
        grad.addColorStop(0.5, '#10b981');
        grad.addColorStop(0.7, '#047857');
        grad.addColorStop(1, '#064e3b');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, c.width, c.height);

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
        ctx.lineWidth = 4;
        ctx.strokeRect(10, 10, c.width - 20, c.height - 20);

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 42px "Outfit", sans-serif';
        ctx.fillText('ECO WATER • 100% RECICLÁVEL', 80, 110);

        ctx.font = '22px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = '#a7f3d0';
        ctx.fillText('Garrafa PET • Cuide do nosso planeta ♻', 80, 165);

        ctx.fillStyle = '#ffffff';
        for (let x = 820; x < 970; x += Math.floor(Math.random() * 8) + 4) {
            ctx.fillRect(x, 70, Math.random() * 4 + 2, 110);
        }

        const tex = new THREE.CanvasTexture(c);
        tex.wrapS = THREE.RepeatWrapping;
        tex.repeat.set(1, 1);
        return tex;
    }

    // 5. Soda Can Label Texture (nicer, vivid with metallic sheen + light grime)
    function generateSodaCanTexture() {
        const c = document.createElement('canvas');
        c.width = 512; c.height = 512;
        const ctx = c.getContext('2d');

        const g = ctx.createLinearGradient(0, 0, c.width, 0);
        g.addColorStop(0, '#dc2626');
        g.addColorStop(0.25, '#f87171');
        g.addColorStop(0.5, '#ef4444');
        g.addColorStop(0.75, '#f87171');
        g.addColorStop(1, '#991b1b');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, c.width, c.height);

        // Vertical metallic sheen highlights
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        ctx.fillRect(120, 0, 90, 512);
        ctx.fillStyle = 'rgba(0,0,0,0.12)';
        ctx.fillRect(330, 0, 70, 512);

        // White swoosh wave
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(0, 200);
        ctx.quadraticCurveTo(256, 350, 512, 180);
        ctx.lineTo(512, 280);
        ctx.quadraticCurveTo(256, 420, 0, 280);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 64px "Outfit", sans-serif';
        ctx.fillText('SODA', 140, 160);
        ctx.font = 'bold 26px "Outfit", sans-serif';
        ctx.fillText('REFRIGERANTE', 120, 380);

        // Light realistic wear (scratches + a few rust spots, not excessive)
        ctx.strokeStyle = 'rgba(255,255,255,0.35)';
        ctx.lineWidth = 2;
        for (let i = 0; i < 14; i++) {
            ctx.beginPath();
            ctx.moveTo(Math.random() * c.width, Math.random() * c.height);
            ctx.lineTo(Math.random() * c.width, Math.random() * c.height);
            ctx.stroke();
        }
        for (let i = 0; i < 16; i++) {
            const rx = Math.random() * c.width;
            const ry = Math.random() * c.height;
            const r = Math.random() * 8 + 3;
            const rg = ctx.createRadialGradient(rx, ry, 0, rx, ry, r);
            rg.addColorStop(0, `rgba(${140 + Math.floor(Math.random() * 40)}, ${90 + Math.floor(Math.random() * 30)}, 30, ${0.25 + Math.random() * 0.3})`);
            rg.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = rg;
            ctx.beginPath();
            ctx.arc(rx, ry, r, 0, Math.PI * 2);
            ctx.fill();
        }

        return new THREE.CanvasTexture(c);
    }

    // 6. Plastic Bag Wrinkle Texture (nicer, shaded, transluscent)
    function generatePlasticBagTexture() {
        const c = document.createElement('canvas');
        c.width = 512; c.height = 512;
        const ctx = c.getContext('2d');

        // Soft white bag with subtle gradient shading
        const g = ctx.createLinearGradient(0, 0, 512, 512);
        g.addColorStop(0, 'rgba(248, 252, 250, 0.9)');
        g.addColorStop(0.5, 'rgba(226, 240, 234, 0.75)');
        g.addColorStop(1, 'rgba(200, 228, 216, 0.7)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 512, 512);

        // Soft wrinkle highlights & shadows
        for (let i = 0; i < 30; i++) {
            ctx.strokeStyle = `rgba(13, 148, 136, ${0.12 + Math.random() * 0.2})`;
            ctx.lineWidth = Math.random() * 4 + 1;
            ctx.beginPath();
            ctx.moveTo(Math.random() * c.width, Math.random() * c.height);
            ctx.quadraticCurveTo(
                Math.random() * c.width, Math.random() * c.height,
                Math.random() * c.width, Math.random() * c.height
            );
            ctx.stroke();
        }
        for (let i = 0; i < 16; i++) {
            ctx.strokeStyle = `rgba(255, 255, 255, ${0.2 + Math.random() * 0.3})`;
            ctx.lineWidth = Math.random() * 3 + 1;
            ctx.beginPath();
            ctx.moveTo(Math.random() * c.width, Math.random() * c.height);
            ctx.lineTo(Math.random() * c.width, Math.random() * c.height);
            ctx.stroke();
        }

        // Store logo print
        ctx.fillStyle = 'rgba(15, 118, 110, 0.55)';
        ctx.font = 'bold 42px sans-serif';
        ctx.fillText('ECO MARKET', 140, 240);
        ctx.strokeStyle = 'rgba(15, 118, 110, 0.4)';
        ctx.lineWidth = 3;
        ctx.strokeRect(110, 180, 292, 120);

        return new THREE.CanvasTexture(c);
    }

    // 7. Landscape images (Clean vs Dirty) procedural backups
    function createLandscapeTextures() {
        const cleanCanvas = document.createElement('canvas');
        cleanCanvas.width = 1200; cleanCanvas.height = 700;
        const cCtx = cleanCanvas.getContext('2d');
        const g1 = cCtx.createLinearGradient(0, 0, 0, 700);
        g1.addColorStop(0, '#134e4a'); g1.addColorStop(0.6, '#047857'); g1.addColorStop(1, '#064e3b');
        cCtx.fillStyle = g1; cCtx.fillRect(0, 0, 1200, 700);
        cCtx.fillStyle = '#fef08a'; cCtx.beginPath(); cCtx.arc(900, 180, 90, 0, Math.PI*2); cCtx.fill();
        cCtx.fillStyle = '#10b981';
        for (let i = 0; i < 80; i++) {
            const x = Math.random() * 1200;
            const y = 350 + Math.random() * 300;
            cCtx.beginPath(); cCtx.moveTo(x, y-60); cCtx.lineTo(x-40, y+40); cCtx.lineTo(x+40, y+40); cCtx.closePath(); cCtx.fill();
        }

        const dirtyCanvas = document.createElement('canvas');
        dirtyCanvas.width = 1200; dirtyCanvas.height = 700;
        const dCtx = dirtyCanvas.getContext('2d');
        const g2 = dCtx.createLinearGradient(0, 0, 0, 700);
        g2.addColorStop(0, '#292524'); g2.addColorStop(0.6, '#44403c'); g2.addColorStop(1, '#1c1917');
        dCtx.fillStyle = g2; dCtx.fillRect(0, 0, 1200, 700);
        dCtx.fillStyle = '#78716c'; dCtx.beginPath(); dCtx.arc(900, 180, 90, 0, Math.PI*2); dCtx.fill();
        dCtx.fillStyle = '#ef4444';
        for (let i = 0; i < 90; i++) {
            const x = Math.random() * 1200;
            const y = 300 + Math.random() * 350;
            dCtx.fillStyle = ['#dc2626', '#ca8a04', '#71717a', '#94a3b8'][i % 4];
            dCtx.fillRect(x, y, Math.random() * 40 + 15, Math.random() * 25 + 10);
        }

        const cleanEl = document.querySelector('.landscape-clean');
        const dirtyEl = document.querySelector('.landscape-dirty');
        if (cleanEl) cleanEl.style.backgroundImage = `url(${cleanCanvas.toDataURL()})`;
        if (dirtyEl) dirtyEl.style.backgroundImage = `url(${dirtyCanvas.toDataURL()})`;
    }
    // As paisagens usam fotografias reais definidas no CSS, sem ilustrações genéricas.

    // --- SCENE LIGHTING ---
    const ambientLight = new THREE.AmbientLight(0x13382c, 1.8);
    scene.add(ambientLight);

    const hemiLight = new THREE.HemisphereLight(0x6ee7b7, 0x052e16, 2.2);
    scene.add(hemiLight);

    const mainSunLight = new THREE.DirectionalLight(0xffffff, 3.5);
    mainSunLight.position.set(6, 8, 7);
    scene.add(mainSunLight);

    const emeraldRimLight = new THREE.PointLight(0x34d399, 4.5, 25);
    emeraldRimLight.position.set(-8, 3, -4);
    scene.add(emeraldRimLight);

    // --- SOFT OCEAN LIGHTING (ativada durante o mergulho) ---
    const oceanLights = new THREE.Group();
    const oceanAmbientLight = new THREE.AmbientLight(0x9cc4e0, 0.8);
    const oceanSunLight = new THREE.DirectionalLight(0xcfe6ff, 1.5);
    oceanSunLight.position.set(0, 12, -6);
    const oceanFillLight = new THREE.DirectionalLight(0x2b6e9e, 0.6);
    oceanFillLight.position.set(-5, -3, 4);
    oceanLights.add(oceanAmbientLight, oceanSunLight, oceanFillLight);
    oceanLights.visible = false;
    scene.add(oceanLights);

    // Blend the atmosphere continuously instead of swapping it when a section
    // crosses the viewport. This keeps the passage into and out of the ocean calm.
    function updateAtmosphere() {
        oceanBlend += (oceanBlendTarget - oceanBlend) * 0.045;
        defaultFog.color.lerpColors(defaultFogColor, oceanFogColor, oceanBlend);
        defaultFog.density = THREE.MathUtils.lerp(0.012, 0.028, oceanBlend);
        oceanLights.visible = oceanBlend > 0.015;
        oceanAmbientLight.intensity = 0.8 * oceanBlend;
        oceanSunLight.intensity = 1.5 * oceanBlend;
        oceanFillLight.intensity = 0.6 * oceanBlend;
        ambientLight.intensity = THREE.MathUtils.lerp(1.8, 0.5, oceanBlend);
        hemiLight.intensity = THREE.MathUtils.lerp(2.2, 0.9, oceanBlend);
        hemiLight.color.lerpColors(defaultHemiColor, oceanHemiColor, oceanBlend);
        mainSunLight.intensity = THREE.MathUtils.lerp(3.5, 1.6, oceanBlend);
        mainSunLight.color.lerpColors(defaultSunColor, oceanSunColor, oceanBlend);
        emeraldRimLight.intensity = THREE.MathUtils.lerp(4.5, 1.2, oceanBlend);
    }

    // --- STUNNING UNIVERSE / SPACE BACKGROUND ---
    function createStunningUniverse() {
        const universeGroup = new THREE.Group();

        const starCount = 4000;
        const starGeometry = new THREE.BufferGeometry();
        const positions = new Float32Array(starCount * 3);
        const colors = new Float32Array(starCount * 3);

        const colorOptions = [
            new THREE.Color(0xffffff),
            new THREE.Color(0xa7f3d0),
            new THREE.Color(0x93c5fd),
            new THREE.Color(0xfef08a),
            new THREE.Color(0xc084fc)
        ];

        for (let i = 0; i < starCount; i++) {
            const u = Math.random();
            const v = Math.random();
            const theta = u * 2.0 * Math.PI;
            const phi = Math.acos(2.0 * v - 1.0);
            const r = 50 + Math.random() * 80;

            positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
            positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
            positions[i * 3 + 2] = r * Math.cos(phi);

            const col = colorOptions[Math.floor(Math.random() * colorOptions.length)];
            colors[i * 3] = col.r;
            colors[i * 3 + 1] = col.g;
            colors[i * 3 + 2] = col.b;
        }

        starGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        starGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

        const starCanvas = document.createElement('canvas');
        starCanvas.width = 64; starCanvas.height = 64;
        const sCtx = starCanvas.getContext('2d');
        const sGrad = sCtx.createRadialGradient(32, 32, 0, 32, 32, 32);
        sGrad.addColorStop(0, 'rgba(255,255,255,1)');
        sGrad.addColorStop(0.3, 'rgba(255,255,255,0.8)');
        sGrad.addColorStop(0.6, 'rgba(52,211,153,0.3)');
        sGrad.addColorStop(1, 'rgba(0,0,0,0)');
        sCtx.fillStyle = sGrad;
        sCtx.fillRect(0, 0, 64, 64);
        const starTexture = new THREE.CanvasTexture(starCanvas);

        const starMaterial = new THREE.PointsMaterial({
            size: 1.6,
            map: starTexture,
            vertexColors: true,
            transparent: true,
            opacity: 0.9,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        });

        const starField = new THREE.Points(starGeometry, starMaterial);
        universeGroup.add(starField);

        function createNebulaCloud(colorHex, size, posX, posY, posZ) {
            const canvas = document.createElement('canvas');
            canvas.width = 512; canvas.height = 512;
            const ctx = canvas.getContext('2d');

            const grad = ctx.createRadialGradient(256, 256, 10, 256, 256, 250);
            const c = new THREE.Color(colorHex);
            grad.addColorStop(0, `rgba(${Math.floor(c.r*255)}, ${Math.floor(c.g*255)}, ${Math.floor(c.b*255)}, 0.45)`);
            grad.addColorStop(0.4, `rgba(${Math.floor(c.r*255)}, ${Math.floor(c.g*255)}, ${Math.floor(c.b*255)}, 0.18)`);
            grad.addColorStop(1, 'rgba(0,0,0,0)');

            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, 512, 512);

            const tex = new THREE.CanvasTexture(canvas);
            const mat = new THREE.SpriteMaterial({
                map: tex,
                transparent: true,
                blending: THREE.AdditiveBlending,
                opacity: 0.75,
                depthWrite: false
            });
            const sprite = new THREE.Sprite(mat);
            sprite.scale.set(size, size, 1);
            sprite.position.set(posX, posY, posZ);
            return sprite;
        }

        universeGroup.add(createNebulaCloud(0x059669, 70, -10, 5, -45));
        universeGroup.add(createNebulaCloud(0x0284c7, 65, 15, -8, -50));
        universeGroup.add(createNebulaCloud(0x7c3aed, 80, 0, 12, -60));

        return { group: universeGroup, starField };
    }

    const universe = createStunningUniverse();
    scene.add(universe.group);

    // --- PLANET EARTH & ATMOSPHERE ---
    const textureLoader = new THREE.TextureLoader();
    const earthMap = textureLoader.load('static/assets/earth_day.jpg');
    const nightMap = textureLoader.load('static/assets/earth_night.jpg');
    const cloudMap = textureLoader.load('static/assets/earth_clouds.jpg');
    earthMap.colorSpace = THREE.SRGBColorSpace;
    nightMap.colorSpace = THREE.SRGBColorSpace;
    cloudMap.colorSpace = THREE.SRGBColorSpace;

    const earth = new THREE.Mesh(
        new THREE.SphereGeometry(2.1, 64, 64),
        new THREE.MeshStandardMaterial({ map: earthMap, emissiveMap: nightMap, emissive: 0x1d3554, emissiveIntensity: 0.3, roughness: 0.78, metalness: 0.0 })
    );
    const clouds = new THREE.Mesh(
        new THREE.SphereGeometry(2.14, 64, 64),
        new THREE.MeshPhongMaterial({ map: cloudMap, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    const atmosphereGlow = new THREE.Mesh(
        new THREE.SphereGeometry(2.26, 64, 64),
        new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.22, side: THREE.BackSide, blending: THREE.AdditiveBlending })
    );

    const planet = new THREE.Group();
    planet.add(earth, clouds, atmosphereGlow);
    scene.add(planet);

    // --- 3D GARRAFA PET COMUM ---
    function createPetBottle() {
        const bottleGroup = new THREE.Group();
        const points = [
            new THREE.Vector2(0.0, -1.65), new THREE.Vector2(0.38, -1.65),
            new THREE.Vector2(0.48, -1.55), new THREE.Vector2(0.46, -1.45),
            new THREE.Vector2(0.52, -1.35), new THREE.Vector2(0.50, -1.25),
            new THREE.Vector2(0.52, -1.15), new THREE.Vector2(0.50, -1.05),
            new THREE.Vector2(0.53, -0.90), new THREE.Vector2(0.53, 0.45),
            new THREE.Vector2(0.51, 0.55), new THREE.Vector2(0.53, 0.70),
            new THREE.Vector2(0.48, 0.90), new THREE.Vector2(0.32, 1.25),
            new THREE.Vector2(0.24, 1.45), new THREE.Vector2(0.21, 1.48),
            new THREE.Vector2(0.23, 1.55), new THREE.Vector2(0.21, 1.58),
            new THREE.Vector2(0.23, 1.65), new THREE.Vector2(0.20, 1.70)
        ];

        const petMaterial = new THREE.MeshPhysicalMaterial({
            color: 0xffffff, transmission: 0.93, transparent: true, opacity: 0.98,
            roughness: 0.08, metalness: 0.0, ior: 1.48, thickness: 0.6, clearcoat: 1.0, clearcoatRoughness: 0.05
        });

        const body = new THREE.Mesh(new THREE.LatheGeometry(points, 64), petMaterial);
        const cap = new THREE.Mesh(
            new THREE.CylinderGeometry(0.24, 0.24, 0.28, 36),
            new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.3 })
        );
        cap.position.y = 1.78;

        const label = new THREE.Mesh(
            new THREE.CylinderGeometry(0.536, 0.536, 1.15, 64, 1, true),
            new THREE.MeshStandardMaterial({ map: generatePetLabelTexture(), roughness: 0.35, side: THREE.DoubleSide, transparent: true, opacity: 0.96 })
        );
        label.position.y = -0.22;
        label.userData.translation = { en: 'ECO WATER', pt: 'Água Eco' };

        bottleGroup.add(body, cap, label);
        return bottleGroup;
    }

    // --- 3D LIXEIRA DE RECICLAGEM ---
    function createRecyclingBin() {
        const binGroup = new THREE.Group();
        const binGreenMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.35, metalness: 0.12 });
        const binDarkMat = new THREE.MeshStandardMaterial({ color: 0x0f291e, roughness: 0.6, metalness: 0.2 });

        const bodyGeo = new THREE.CylinderGeometry(1.05, 0.82, 2.3, 4, 1);
        bodyGeo.rotateY(Math.PI / 4);

        const frontFaceMat = new THREE.MeshStandardMaterial({ map: generateRecycleSymbolTexture(), roughness: 0.35, metalness: 0.12 });
        const body = new THREE.Mesh(bodyGeo, [frontFaceMat, binGreenMat, binGreenMat, binGreenMat, binGreenMat, binGreenMat]);
        
        const rim = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.14, 2.2), binGreenMat);
        rim.position.y = 1.15;
        const lid = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.22, 2.26), binDarkMat);
        lid.position.y = 1.30;
        const handle = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.1, 0.22), binDarkMat);
        handle.position.set(0, 1.46, 0.65);

        const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.1, 16), new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.8 }));
        axle.rotation.z = Math.PI / 2;
        axle.position.set(0, -1.05, -0.75);

        const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.18, 32);
        wheelGeo.rotateZ(Math.PI / 2);
        const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });

        const wheelLeft = new THREE.Mesh(wheelGeo, wheelMat);
        wheelLeft.position.set(-1.08, -1.05, -0.75);
        const wheelRight = new THREE.Mesh(wheelGeo, wheelMat);
        wheelRight.position.set(1.08, -1.05, -0.75);

        binGroup.add(body, rim, lid, handle, axle, wheelLeft, wheelRight);
        return binGroup;
    }

const recyclingScene = new THREE.Group();
    const bottle = createPetBottle();
    const bin = createRecyclingBin();
    bottle.position.set(0, 2.1, 0);
    bottle.rotation.set(0.2, 0, -0.15);
    bin.position.set(0, -1.35, 0);
    bin.scale.set(0.95, 0.95, 0.95);
    recyclingScene.add(bottle, bin);

    // Sparkle particles for the bottle drop (soft magical glow)
    const sparkleCount = 60;
    const sparkleGeo = new THREE.BufferGeometry();
    const sparklePos = new Float32Array(sparkleCount * 3);
    const sparkleSeed = new Float32Array(sparkleCount);
    for (let i = 0; i < sparkleCount; i++) {
        sparklePos[i * 3] = (Math.random() - 0.5) * 1.6;
        sparklePos[i * 3 + 1] = (Math.random() - 0.5) * 2.2;
        sparklePos[i * 3 + 2] = (Math.random() - 0.5) * 1.6;
        sparkleSeed[i] = Math.random() * Math.PI * 2;
    }
    sparkleGeo.setAttribute('position', new THREE.BufferAttribute(sparklePos, 3));
    const sparkleMat = new THREE.PointsMaterial({
        color: 0xa7f3d0,
        size: 0.09,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false
    });
    const sparkles = new THREE.Points(sparkleGeo, sparkleMat);
    recyclingScene.add(sparkles);
    recyclingScene.userData.sparkles = sparkles;
    recyclingScene.userData.sparkleSeed = sparkleSeed;
    recyclingScene.userData.sparklePhase = 0;

    recyclingScene.visible = false;
    scene.add(recyclingScene);


    // ==========================================
    // --- 🌊 REALISTIC 3D OCEAN SCENE (GPU WAVES) ---
    // ==========================================

    // Procedural sandy seafloor texture
    function generateSandTexture() {
        const c = document.createElement('canvas');
        c.width = 512; c.height = 512;
        const ctx = c.getContext('2d');
        const g = ctx.createLinearGradient(0, 0, 0, 512);
        g.addColorStop(0, '#cbb98a');
        g.addColorStop(0.5, '#b9a87c');
        g.addColorStop(1, '#a8956a');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 512, 512);
        for (let i = 0; i < 4200; i++) {
            const v = 170 + Math.random() * 70;
            ctx.fillStyle = `rgba(${v}, ${Math.floor(v * 0.94)}, ${Math.floor(v * 0.72)}, ${0.1 + Math.random() * 0.2})`;
            ctx.fillRect(Math.random() * 512, Math.random() * 512, Math.random() * 3 + 1, Math.random() * 3 + 1);
        }
        for (let i = 0; i < 46; i++) {
            ctx.fillStyle = `rgba(120, 110, 90, ${0.12 + Math.random() * 0.16})`;
            ctx.beginPath();
            ctx.arc(Math.random() * 512, Math.random() * 512, Math.random() * 6 + 1, 0, Math.PI * 2);
            ctx.fill();
        }
        const tex = new THREE.CanvasTexture(c);
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(4, 4);
        return tex;
    }

    // Discarded fishing net texture (torn grid)
    function generateNetTexture() {
        const c = document.createElement('canvas');
        c.width = 256; c.height = 256;
        const ctx = c.getContext('2d');
        ctx.clearRect(0, 0, 256, 256);
        ctx.strokeStyle = 'rgba(205, 228, 218, 0.85)';
        ctx.lineWidth = 1.6;
        const step = 16;
        for (let y = 0; y <= 256; y += step) {
            ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(256, y); ctx.stroke();
        }
        for (let x = 0; x <= 256; x += step) {
            ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 256); ctx.stroke();
        }
        // Tears / holes
        ctx.globalCompositeOperation = 'destination-out';
        for (let i = 0; i < 7; i++) {
            ctx.beginPath();
            ctx.arc(Math.random() * 256, Math.random() * 256, Math.random() * 13 + 5, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.globalCompositeOperation = 'source-over';
        return new THREE.CanvasTexture(c);
    }

    // Realistic fish factory (several species, body + tail + fins)
    function createFish(species) {
        const g = new THREE.Group();

        const palette = [
            { body: 0x7dd3fc, fin: 0x0ea5e9, belly: 0xe0f2fe },  // blue tang-ish
            { body: 0xfbbf24, fin: 0xd97706, belly: 0xfef3c7 },  // yellow
            { body: 0xf87171, fin: 0xdc2626, belly: 0xfee2e2 },  // red
            { body: 0x34d399, fin: 0x059669, belly: 0xd1fae5 },  // green
            { body: 0xc084fc, fin: 0x9333ea, belly: 0xf3e8ff }   // purple
        ];
        const c = palette[species % palette.length];

        const bodyMat = new THREE.MeshStandardMaterial({
            color: c.body, roughness: 0.35, metalness: 0.08
        });
        const finMat = new THREE.MeshStandardMaterial({
            color: c.fin, roughness: 0.5, transparent: true, opacity: 0.9, side: THREE.DoubleSide
        });

        // Torpedo-shaped body
        const body = new THREE.Mesh(new THREE.SphereGeometry(0.18, 20, 14), bodyMat);
        body.scale.set(1.9, 0.72, 0.6);
        // Slightly flattened belly lighter tone
        const belly = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 12), new THREE.MeshStandardMaterial({
            color: c.belly, roughness: 0.4, transparent: true, opacity: 0.55
        }));
        belly.scale.set(1.7, 0.6, 0.55);
        belly.position.set(-0.02, -0.06, 0);
        g.add(body, belly);

        // Tail fin (animated)
        const tail = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.34, 6), finMat);
        tail.rotation.x = Math.PI / 2;
        tail.position.x = -0.33;
        tail.scale.z = 0.35;
        g.add(tail);
        g.userData.tail = tail;

        // Dorsal fin
        const dorsal = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.24, 6), finMat);
        dorsal.rotation.z = Math.PI / 2;
        dorsal.position.set(-0.05, 0.18, 0);
        g.add(dorsal);

        // Pectoral fins
        const p1 = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.16, 5), finMat);
        p1.rotation.z = -0.5;
        p1.position.set(0.12, -0.02, 0.16);
        const p2 = p1.clone();
        p2.rotation.z = 0.5;
        p2.position.set(0.12, -0.02, -0.16);
        g.add(p1, p2);

        // Eyes
        const eyeMat = new THREE.MeshStandardMaterial({ color: 0x0b1220, roughness: 0.1 });
        const eyeGeo = new THREE.SphereGeometry(0.035, 10, 10);
        const e1 = new THREE.Mesh(eyeGeo, eyeMat);
        e1.position.set(0.19, 0.03, 0.09);
        const e2 = e1.clone();
        e2.position.set(0.19, 0.03, -0.09);
        g.add(e1, e2);

        return g;
    }

function createOceanScene() {
        const oceanGroup = new THREE.Group();

        // ---- 1. GERSTNER WAVE SURFACE (computed on the GPU) ----
        const waterGeo = new THREE.PlaneGeometry(80, 80, 192, 192);
        {
            // Turn the XY plane into an XZ plane (local Y = height)
            const p = waterGeo.attributes.position;
            for (let i = 0; i < p.count; i++) {
                const z = p.getY(i);
                p.setY(i, 0);
                p.setZ(i, z);
            }
            waterGeo.computeVertexNormals();
        }

        const waterVertexShader = `
            uniform float uTime;
            uniform vec2 uWaveDir1;
            uniform vec2 uWaveDir2;
            uniform vec2 uWaveDir3;
            uniform vec2 uWaveDir4;
            uniform float uSteepness1;
            uniform float uSteepness2;
            uniform float uSteepness3;
            uniform float uSteepness4;
            uniform float uWavelength1;
            uniform float uWavelength2;
            uniform float uWavelength3;
            uniform float uWavelength4;
            uniform float uAmplitude1;
            uniform float uAmplitude2;
            uniform float uAmplitude3;
            uniform float uAmplitude4;

            varying vec3 vWorldPos;
            varying vec3 vNormal;
            varying vec2 vUv;
            varying float vHeight;

            const float PI = 3.14159265359;

            vec3 gerstnerWave(vec2 dir, float steepness, float wavelength, float amplitude, vec3 p, inout vec3 tangent, inout vec3 binormal) {
                float k = 2.0 * PI / wavelength;
                float c = sqrt(9.8 / k);
                vec2 d = normalize(dir);
                float f = k * (dot(d, p.xz) - c * uTime);
                float s = steepness * amplitude;
                tangent += vec3(-d.x * d.x * s * sin(f), d.x * s * cos(f), -d.x * d.y * s * sin(f));
                binormal += vec3(-d.x * d.y * s * sin(f), d.y * s * cos(f), -d.y * d.y * s * sin(f));
                return vec3(d.x * amplitude * cos(f), amplitude * sin(f), d.y * amplitude * cos(f));
            }

            void main() {
                vec3 p = position;
                vec3 tangent = vec3(1.0, 0.0, 0.0);
                vec3 binormal = vec3(0.0, 0.0, 1.0);

                p += gerstnerWave(uWaveDir1, uSteepness1, uWavelength1, uAmplitude1, p, tangent, binormal);
                p += gerstnerWave(uWaveDir2, uSteepness2, uWavelength2, uAmplitude2, p, tangent, binormal);
                p += gerstnerWave(uWaveDir3, uSteepness3, uWavelength3, uAmplitude3, p, tangent, binormal);
                p += gerstnerWave(uWaveDir4, uSteepness4, uWavelength4, uAmplitude4, p, tangent, binormal);

                vec3 normal = normalize(cross(binormal, tangent));
                vec4 worldPos = modelMatrix * vec4(p, 1.0);
                vWorldPos = worldPos.xyz;
                vNormal = normalize(mat3(modelMatrix) * normal);
                vUv = uv;
                vHeight = p.y;
                gl_Position = projectionMatrix * viewMatrix * worldPos;
            }
        `;

        const waterFragmentShader = `
            uniform vec3 uDeepColor;
            uniform vec3 uShallowColor;
            uniform vec3 uSunDir;
            uniform vec3 uSunColor;
            uniform float uFoamHeight;
            uniform float uTime;
            uniform vec3 uFogColor;
            uniform float uFogDensity;
            uniform vec3 uCameraPos;

            varying vec3 vWorldPos;
            varying vec3 vNormal;
            varying vec2 vUv;
            varying float vHeight;

            void main() {
                vec3 normal = normalize(vNormal);
                vec3 viewDir = normalize(uCameraPos - vWorldPos);
                float ndv = max(dot(viewDir, normal), 0.0);
                float fresnel = pow(1.0 - ndv, 3.0);

                vec3 waterColor = mix(uShallowColor, uDeepColor, clamp(fresnel * 2.0, 0.0, 1.0));

                vec3 halfVec = normalize(uSunDir + viewDir);
                float spec = pow(max(dot(normal, halfVec), 0.0), 200.0);
                float spec2 = pow(max(dot(normal, halfVec), 0.0), 35.0);
                vec3 sunGlint = uSunColor * (spec * 0.55 + spec2 * 0.12);

                float foam = smoothstep(uFoamHeight, uFoamHeight + 0.4, vHeight);
                float sparkle = sin(vUv.x * 140.0 + uTime * 2.4) * sin(vUv.y * 140.0 + uTime * 1.9);
                foam = max(foam, smoothstep(0.8, 1.0, sparkle) * 0.06);

                vec3 color = waterColor + sunGlint;
                color = mix(color, vec3(0.88, 0.94, 0.98), foam);

                float dist = distance(uCameraPos, vWorldPos);
                float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * dist * dist);
                color = mix(color, uFogColor, clamp(fogFactor, 0.0, 1.0));

                gl_FragColor = vec4(color, 0.9);
            }
        `;

        const waterMat = new THREE.ShaderMaterial({
            uniforms: {
                uTime: { value: 0 },
                uWaveDir1: { value: new THREE.Vector2(0.8, 0.6) },
                uWaveDir2: { value: new THREE.Vector2(-0.6, 0.8) },
                uWaveDir3: { value: new THREE.Vector2(0.3, -0.9) },
                uWaveDir4: { value: new THREE.Vector2(-0.9, -0.2) },
                uSteepness1: { value: 0.5 },
                uSteepness2: { value: 0.4 },
                uSteepness3: { value: 0.3 },
                uSteepness4: { value: 0.25 },
                uWavelength1: { value: 7.0 },
                uWavelength2: { value: 5.2 },
                uWavelength3: { value: 3.6 },
                uWavelength4: { value: 2.4 },
                uAmplitude1: { value: 0.42 },
                uAmplitude2: { value: 0.3 },
                uAmplitude3: { value: 0.2 },
                uAmplitude4: { value: 0.13 },
                uDeepColor: { value: new THREE.Color(0x0a5c7e) },
                uShallowColor: { value: new THREE.Color(0x38bdf8) },
                uSunDir: { value: new THREE.Vector3(0.35, 1.0, 0.3).normalize() },
                uSunColor: { value: new THREE.Color(0xfff3c4) },
                uFoamHeight: { value: 0.6 },
                uFogColor: { value: oceanFog.color.clone() },
                uFogDensity: { value: oceanFog.density },
                uCameraPos: { value: new THREE.Vector3() }
            },
            vertexShader: waterVertexShader,
            fragmentShader: waterFragmentShader,
            transparent: true,
            side: THREE.DoubleSide,
            depthWrite: false
        });

        const waterSurface = new THREE.Mesh(waterGeo, waterMat);
        waterSurface.position.y = 3.5;
        oceanGroup.add(waterSurface);

        // ---- 2. WATER VOLUME GRADIENT (turquoise -> deep blue) ----
        const volumeGeo = new THREE.BoxGeometry(60, 20, 60);
        const volumeMat = new THREE.ShaderMaterial({
            uniforms: {
                uTopColor: { value: new THREE.Color(0x1d9ecf) },
                uBottomColor: { value: new THREE.Color(0x031d33) },
                uTopY: { value: 3.5 },
                uBottomY: { value: -14.5 }
            },
            vertexShader: `
                varying vec3 vWorldPos;
                void main() {
                    vec4 wp = modelMatrix * vec4(position, 1.0);
                    vWorldPos = wp.xyz;
                    gl_Position = projectionMatrix * viewMatrix * wp;
                }
            `,
fragmentShader: `
                uniform vec3 uTopColor;
                uniform vec3 uBottomColor;
                uniform float uTopY;
                uniform float uBottomY;
                varying vec3 vWorldPos;
                void main() {
                    float t = clamp((vWorldPos.y - uBottomY) / (uTopY - uBottomY), 0.0, 1.0);
                    vec3 col = mix(uBottomColor, uTopColor, t);
                    // More opaque at the bottom for a deeper, richer ocean
                    float alpha = mix(0.55, 0.06, t);
                    gl_FragColor = vec4(col, alpha);
                }
            `,
            transparent: true,
            side: THREE.BackSide,
            depthWrite: false
        });
        const waterVolume = new THREE.Mesh(volumeGeo, volumeMat);
        waterVolume.position.y = -5.5;
        oceanGroup.add(waterVolume);

        // ---- 3. SUN DISC + ANIMATED GOD RAYS ----
        const rayGroup = new THREE.Group();

        const sunSprite = (function () {
            const c = document.createElement('canvas');
            c.width = 256; c.height = 256;
            const ctx = c.getContext('2d');
            const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
            g.addColorStop(0, 'rgba(255,250,220,1)');
            g.addColorStop(0.2, 'rgba(255,244,190,0.8)');
            g.addColorStop(0.5, 'rgba(190,230,255,0.25)');
            g.addColorStop(1, 'rgba(190,230,255,0)');
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, 256, 256);
            const tex = new THREE.CanvasTexture(c);
            const sp = new THREE.Sprite(new THREE.SpriteMaterial({
                map: tex, transparent: true,
                blending: THREE.AdditiveBlending, depthWrite: false
            }));
            sp.scale.set(7, 7, 1);
            sp.position.set(0, 4.6, -6);
            return sp;
        })();
        rayGroup.add(sunSprite);

        const rayGeo = new THREE.CylinderGeometry(0.12, 2.6, 16, 12, 1, true);
        const rayMat = new THREE.MeshBasicMaterial({
            color: 0xbde8ff,
            transparent: true,
            opacity: 0.09,
            blending: THREE.AdditiveBlending,
            side: THREE.DoubleSide,
            depthWrite: false
        });
        for (let i = 0; i < 7; i++) {
            const ray = new THREE.Mesh(rayGeo, rayMat);
            ray.position.set((Math.random() - 0.5) * 9, -2, (Math.random() - 0.5) * 7);
            ray.rotation.z = (Math.random() - 0.5) * 0.35;
            ray.rotation.x = (Math.random() - 0.5) * 0.35;
            rayGroup.add(ray);
        }
        oceanGroup.add(rayGroup);

        // ---- 4. SANDY SEAFLOOR with dunes, rocks, shells & caustics ----
        const floorGeo = new THREE.PlaneGeometry(90, 90, 96, 96);
        {
            const p = floorGeo.attributes.position;
            for (let i = 0; i < p.count; i++) {
                const x = p.getX(i);
                const y = p.getY(i);
                const h = Math.sin(x * 0.18) * Math.cos(y * 0.18) * 1.1
                    + Math.sin(x * 0.45 + 1.3) * 0.35
                    + Math.cos(y * 0.33 + 0.5) * 0.3;
                p.setZ(i, y);
                p.setY(i, h);
            }
            floorGeo.computeVertexNormals();
        }

        const floorMat = new THREE.MeshStandardMaterial({
            map: generateSandTexture(),
            color: 0xffffff,
            roughness: 0.92,
            metalness: 0.0
        });
        const seafloor = new THREE.Mesh(floorGeo, floorMat);
        seafloor.position.y = -14.5;
        oceanGroup.add(seafloor);

        // Rocks
        const rockMats = [
            new THREE.MeshStandardMaterial({ color: 0x5a6b63, roughness: 0.9 }),
            new THREE.MeshStandardMaterial({ color: 0x6b7a6e, roughness: 0.95 }),
            new THREE.MeshStandardMaterial({ color: 0x4e5b54, roughness: 0.92 })
        ];
for (let i = 0; i < 8; i++) {
            const rock = new THREE.Mesh(
                new THREE.DodecahedronGeometry(Math.random() * 0.6 + 0.35, 1),
                rockMats[i % 3]
            );
            rock.position.set((Math.random() - 0.5) * 22, -14.3, (Math.random() - 0.5) * 16);
            rock.rotation.set(Math.random(), Math.random(), Math.random());
            oceanGroup.add(rock);
        }

        // Seashells
        const shellMat = new THREE.MeshStandardMaterial({ color: 0xe8e2d0, roughness: 0.6 });
        for (let i = 0; i < 20; i++) {
            const shell = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.05, 6), shellMat);
            shell.position.set((Math.random() - 0.5) * 24, -14.1, (Math.random() - 0.5) * 18);
            shell.rotation.z = Math.PI;
            oceanGroup.add(shell);
        }

// ---- 5. MARINE LIFE (fish school + bubbles) ----
        const fishGroup = new THREE.Group();
        const fishes = [];
        for (let i = 0; i < 30; i++) {
            const fish = createFish(i % 5);
            const angle = (i / 30) * Math.PI * 2 + Math.random() * 0.3;
            const radius = 2.5 + Math.random() * 3.5;
            fish.scale.setScalar(0.85 + Math.random() * 0.5);
            fish.position.set(Math.cos(angle) * radius, (Math.random() - 0.5) * 3, Math.sin(angle) * radius);
            fish.userData = {
                angle, radius,
                yOff: (Math.random() - 0.5) * 3,
                speed: 0.25 + Math.random() * 0.3,
                phase: Math.random() * Math.PI * 2,
                tailPhase: Math.random() * Math.PI * 2
            };
            fishGroup.add(fish);
            fishes.push(fish);
        }
        // Keep marine life above the waste field so both layers stay readable.
        fishGroup.position.set(0, -4.8, -1);
        oceanGroup.add(fishGroup);

        // Rising bubbles
        const bubbleCount = 180;
        const bubbleGeo = new THREE.BufferGeometry();
        const bPos = new Float32Array(bubbleCount * 3);
        const bSpeed = new Float32Array(bubbleCount);
        for (let i = 0; i < bubbleCount; i++) {
            bPos[i * 3] = (Math.random() - 0.5) * 14;
            bPos[i * 3 + 1] = -13 + Math.random() * 16;
            bPos[i * 3 + 2] = (Math.random() - 0.5) * 10;
            bSpeed[i] = 0.4 + Math.random() * 0.9;
        }
        bubbleGeo.setAttribute('position', new THREE.BufferAttribute(bPos, 3));
        const bubbleMat = new THREE.PointsMaterial({
            color: 0xbfe8ff,
            size: 0.07,
            transparent: true,
            opacity: 0.7,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        });
        const bubbles = new THREE.Points(bubbleGeo, bubbleMat);
        bubbles.userData.speeds = bSpeed;
        oceanGroup.add(bubbles);

        // ---- 6. LITTER CONCENTRATED ON THE SEAFLOOR ----
        const bagGeo = new THREE.PlaneGeometry(1.8, 2.2, 16, 16);
        const bagTex = generatePlasticBagTexture();
        const bagMat = new THREE.MeshPhysicalMaterial({
            map: bagTex,
            transparent: true,
            opacity: 0.82,
            transmission: 0.75,
            roughness: 0.2,
            side: THREE.DoubleSide,
            depthWrite: false
        });

        const plasticBag = new THREE.Mesh(bagGeo, bagMat);
        plasticBag.userData.translation = { en: 'ECO MARKET', pt: 'Mercado Eco' };
        plasticBag.position.set(-1.6, -8.0, -1.2);
        plasticBag.rotation.set(-Math.PI / 2 + 0.16, 0.4, -0.5);
        oceanGroup.add(plasticBag);

        const bag2 = plasticBag.clone();
        bag2.scale.set(0.7, 0.7, 0.7);
        bag2.position.set(2.2, -8.0, -3.5);
        oceanGroup.add(bag2);

        // A second bag caught in the sand.
        const surfaceBag = plasticBag.clone();
        surfaceBag.scale.set(1.1, 1.1, 1.1);
        surfaceBag.position.set(3.2, -8.0, -0.4);
        surfaceBag.rotation.set(-Math.PI / 2 + 0.08, -0.5, -0.3);
        oceanGroup.add(surfaceBag);

        // PET bottles discarded on the sand.
        const floatBottle1 = createPetBottle();
        floatBottle1.scale.set(0.5, 0.5, 0.5);
        floatBottle1.rotation.set(1.35, 0.7, -0.6);
        floatBottle1.position.set(-2.8, -8.05, -3.8);
        oceanGroup.add(floatBottle1);

        const floatBottle2 = createPetBottle();
        floatBottle2.scale.set(0.42, 0.42, 0.42);
        floatBottle2.rotation.set(1.45, -1.1, 0.4);
        floatBottle2.position.set(1.8, -8.05, -4.6);
        oceanGroup.add(floatBottle2);

        // Small plastic fragments spread across the floor.
        const fragGeo = new THREE.TetrahedronGeometry(0.09, 0);
        const fragMat = new THREE.MeshStandardMaterial({
            color: 0xcfe8e6, roughness: 0.5, transparent: true, opacity: 0.9
        });
        const floatingFrags = [];
        for (let i = 0; i < 8; i++) {
            const f = new THREE.Mesh(fragGeo, fragMat);
            f.position.set((Math.random() - 0.5) * 11, -8.05, -1 - Math.random() * 7);
            f.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, 0);
            oceanGroup.add(f);
            floatingFrags.push(f);
        }

        // ---- 7. REALISTIC TRASH ON THE SEAFLOOR ----

        // Discarded fishing net draped over the sand
        const net = new THREE.Mesh(
            new THREE.PlaneGeometry(3.4, 2.4, 1, 1),
            new THREE.MeshBasicMaterial({
                map: generateNetTexture(),
                transparent: true,
                opacity: 0.75,
                side: THREE.DoubleSide,
                depthWrite: false
            })
        );
        net.rotation.set(-Math.PI / 2 + 0.25, 0.6, 0.2);
        net.position.set(-3.8, -8.1, 2.4);
        oceanGroup.add(net);

        // Old tire half-buried
        const tire = new THREE.Mesh(
            new THREE.TorusGeometry(0.85, 0.22, 14, 28),
            new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.9 })
        );
        tire.rotation.set(Math.PI / 2 + 0.3, 0, 0.4);
        tire.position.set(3.6, -8.0, -2.2);
        oceanGroup.add(tire);

        // Rusted crushed soda cans
        function createRustedCan() {
            const geo = new THREE.CylinderGeometry(0.34, 0.32, 0.95, 24);
            const pos = geo.attributes.position;
            for (let i = 0; i < pos.count; i++) {
                if (pos.getY(i) > -0.25 && pos.getY(i) < 0.25) {
                    pos.setX(i, pos.getX(i) * 0.72);
                }
            }
            geo.computeVertexNormals();
            const canMesh = new THREE.Mesh(
                geo,
                new THREE.MeshStandardMaterial({
                    map: generateSodaCanTexture(),
                    metalness: 0.6,
                    roughness: 0.5
                })
            );
            canMesh.userData.translation = { en: 'SODA', pt: 'Refrigerante' };
            return canMesh;
        }
        const can1 = createRustedCan();
        can1.rotation.set(1.4, 0.3, 0.8);
        can1.position.set(0.8, -8.1, 1.5);
        oceanGroup.add(can1);

        const can2 = createRustedCan();
        can2.scale.set(0.8, 0.8, 0.8);
        can2.rotation.set(1.1, -0.6, -0.4);
        can2.position.set(-3.2, -8.0, -1.8);
        oceanGroup.add(can2);

        // A visible field of cans and bottles makes the pollution read clearly
        // from the final camera position, without contaminating the surface.
        for (let i = 0; i < 16; i++) {
            const can = can1.clone();
            const scale = 0.5 + Math.random() * 0.5;
            can.scale.setScalar(scale);
            can.position.set(
                (Math.random() - 0.5) * 11,
                -8.03,
                -0.5 - Math.random() * 7
            );
            can.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
            oceanGroup.add(can);
        }

// PET bottles on the seafloor
        const trashBottle1 = createPetBottle();
        trashBottle1.scale.set(0.75, 0.75, 0.75);
        trashBottle1.rotation.set(1.5, 0.8, -1.2);
        trashBottle1.position.set(-2.2, -8.15, 0.5);
        oceanGroup.add(trashBottle1);

        const trashBottle2 = createPetBottle();
        trashBottle2.scale.set(0.65, 0.65, 0.65);
        trashBottle2.rotation.set(-1.3, -0.5, 2.1);
        trashBottle2.position.set(2.5, -8.0, -0.8);
        oceanGroup.add(trashBottle2);

        for (let i = 0; i < 10; i++) {
            const bottleOnFloor = trashBottle1.clone();
            const scale = 0.38 + Math.random() * 0.35;
            bottleOnFloor.scale.setScalar(scale);
            bottleOnFloor.position.set(
                (Math.random() - 0.5) * 10,
                -8.04,
                -1 - Math.random() * 6.5
            );
            bottleOnFloor.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
            oceanGroup.add(bottleOnFloor);
        }

        // Styrofoam fragment
        const styrofoam = new THREE.Mesh(
            new THREE.BoxGeometry(0.7, 0.25, 0.5),
            new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.95 })
        );
        styrofoam.rotation.y = 0.8;
        styrofoam.position.set(-1.2, -8.1, -2.8);
        oceanGroup.add(styrofoam);

        // Flip-flop sandal (chinelo) washed up
        const flipflop = new THREE.Group();
        const flipSole = new THREE.Mesh(
            new THREE.BoxGeometry(1.0, 0.12, 0.42),
            new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.65 })
        );
        flipSole.scale.z = 1.2;
        const flipStrap = new THREE.Mesh(
            new THREE.TorusGeometry(0.24, 0.035, 10, 22, Math.PI),
            new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.5 })
        );
        flipStrap.rotation.y = Math.PI / 2;
        flipStrap.position.set(0.18, 0.12, 0);
        flipflop.add(flipSole, flipStrap);
        flipflop.rotation.set(0.3, -0.5, 0.15);
        flipflop.position.set(3.8, -8.1, 1.8);
        oceanGroup.add(flipflop);

        // Disposable paper coffee cup (copo de papel)
        const paperCup = new THREE.Mesh(
            new THREE.CylinderGeometry(0.2, 0.14, 0.7, 20),
            new THREE.MeshStandardMaterial({ color: 0xe7d8b8, roughness: 0.9 })
        );
        paperCup.rotation.set(0.4, 0, 0.5);
        paperCup.position.set(-4.0, -8.0, -2.6);
        oceanGroup.add(paperCup);

        // Old glass bottle (garrafa de vidro) green, half-buried
        const glassPoints = [
            new THREE.Vector2(0.0, -0.7), new THREE.Vector2(0.22, -0.7),
            new THREE.Vector2(0.25, -0.62), new THREE.Vector2(0.24, -0.4),
            new THREE.Vector2(0.26, 0.05), new THREE.Vector2(0.25, 0.35),
            new THREE.Vector2(0.13, 0.62), new THREE.Vector2(0.11, 0.72),
            new THREE.Vector2(0.12, 0.78), new THREE.Vector2(0.1, 0.8),
            new THREE.Vector2(0.11, 0.85), new THREE.Vector2(0.09, 0.88)
        ];
        const glassBottle = new THREE.Mesh(
            new THREE.LatheGeometry(glassPoints, 24),
            new THREE.MeshPhysicalMaterial({
                color: 0x1f6b3b, roughness: 0.15, metalness: 0.0,
                transparent: true, opacity: 0.55, transmission: 0.6, ior: 1.5
            })
        );
        glassBottle.rotation.set(0.6, 0.3, 0);
        glassBottle.position.set(1.6, -8.0, -2.0);
        glassBottle.scale.setScalar(1.3);
        oceanGroup.add(glassBottle);

        // Scattered plastic shards on the sand
        const floorFragMats = [
            new THREE.MeshStandardMaterial({ color: 0x9fd8d4, roughness: 0.5 }),
            new THREE.MeshStandardMaterial({ color: 0xefefef, roughness: 0.5 }),
            new THREE.MeshStandardMaterial({ color: 0xffe08a, roughness: 0.5 }),
            new THREE.MeshStandardMaterial({ color: 0x7dd3fc, roughness: 0.5 })
        ];
for (let i = 0; i < 8; i++) {
            const f = new THREE.Mesh(fragGeo, floorFragMats[i % 4]);
            f.scale.setScalar(0.6 + Math.random() * 1.4);
            f.position.set((Math.random() - 0.5) * 20, -8.0, (Math.random() - 0.5) * 14);
            f.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, 0);
            oceanGroup.add(f);
        }

        // Rusty oil drum, tipped on its side and half-buried
        function createOilDrum() {
            const group = new THREE.Group();
            const bodyMat = new THREE.MeshStandardMaterial({ color: 0x7a3b1f, roughness: 0.85, metalness: 0.35 });
            const ridgeMat = new THREE.MeshStandardMaterial({ color: 0x4a2110, roughness: 0.9, metalness: 0.35 });
            const body = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.6, 24), bodyMat);
            const ridgeTop = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.05, 8, 24), ridgeMat);
            ridgeTop.position.y = 0.6;
            ridgeTop.rotation.x = Math.PI / 2;
            const ridgeMid = ridgeTop.clone();
            ridgeMid.position.y = 0;
            const ridgeBottom = ridgeTop.clone();
            ridgeBottom.position.y = -0.6;
            const capMat = new THREE.MeshStandardMaterial({ color: 0x2e1409, roughness: 0.95, metalness: 0.2, side: THREE.DoubleSide });
            const topCap = new THREE.Mesh(new THREE.CircleGeometry(0.5, 20), capMat);
            topCap.rotation.x = -Math.PI / 2;
            topCap.position.y = 0.8;
            group.add(body, ridgeTop, ridgeMid, ridgeBottom, topCap);
            return group;
        }
        const drum = createOilDrum();
        drum.rotation.set(0, 0.4, Math.PI / 2 + 0.15);
        drum.position.set(4.6, -8.0, 2.6);
        oceanGroup.add(drum);

        // Old rubber boot, washed up and half-buried
        function createOldBoot() {
            const group = new THREE.Group();
            const bootMat = new THREE.MeshStandardMaterial({ color: 0x2d2a26, roughness: 0.8 });
            const soleMat = new THREE.MeshStandardMaterial({ color: 0x161616, roughness: 0.9 });
            const sole = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.1, 0.26), soleMat);
            const foot = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), bootMat);
            foot.scale.set(1.6, 1, 1);
            foot.position.set(0.05, 0.1, 0);
            const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.42, 14), bootMat);
            shaft.position.set(-0.2, 0.3, 0);
            shaft.rotation.z = 0.3;
            group.add(sole, foot, shaft);
            return group;
        }
        const boot = createOldBoot();
        boot.scale.setScalar(1.3);
        boot.rotation.set(0.2, -0.8, 0.4);
        boot.position.set(-4.6, -8.05, -1.2);
        oceanGroup.add(boot);

        // Cracked, broken plastic bucket with a bent handle
        function createBrokenBucket() {
            const group = new THREE.Group();
            const bucketMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.55 });
            const handleMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.6 });
            const body = new THREE.Mesh(
                new THREE.CylinderGeometry(0.38, 0.3, 0.55, 20, 1, false, 0, Math.PI * 1.6),
                bucketMat
            );
            const handle = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.025, 8, 16, Math.PI), handleMat);
            handle.position.y = 0.32;
            handle.rotation.x = Math.PI / 2;
            group.add(body, handle);
            return group;
        }
        const bucket = createBrokenBucket();
        bucket.rotation.set(1.4, 0.6, 0.3);
        bucket.position.set(0, -8.15, 3.4);
        oceanGroup.add(bucket);

        // Discarded detergent/milk jug bottle
        function createDetergentBottle() {
            const group = new THREE.Group();
            const mat = new THREE.MeshPhysicalMaterial({
                color: 0x60a5fa, roughness: 0.3, transparent: true, opacity: 0.78, transmission: 0.3
            });
            const body = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.55, 0.22), mat);
            const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.14, 12), mat);
            neck.position.y = 0.34;
            const cap = new THREE.Mesh(
                new THREE.CylinderGeometry(0.1, 0.1, 0.06, 12),
                new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 })
            );
            cap.position.y = 0.42;
            const handle = new THREE.Mesh(
                new THREE.TorusGeometry(0.11, 0.02, 8, 16, Math.PI * 1.3),
                new THREE.MeshStandardMaterial({ color: 0x60a5fa, roughness: 0.4 })
            );
            handle.position.set(0.2, 0.2, 0);
            handle.rotation.z = Math.PI / 2;
            group.add(body, neck, cap, handle);
            return group;
        }
        const jug = createDetergentBottle();
        jug.rotation.set(0.9, -0.3, 1.1);
        jug.position.set(-2.0, -8.1, 3.2);
        oceanGroup.add(jug);

        // Broken umbrella, ribs snapped and pointing out at odd angles
        function createBrokenUmbrella() {
            const group = new THREE.Group();
            const canopyMat = new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.7, side: THREE.DoubleSide });
            const canopy = new THREE.Mesh(new THREE.ConeGeometry(0.6, 0.35, 8, 1, true), canopyMat);
            canopy.scale.set(1, 0.6, 1);
            const poleMat = new THREE.MeshStandardMaterial({ color: 0x374151, metalness: 0.6, roughness: 0.5 });
            const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.1, 8), poleMat);
            pole.position.y = -0.5;
            const ribMat = new THREE.MeshStandardMaterial({ color: 0x4b5563, metalness: 0.7, roughness: 0.4 });
            const rib1 = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.5, 6), ribMat);
            rib1.position.set(0.35, 0.05, 0);
            rib1.rotation.z = 1.1;
            const rib2 = rib1.clone();
            rib2.position.set(-0.3, 0.1, 0.2);
            rib2.rotation.set(0.3, 0, -0.9);
            group.add(canopy, pole, rib1, rib2);
            return group;
        }
        const umbrella = createBrokenUmbrella();
        umbrella.rotation.set(0.3, 0.9, 1.4);
        umbrella.position.set(3.0, -8.0, 3.6);
        oceanGroup.add(umbrella);

        // ---- 8. MICROPLASTICS / MARINE SNOW ----
        const particleCount = 1200;
        const particleGeo = new THREE.BufferGeometry();
        const pPos = new Float32Array(particleCount * 3);
        for (let i = 0; i < particleCount; i++) {
            pPos[i * 3] = (Math.random() - 0.5) * 30;
            pPos[i * 3 + 1] = Math.random() * 18 - 15;
            pPos[i * 3 + 2] = (Math.random() - 0.5) * 20;
        }
        particleGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
        const particleMat = new THREE.PointsMaterial({
            color: 0x7dd3fc,
            size: 0.1,
            transparent: true,
            opacity: 0.55,
            blending: THREE.AdditiveBlending
        });
        const particles = new THREE.Points(particleGeo, particleMat);
        oceanGroup.add(particles);

        return {
            group: oceanGroup,
            waterSurface,
            waterMat,
            rayGroup,
            plasticBag,
            bag2,
            surfaceBag,
            floatBottle1,
            floatBottle2,
floatingFrags,
            fishes,
            bubbles,
            particles
        };
    }

const oceanScene = createOceanScene();
    oceanScene.group.visible = false;
    scene.add(oceanScene.group);

    // --- ANIMATIONS & GSAP SCROLLTRIGGERS ---

    // 1. Hero planet transition animation
    gsap.timeline({
        scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: 1.4 }
    })
        .to('.hero-copy', { opacity: 0, y: -60 }, 0)
        .to(planet.scale, { x: 1.65, y: 1.65, z: 1.65 }, 0)
        .to(planet.position, { y: 1.1 }, 0);

    // 2. Reveal elements on scroll
    gsap.utils.toArray('.reveal-on-scroll').forEach(element => {
        gsap.to(element, {
            opacity: 1, y: 0, duration: 1.3, ease: 'power3.out',
            scrollTrigger: { trigger: element, start: 'top 85%', toggleActions: 'play none none reverse' }
        });
    });

    // 3. Bottle Story Timeline
    const bottleTimeline = gsap.timeline({
        scrollTrigger: {
            trigger: '.bottle-story',
            start: 'top 50%',
            end: 'bottom 110%',
            scrub: 1.8,
            onEnter: () => {
                recyclingScene.position.set(0, 0, 0);
                recyclingScene.visible = true; planet.visible = false; oceanScene.group.visible = false;
                oceanBlendTarget = 0;
            },
            onEnterBack: () => {
                recyclingScene.position.set(0, 0, 0);
                recyclingScene.visible = true; planet.visible = false; oceanScene.group.visible = false;
                oceanBlendTarget = 0;
            },
            onLeave: () => {
                // A cena permanece até o oceano assumir a tela; evita o sumiço seco.
            },
            onLeaveBack: () => {
                recyclingScene.visible = false; planet.visible = true;
            }
        }
    });

bottleTimeline
        .set(bottle, { visible: true }, 0)
        .set(bottle.scale, { x: 0.25, y: 0.25, z: 0.25 }, 0)
        .set(bottle.position, { x: -0.12, y: 2.45, z: 0.16 }, 0)
        .set(bottle.rotation, { x: 0.08, y: -0.35, z: -0.14 }, 0)
        .to(bottle.scale, { x: 1.05, y: 1.05, z: 1.05, duration: 0.3, ease: 'back.out(1.4)' }, 0)
        .to(bottle.position, { x: -0.08, y: 1.28, z: 0.06, duration: 0.3, ease: 'sine.out' }, 0)
        .to(bottle.rotation, { x: 0.04, y: 0.9, z: -0.2, duration: 0.3, ease: 'sine.inOut' }, 0)
        .to(bottle.scale, { x: 1, y: 1, z: 1, duration: 0.3, ease: 'sine.out' }, 0.12)
        .to(bottle.position, { x: 0.02, y: 0.34, z: 0.02, duration: 0.36, ease: 'power1.inOut' }, 0.34)
        .to(bottle.rotation, { x: 0.38, y: 3.15, z: 0.09, duration: 0.36, ease: 'sine.inOut' }, 0.34)
        .to(sparkles.material, { opacity: 0.85, duration: 0.2, ease: 'sine.out' }, 0.72)
        .to(bottle.position, { y: -0.32, z: -0.08, duration: 0.24, ease: 'power2.in' }, 0.74)
        .to(bottle.scale, { x: 0.22, y: 0.22, z: 0.22, duration: 0.24, ease: 'power2.in' }, 0.74)
        .to(bin.scale, { x: 1.02, y: 0.96, z: 1.02, yoyo: true, repeat: 1, duration: 0.12, ease: 'sine.inOut' }, 0.85)
        .to(bottle.position, { y: -0.65, duration: 0.18, ease: 'sine.in' }, 1.0)
        .to(sparkles.material, { opacity: 0, duration: 0.5, ease: 'sine.inOut' }, 1.05);

    // 4. 🌊 OCEAN UNDERWATER DIVE TIMELINE (Surface -> Polluted Deep Seafloor)
const oceanTimeline = gsap.timeline({
        scrollTrigger: {
            trigger: '.ocean-story',
            // Start while the section is still below the title's viewport position.
            // The first ocean visuals are therefore established before its copy arrives.
            start: 'top 85%',
            end: 'bottom 15%',
            scrub: 2.2,
            onEnter: () => {
                oceanScene.group.visible = true;
                planet.visible = false;
                oceanBlendTarget = 1;
                // Garrafa e lixeira sobem suavemente e desaparecem com fade quando o oceano entra.
                gsap.to(recyclingScene.position, {
                    y: -5.5, z: -2.5, duration: 1.1, ease: 'power2.in',
                    onComplete: () => { recyclingScene.visible = false; }
                });
                gsap.to(recyclingScene.userData.sparkles.material, { opacity: 0, duration: 0.6, ease: 'sine.in' });
            },
            onEnterBack: () => {
                recyclingScene.position.set(0, 0, 0);
                oceanScene.group.visible = true;
                planet.visible = false;
                oceanBlendTarget = 1;
                // The bin returns only after leaving the ocean scene entirely.
                recyclingScene.visible = false;
            },
            onLeave: () => {
                oceanScene.group.visible = false;
                oceanBlendTarget = 0;
            },
            onLeaveBack: () => {
                oceanScene.group.visible = false;
                oceanBlendTarget = 0;
                recyclingScene.position.set(0, 0, 0);
                // Back in the bottle scene: restore the bin before its caption.
                recyclingScene.visible = true;
                planet.visible = false;  
            }
        }
    });

    // Descent animation: camera dives down into underwater depths (smooth eased dive)
    oceanTimeline
        .to(camera.position, { y: 2.0, z: 7.5, ease: 'sine.inOut' }, 0)
        // Mid ocean dive - bag floats past camera
        .to(camera.position, { y: -5.5, z: 8.0, ease: 'sine.inOut' }, 0.4)
        // Deep seafloor dive - camera arrives right at polluted ocean bed
        .to(camera.position, { y: -12.2, z: 6.5, ease: 'sine.inOut' }, 1.0)
        .to(camera.rotation, { x: -0.22, ease: 'sine.inOut' }, 1.0);

    // Interactive Landscape reveal
    const landscape = document.querySelector('.landscape');
    if (landscape) {
        const revealDamage = event => {
            const rect = landscape.getBoundingClientRect();
            landscape.style.setProperty('--x', `${event.clientX - rect.left}px`);
            landscape.style.setProperty('--y', `${event.clientY - rect.top}px`);
            landscape.style.setProperty('--radius', '175px');
        };
        landscape.addEventListener('pointermove', revealDamage);
        landscape.addEventListener('pointerleave', () => landscape.style.setProperty('--radius', '0px'));
        landscape.addEventListener('focus', () => landscape.style.setProperty('--radius', '175px'));
        landscape.addEventListener('blur', () => landscape.style.setProperty('--radius', '0px'));
    }

    // Window Resize Handler
    addEventListener('resize', () => {
        camera.aspect = innerWidth / innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(innerWidth, innerHeight);
    });

    // Render loop: GPU waves, marine life, floating trash & marine snow
    let time = 0;
    (function render() {
        time += 0.015;
        updateAtmosphere();

// Earth ambient rotation
        earth.rotation.y += 0.0015;
        clouds.rotation.y += 0.0022;
        universe.starField.rotation.y += 0.00015;
        universe.group.rotation.x += 0.00005;

        // Bottle drop sparkles drift & twinkle
        if (recyclingScene.visible && recyclingScene.userData.sparkles) {
            const sp = recyclingScene.userData.sparkles;
            const spAttr = sp.geometry.attributes.position;
            const seeds = recyclingScene.userData.sparkleSeed;
            for (let i = 0; i < spAttr.count; i++) {
                spAttr.setY(i, spAttr.getY(i) + Math.sin(time * 2 + seeds[i]) * 0.003);
            }
            spAttr.needsUpdate = true;
            sp.rotation.y += 0.01;
        }

        if (oceanScene.group.visible) {
            // --- GPU Gerstner waves: advance time & camera reference ---
            oceanScene.waterMat.uniforms.uTime.value = time;
            oceanScene.waterMat.uniforms.uCameraPos.value.copy(camera.position);

            // --- Slow drifting god rays ---
            oceanScene.rayGroup.rotation.y += 0.0004;

            // --- Fish school circling at mid depth with tail wag ---
            for (let i = 0; i < oceanScene.fishes.length; i++) {
                const fish = oceanScene.fishes[i];
                const d = fish.userData;
                d.angle += d.speed * 0.018;
                fish.position.x = Math.cos(d.angle) * d.radius;
                fish.position.z = Math.sin(d.angle) * d.radius;
                fish.position.y = d.yOff + Math.sin(time * 1.1 + d.phase) * 0.5;
                fish.rotation.y = Math.atan2(-Math.cos(d.angle), -Math.sin(d.angle));
                fish.rotation.z = Math.sin(time * 2.0 + d.phase) * 0.12;
                if (fish.userData.tail) {
                    fish.userData.tail.rotation.y = Math.sin(time * 7.0 + d.tailPhase) * 0.35;
                }
            }

            // --- Rising bubbles ---
            const bAttr = oceanScene.bubbles.geometry.attributes.position;
            const bSpeeds = oceanScene.bubbles.userData.speeds;
            for (let i = 0; i < bAttr.count; i++) {
                let by = bAttr.getY(i) + bSpeeds[i] * 0.03;
                if (by > 3.0) by = -13.0;
                bAttr.setY(i, by);
            }
oceanScene.bubbles.geometry.attributes.position.needsUpdate = true;

            // --- Marine snow drift ---
            const pAttr = oceanScene.particles.geometry.attributes.position;
            for (let i = 0; i < pAttr.count; i++) {
                let y = pAttr.getY(i) - 0.02;
                if (y < -15) y = 3;
                pAttr.setY(i, y);
            }
            oceanScene.particles.geometry.attributes.position.needsUpdate = true;
        }

renderer.render(scene, camera);
        requestAnimationFrame(render);
    })();
});
