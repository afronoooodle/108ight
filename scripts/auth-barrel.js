
/* ============================================================
   108IGHT — AUTHENTICATION BARREL
============================================================ */

/* ============================================================
   ADJUSTABLE SETTINGS
============================================================ */

// Original barrel geometry
const AUTH_BARREL_RADIUS = 190;
const AUTH_BARREL_INSET = 1.3;
const AUTH_BARREL_POINTS = 9;
const AUTH_BARREL_CURVE = 31.6666667;

// Overall barrel size
const AUTH_BARREL_SCALE = 2;

// Barrel outline thickness
const AUTH_BARREL_LINE_WIDTH = 5;

// Barrel outline colour
const AUTH_BARREL_OUTLINE = "#10369B";

// Rotation speed: seconds per full rotation
const AUTH_ROTATION_SPEED = 22;

// Hover size
const AUTH_HOVER_SCALE = 1.15;

// Hover transition speed
const AUTH_HOVER_SPEED = 0.08;


/* ============================================================
   CANVAS
============================================================ */

const authCanvas =
    document.getElementById("auth-barrel-canvas");

if (authCanvas) {

    const ctx = authCanvas.getContext("2d");

    let width = 0;
    let height = 0;

    let rotation = 0;
    window.get108ightAuthBarrelRotation = () => rotation;

try {

    const savedRotation = sessionStorage.getItem(
        "108ightLoginBarrelRotation"
    );

    if (savedRotation !== null) {

        rotation = Number(savedRotation);

        sessionStorage.removeItem(
            "108ightLoginBarrelRotation"
        );

    }

} catch (error) {

    console.warn("Could not restore barrel rotation.", error);

}
    let previousTime = null;

    let hoverScale = 1;
    let targetScale = 1;

    let mouseX = -1000;
    let mouseY = -1000;


    /* ========================================================
       RESIZE
    ======================================================== */

    function resizeAuthCanvas() {

        const dpr = window.devicePixelRatio || 1;

        const rect = authCanvas.getBoundingClientRect();

        width = rect.width;
        height = rect.height;

        authCanvas.width = width * dpr;
        authCanvas.height = height * dpr;

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    }

    window.addEventListener("resize", resizeAuthCanvas);

    resizeAuthCanvas();


    /* ========================================================
       HOVER DETECTION
    ======================================================== */

    window.addEventListener("mousemove", event => {

        mouseX = event.clientX;
        mouseY = event.clientY;

        const hoverRadius =
            AUTH_BARREL_RADIUS *
            AUTH_BARREL_INSET *
            AUTH_BARREL_SCALE *
            hoverScale;

        const distance = Math.hypot(mouseX, mouseY);

        targetScale =
            distance < hoverRadius
                ? AUTH_HOVER_SCALE
                : 1;

    });

    window.addEventListener("mouseleave", () => {

        targetScale = 1;

    });


    /* ========================================================
       DRAW BARREL
    ======================================================== */

    function drawAuthBarrel() {

        const points = [];

        const spikeRadius =
            AUTH_BARREL_RADIUS * AUTH_BARREL_INSET;

        for (let i = 0; i < AUTH_BARREL_POINTS; i++) {

            const angle =
                -Math.PI / 2 +
                rotation +
                i * (Math.PI * 2 / AUTH_BARREL_POINTS);

            points.push({

                x: Math.cos(angle) * spikeRadius,

                y: Math.sin(angle) * spikeRadius

            });

        }

        ctx.save();

        // Barrel centre sits at the top-left corner
        ctx.translate(0, 0);

        // Uniformly scale the original barrel
        ctx.scale(
            AUTH_BARREL_SCALE * hoverScale,
            AUTH_BARREL_SCALE * hoverScale
        );

        ctx.beginPath();

        for (let i = 0; i < AUTH_BARREL_POINTS; i++) {

            const current = points[i];

            const next =
                points[(i + 1) % AUTH_BARREL_POINTS];

            const dx = next.x - current.x;
            const dy = next.y - current.y;

            const length = Math.hypot(dx, dy);

            const dirX = dx / length;
            const dirY = dy / length;

            const normalX = -dirY;
            const normalY = dirX;

            const controlDistance = length * 0.30;

            const control1 = {

                x:
                    current.x +
                    dirX * controlDistance +
                    normalX * AUTH_BARREL_CURVE,

                y:
                    current.y +
                    dirY * controlDistance +
                    normalY * AUTH_BARREL_CURVE

            };

            const control2 = {

                x:
                    next.x -
                    dirX * controlDistance +
                    normalX * AUTH_BARREL_CURVE,

                y:
                    next.y -
                    dirY * controlDistance +
                    normalY * AUTH_BARREL_CURVE

            };

            if (i === 0) {

                ctx.moveTo(current.x, current.y);

            }

            ctx.bezierCurveTo(
                control1.x,
                control1.y,
                control2.x,
                control2.y,
                next.x,
                next.y
            );

        }

        ctx.closePath();

        ctx.strokeStyle = AUTH_BARREL_OUTLINE;

        ctx.lineWidth =
            AUTH_BARREL_LINE_WIDTH / AUTH_BARREL_SCALE;

        ctx.stroke();

        ctx.restore();

    }


    /* ========================================================
       ANIMATION
    ======================================================== */

    function animateAuthBarrel(time) {

        if (previousTime === null) {
            previousTime = time;
        }

        const elapsed = Math.min(
            time - previousTime,
            50
        );

        previousTime = time;

        // Smooth hover scaling
        hoverScale +=
            (targetScale - hoverScale) *
            (1 - Math.pow(1 - AUTH_HOVER_SPEED, elapsed / 16.6667));

        // Continuous rotation
        const rotationSpeed =
            (Math.PI * 2) /
            (AUTH_ROTATION_SPEED * 1000);

        rotation += rotationSpeed * elapsed;

        ctx.clearRect(0, 0, width, height);

        drawAuthBarrel();

        requestAnimationFrame(animateAuthBarrel);

    }

    requestAnimationFrame(animateAuthBarrel);

}
