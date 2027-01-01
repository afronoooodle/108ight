
// ============================================================
// 108IGHT BARREL
// HOMEPAGE + LOGIN BARREL
// ============================================================


// ============================================================
// SETTINGS — CHANGE THESE
// ============================================================

// BARREL POSITION

const BARREL_OPEN_X = () => canvas.width / 2;
const BARREL_CLOSED_X = 0;

const BARREL_OPEN_Y = () => canvas.height / 2;
const BARREL_SELECTED_Y = () => canvas.height / 2;


// MASTER BARREL SIZE

const RADIUS = 190;
const INSET = 1.3;
const POINTS = 9;


// BARREL APPEARANCE

const BARREL_OPACITY = 0.75;
const BARREL_FILL = "#222222";
const BARREL_STROKE = "#ffffff";

const LOGIN_BARREL_FILL = "#1748C8";
const LOGIN_BARREL_STROKE = "#10369A";

const BARREL_LINE_WIDTH = 3;
const BARREL_MOVE_SPEED = 0.15;


// LOGIN HOVER

const LOGIN_BARREL_BASE_SCALE = 2;
const LOGIN_HOVER_SCALE = 2.16;
const LOGIN_HOVER_SPEED = 0.12;


// CURVED SHAPE

const EDGE_CURVE = 50;


// AUTOMATIC ROTATION

const AUTO_ROTATION_ENABLED = true;
const AUTO_ROTATION_SPEED = 0.0015;


// IMAGES

const IMAGE_FOLDER = "/108ight/assets/icons";
const IMAGE_PREFIX = "icon";
const IMAGE_EXTENSION = ".webp";


// LABELS

const LABELS = [
    "GALLERY",
    "E-SHOP",
    "PLAYLISTS",
    "ABOUT US",
    "SETTINGS",
    "INTERVIEW POLL",
    "LOGIN",
    "ZHERO",
    "LATEST MAGAZINE"
];


// ICONS

const ICON_NORMAL_SIZE = 40;
const ICON_HIGHLIGHT_SIZE = 50;
const ICON_HOVER_RADIUS = 30;
const ICON_POINT_DISTANCE = 70;


// LABEL SETTINGS

const LABEL_FONT = "Archivo Black";
const LABEL_NORMAL_SIZE = 12;
const LABEL_HIGHLIGHT_SIZE = 16;
const LABEL_HEIGHT = 40;
const LABEL_DISTANCE = 80;


// HIGHLIGHT

const HIGHLIGHT_SPEED = 0.12;


// DRAG

const DRAG_THRESHOLD = 0.001;


// MOMENTUM

const FRICTION = 0.96;
const MIN_VELOCITY = 0.001;


// SNAP

const SNAP_SPEED = 0.15;
const SNAP_THRESHOLD = 0.0001;


// WHEEL

const WHEEL_SPEED = 0.001;


// CENTRE MESSAGE

const CENTRE_MESSAGE = "";
const CENTRE_MESSAGE_X = 0;
const CENTRE_MESSAGE_Y = 0;
const CENTRE_MESSAGE_FONT = "Archivo Black";
const CENTRE_MESSAGE_SIZE = 20;
const CENTRE_MESSAGE_WEIGHT = "normal";
const CENTRE_MESSAGE_LETTER_SPACING = 0;
const CENTRE_MESSAGE_COLOR = "#ffffff";
const CENTRE_MESSAGE_PULSE_ENABLED = true;
const CENTRE_MESSAGE_PULSE_COLOR = "#ff0000";
const CENTRE_MESSAGE_COLOR_PULSE_ENABLED = true;
const CENTRE_MESSAGE_PULSE_SPEED = 0.004;
const CENTRE_MESSAGE_MIN_SCALE = 0.85;
const CENTRE_MESSAGE_MAX_SCALE = 1.15;
const CENTRE_MESSAGE_OPACITY = 1;
const CENTRE_MESSAGE_ALIGN = "center";
const CENTRE_MESSAGE_BASELINE = "middle";


// ORIGINAL DESIGN SIZE

const BASE_RADIUS = 150;


// ============================================================
// MASTER SCALE
// ============================================================

function getBarrelScale() {
    return RADIUS / BASE_RADIUS;
}

function scale(value) {
    return value * getBarrelScale();
}


// ============================================================
// CANVAS
// ============================================================

const canvas = document.getElementById("canvas1");
const ctx = canvas.getContext("2d");

function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}

resizeCanvas();


// ============================================================
// STATE
// ============================================================

let rotation = 0;

try {
    const savedRotation = sessionStorage.getItem(
        "108ightHomeBarrelRotation"
    );

    if (savedRotation !== null) {
        rotation = Number(savedRotation);
        sessionStorage.removeItem("108ightHomeBarrelRotation");
    }
} catch (error) {
    console.warn("Could not restore homepage barrel rotation.", error);
}

let velocity = 0;


// BARREL POSITION

let barrelX = BARREL_OPEN_X();
let barrelTargetX = BARREL_OPEN_X();

let barrelCurrentY = BARREL_OPEN_Y();
let barrelTargetY = BARREL_OPEN_Y();


// ============================================================
// LOGIN TRANSITION
// ============================================================

let loginTransitionLocked = false;
let loginTransitionProgress = 0;

// Tracks whether the transition controller is actively
// supplying progress to the barrel.
let lastExternalProgressTime = 0;

window.get108ightBarrelTransitionState = function () {
    return {
        x: barrelX,
        y: barrelCurrentY,
        rotation: rotation
    };
};

window.get108ightBarrelTransitionProgress = function () {
    return loginTransitionProgress;
};

window.get108ightLoginBarrelTarget = function () {
    return {
        x: 0,
        y: 0
    };
};

window.begin108ightBarrelTransition = function () {
    loginTransitionLocked = true;
};

window.set108ightBarrelPosition = function (x, y) {
    loginTransitionLocked = true;
    barrelX = x;
    barrelCurrentY = y;
};

window.set108ightBarrelTransitionProgress = function (progress) {
    loginTransitionProgress = Math.max(
        0,
        Math.min(1, progress)
    );

    lastExternalProgressTime = performance.now();
};

window.finish108ightBarrelTransition = function () {
    loginTransitionLocked = false;

    selected = false;
    selectedIndex = -1;

    barrelTargetX = BARREL_OPEN_X();
    barrelTargetY = BARREL_OPEN_Y();

    dragging = false;
    snapping = false;
    clickedSnap = false;

    velocity = 0;

    manuallyControlled = false;
    autoRotationActive = AUTO_ROTATION_ENABLED;
};


// ============================================================
// SELECTED
// ============================================================

let selected = false;
let selectedIndex = -1;


// ============================================================
// AUTOMATIC ROTATION
// ============================================================

let autoRotationActive = AUTO_ROTATION_ENABLED;


// ============================================================
// MANUAL INTERACTION
// ============================================================

let manuallyControlled = false;


// ============================================================
// DRAG
// ============================================================

let dragging = false;
let dragMoved = false;
let lastMouseAngle = 0;


// ============================================================
// SNAP
// ============================================================

let snapping = false;
let snapTarget = 0;
let clickedSnap = false;


// ============================================================
// MOUSE
// ============================================================

let mouseX = 0;
let mouseY = 0;
let mouseInside = false;


// ============================================================
// LOGIN HOVER
// ============================================================

let loginBarrelScale = 1;
let loginBarrelHovered = false;


// ============================================================
// HIGHLIGHT
// ============================================================

const highlightSizes = [];


// ============================================================
// CENTRE MESSAGE
// ============================================================

let centrePulseTime = 0;


// ============================================================
// BARREL POSITION HELPERS
// ============================================================

function getBarrelX() {
    return barrelX;
}

function barrelY() {
    return barrelCurrentY;
}


// ============================================================
// OPEN / CLOSE
// ============================================================

function openBarrel() {
    selected = false;
    selectedIndex = -1;

    barrelTargetX = BARREL_OPEN_X();
    barrelTargetY = BARREL_OPEN_Y();

    dragging = false;
    snapping = false;
    clickedSnap = false;

    velocity = 0;

    manuallyControlled = false;
    autoRotationActive = AUTO_ROTATION_ENABLED;
}

function closeBarrel() {
    selected = true;

    barrelTargetX = BARREL_CLOSED_X;
    barrelTargetY = BARREL_SELECTED_Y();
}


// ============================================================
// RESTORE BARREL WHEN LEAVING PLAYLISTS
// ============================================================

const playlistScreenObserver = new MutationObserver(() => {
    if (
        !document.body.classList.contains("playlists-active") &&
        loginTransitionProgress === 0
    ) {
        openBarrel();
    }
});

playlistScreenObserver.observe(document.body, {
    attributes: true,
    attributeFilter: ["class"]
});


// ============================================================
// IMAGES
// ============================================================

const images = [];
let imageNumber = 1;

function loadImages() {
    const image = new Image();

    image.src =
        `${IMAGE_FOLDER}/${IMAGE_PREFIX}${imageNumber}${IMAGE_EXTENSION}`;

    image.onload = () => {
        images.push(image);
        imageNumber++;
        loadImages();
    };

    image.onerror = () => {
        console.log(`Loaded ${images.length} icons`);
        draw();
    };
}

loadImages();


// ============================================================
// HELPERS
// ============================================================

function getMouseAngle(x, y) {
    return Math.atan2(
        y - barrelY(),
        x - getBarrelX()
    );
}

function rotatePoint(x, y) {
    const cos = Math.cos(rotation);
    const sin = Math.sin(rotation);

    return {
        x: getBarrelX() + x * cos - y * sin,
        y: barrelY() + x * sin + y * cos
    };
}

function normalizeAngle(angle) {
    while (angle > Math.PI) {
        angle -= Math.PI * 2;
    }

    while (angle < -Math.PI) {
        angle += Math.PI * 2;
    }

    return angle;
}


// ============================================================
// GET ITEM GEOMETRY
// ============================================================

function getItem(index) {
    const step = Math.PI * 2 / POINTS;
    const angle = -Math.PI / 2 + index * step;

    const iconRadius =
        (BASE_RADIUS * INSET - ICON_POINT_DISTANCE) *
        getBarrelScale();

    return {
        angle,
        iconX: Math.cos(angle) * iconRadius,
        iconY: Math.sin(angle) * iconRadius,
        iconRadius
    };
}


// ============================================================
// LABEL POSITION
// ============================================================

function getLabelPosition(item, width) {
    const angle = item.angle;

    const distance =
        item.iconRadius +
        scale(LABEL_DISTANCE) +
        width / 2;

    return rotatePoint(
        Math.cos(angle) * distance,
        Math.sin(angle) * distance
    );
}


// ============================================================
// ROTATE SELECTED ITEM TO RIGHT MIDDLE
// ============================================================

function rotateItemToCentre(index) {
    const step = Math.PI * 2 / POINTS;

    const itemAngle = -Math.PI / 2 + index * step;
    const targetAngle = 0;

    const requiredRotation = targetAngle - itemAngle;

    const difference = normalizeAngle(
        requiredRotation - rotation
    );

    snapTarget = rotation + difference;

    snapping = true;
    clickedSnap = true;

    velocity = 0;
}


// ============================================================
// FIND HOVERED ITEM
// ============================================================

function getHoveredItem() {
    if (!mouseInside) {
        return -1;
    }

    for (let i = 0; i < POINTS; i++) {
        const item = getItem(i);

        const icon = rotatePoint(
            item.iconX,
            item.iconY
        );

        const iconDistance = Math.hypot(
            mouseX - icon.x,
            mouseY - icon.y
        );

        if (iconDistance <= scale(ICON_HOVER_RADIUS)) {
            return i;
        }

        const label = LABELS[i % LABELS.length];

        ctx.font =
            `${scale(LABEL_NORMAL_SIZE)}px "${LABEL_FONT}"`;

        const labelWidth = ctx.measureText(label).width;

        const labelPosition = getLabelPosition(
            item,
            labelWidth
        );

        if (
            mouseX >= labelPosition.x - labelWidth / 2 &&
            mouseX <= labelPosition.x + labelWidth / 2 &&
            mouseY >= labelPosition.y - scale(LABEL_HEIGHT) / 2 &&
            mouseY <= labelPosition.y + scale(LABEL_HEIGHT) / 2
        ) {
            return i;
        }
    }

    return -1;
}


// ============================================================
// GET BARREL SPIKES
// ============================================================

function getBarrelPoints() {
    const points = [];
    const spikeRadius = RADIUS * INSET;

    for (let i = 0; i < POINTS; i++) {
        const angle =
            -Math.PI / 2 +
            rotation +
            i * (Math.PI * 2 / POINTS);

        points.push({
            x: Math.cos(angle) * spikeRadius,
            y: Math.sin(angle) * spikeRadius
        });
    }

    return points;
}


// ============================================================
// COLOUR INTERPOLATION
// ============================================================

function interpolateColour(colour1, colour2, amount) {
    const c1 = colour1.replace("#", "");
    const c2 = colour2.replace("#", "");

    const r1 = parseInt(c1.substring(0, 2), 16);
    const g1 = parseInt(c1.substring(2, 4), 16);
    const b1 = parseInt(c1.substring(4, 6), 16);

    const r2 = parseInt(c2.substring(0, 2), 16);
    const g2 = parseInt(c2.substring(2, 4), 16);
    const b2 = parseInt(c2.substring(4, 6), 16);

    const r = Math.round(r1 + (r2 - r1) * amount);
    const g = Math.round(g1 + (g2 - g1) * amount);
    const b = Math.round(b1 + (b2 - b1) * amount);

    return `rgb(${r}, ${g}, ${b})`;
}


// ============================================================
// DRAW BARREL
// ============================================================

function drawBarrel() {
    const loginActive =
        document.body.classList.contains("login-active");

    const progress = loginTransitionProgress;

    const visualLogin =
        loginActive || progress > 0.0001;

    const points = getBarrelPoints();


    // --------------------------------------------------------
    // HOVER
    // --------------------------------------------------------

    if (loginActive && progress >= 0.999) {
        const distance = Math.hypot(
            mouseX - getBarrelX(),
            mouseY - barrelY()
        );

        const visualScale =
            LOGIN_BARREL_BASE_SCALE * loginBarrelScale;

        loginBarrelHovered =
            mouseInside &&
            distance <= RADIUS * INSET * visualScale;

    } else {
        loginBarrelHovered = false;
    }

    const hoverAmount =
        LOGIN_HOVER_SCALE / LOGIN_BARREL_BASE_SCALE;

    const hoverTarget = loginBarrelHovered
        ? hoverAmount
        : 1;

    loginBarrelScale +=
        (hoverTarget - loginBarrelScale) *
        LOGIN_HOVER_SPEED;

    if (!visualLogin) {
        loginBarrelScale = 1;
    }


    // --------------------------------------------------------
    // TRANSITIONAL APPEARANCE
    // --------------------------------------------------------

    const fill = visualLogin
        ? interpolateColour(
            BARREL_FILL,
            LOGIN_BARREL_FILL,
            progress
        )
        : BARREL_FILL;

    const stroke = visualLogin
        ? interpolateColour(
            BARREL_STROKE,
            LOGIN_BARREL_STROKE,
            progress
        )
        : BARREL_STROKE;

    const opacity =
        BARREL_OPACITY +
        (1 - BARREL_OPACITY) * progress;

    const baseScale =
        1 +
        (LOGIN_BARREL_BASE_SCALE - 1) * progress;

    const finalScale =
        baseScale * loginBarrelScale;


    // --------------------------------------------------------
    // DRAW SHAPE
    // --------------------------------------------------------

    ctx.save();

    ctx.translate(
        getBarrelX(),
        barrelY()
    );

    ctx.scale(finalScale, finalScale);

    ctx.beginPath();

    for (let i = 0; i < POINTS; i++) {
        const current = points[i];

        const next = points[
            (i + 1) % POINTS
        ];

        const dx = next.x - current.x;
        const dy = next.y - current.y;

        const length = Math.sqrt(dx * dx + dy * dy);

        const dirX = dx / length;
        const dirY = dy / length;

        const normalX = -dirY;
        const normalY = dirX;

        const controlDistance = length * 0.30;

        const control1 = {
            x: current.x + dirX * controlDistance,
            y: current.y + dirY * controlDistance
        };

        const control2 = {
            x: next.x - dirX * controlDistance,
            y: next.y - dirY * controlDistance
        };

        control1.x += normalX * scale(EDGE_CURVE);
        control1.y += normalY * scale(EDGE_CURVE);

        control2.x += normalX * scale(EDGE_CURVE);
        control2.y += normalY * scale(EDGE_CURVE);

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


    // --------------------------------------------------------
    // APPLY APPEARANCE
    // --------------------------------------------------------

    ctx.globalAlpha = opacity;
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;

    // Keep the outline from becoming excessively thick
    // when the barrel grows during the login transition.
    ctx.lineWidth =
        scale(BARREL_LINE_WIDTH) / finalScale;

    ctx.fill();
    ctx.stroke();

    ctx.restore();
}


// ============================================================
// DRAW ICON
// ============================================================

function drawIcon(image, x, y, size) {
    if (!image) {
        return;
    }

    ctx.setTransform(1, 0, 0, 1, 0, 0);

    ctx.save();
    ctx.translate(x, y);

    ctx.beginPath();
    ctx.arc(0, 0, size / 2, 0, Math.PI * 2);
    ctx.clip();

    ctx.drawImage(
        image,
        -size / 2,
        -size / 2,
        size,
        size
    );

    ctx.restore();
}


// ============================================================
// DRAW LABEL
// ============================================================

function drawLabel(text, x, y, size, highlighted) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);

    ctx.save();

    ctx.fillStyle = "white";

    ctx.font = highlighted
        ? `bold ${size}px "${LABEL_FONT}"`
        : `${size}px "${LABEL_FONT}"`;

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    ctx.fillText(text, x, y);

    ctx.restore();
}


// ============================================================
// DRAW CENTRE MESSAGE
// ============================================================

function drawCentreMessage() {
    if (!CENTRE_MESSAGE || CENTRE_MESSAGE.length === 0) {
        return;
    }

    let pulseScale = 1;
    let colour = CENTRE_MESSAGE_COLOR;

    if (CENTRE_MESSAGE_PULSE_ENABLED) {
        const wave =
            (Math.sin(
                centrePulseTime * CENTRE_MESSAGE_PULSE_SPEED
            ) + 1) / 2;

        pulseScale =
            CENTRE_MESSAGE_MIN_SCALE +
            (CENTRE_MESSAGE_MAX_SCALE - CENTRE_MESSAGE_MIN_SCALE) *
            wave;

        if (CENTRE_MESSAGE_COLOR_PULSE_ENABLED) {
            colour = interpolateColour(
                CENTRE_MESSAGE_COLOR,
                CENTRE_MESSAGE_PULSE_COLOR,
                wave
            );
        }
    }

    const finalSize =
        scale(CENTRE_MESSAGE_SIZE) * pulseScale;

    const x =
        getBarrelX() + scale(CENTRE_MESSAGE_X);

    const y =
        barrelY() + scale(CENTRE_MESSAGE_Y);

    ctx.setTransform(1, 0, 0, 1, 0, 0);

    ctx.save();

    ctx.globalAlpha = CENTRE_MESSAGE_OPACITY;
    ctx.fillStyle = colour;

    ctx.font =
        `${CENTRE_MESSAGE_WEIGHT} ${finalSize}px "${CENTRE_MESSAGE_FONT}"`;

    ctx.textAlign = CENTRE_MESSAGE_ALIGN;
    ctx.textBaseline = CENTRE_MESSAGE_BASELINE;

    if (CENTRE_MESSAGE_LETTER_SPACING === 0) {
        const lines = CENTRE_MESSAGE.split("\n");
        const lineHeight = finalSize * 1.2;

        lines.forEach((line, index) => {
            ctx.fillText(
                line,
                x,
                y + (
                    index - (lines.length - 1) / 2
                ) * lineHeight
            );
        });

    } else {
        drawSpacedText(
            CENTRE_MESSAGE,
            x,
            y,
            CENTRE_MESSAGE_LETTER_SPACING * getBarrelScale()
        );
    }

    ctx.restore();
}


// ============================================================
// DRAW SPACED TEXT
// ============================================================

function drawSpacedText(text, x, y, spacing) {
    let totalWidth = 0;
    const widths = [];

    for (let i = 0; i < text.length; i++) {
        const width = ctx.measureText(text[i]).width;

        widths.push(width);
        totalWidth += width;
    }

    totalWidth += spacing * (text.length - 1);

    let currentX = x - totalWidth / 2;

    for (let i = 0; i < text.length; i++) {
        ctx.textAlign = "left";

        ctx.fillText(
            text[i],
            currentX,
            y
        );

        currentX += widths[i] + spacing;
    }
}


// ============================================================
// DRAW ICONS + LABELS
// ============================================================

function drawItems() {
    const hoveredIndex = getHoveredItem();
    const centreY = barrelY();

    for (let i = 0; i < POINTS; i++) {
        const item = getItem(i);

        const icon = rotatePoint(
            item.iconX,
            item.iconY
        );

        const rightSide =
            icon.x > getBarrelX();

        const atCentre =
            Math.abs(icon.y - centreY) <=
            scale(ICON_HOVER_RADIUS);

        const centreHighlighted =
            rightSide && atCentre;

        const highlighted =
            i === hoveredIndex || centreHighlighted;

        const targetSize = highlighted
            ? scale(ICON_HIGHLIGHT_SIZE)
            : scale(ICON_NORMAL_SIZE);

        if (highlightSizes[i] === undefined) {
            highlightSizes[i] = scale(ICON_NORMAL_SIZE);
        }

        const difference =
            targetSize - highlightSizes[i];

        highlightSizes[i] +=
            difference * HIGHLIGHT_SPEED;

        if (Math.abs(difference) < 0.05) {
            highlightSizes[i] = targetSize;
        }

        const iconSize = highlightSizes[i];

        const image = images.length
            ? images[i % images.length]
            : null;

        drawIcon(
            image,
            icon.x,
            icon.y,
            iconSize
        );

        const label = LABELS[i % LABELS.length];

        ctx.font = highlighted
            ? `bold ${scale(LABEL_HIGHLIGHT_SIZE)}px "${LABEL_FONT}"`
            : `${scale(LABEL_NORMAL_SIZE)}px "${LABEL_FONT}"`;

        const labelWidth = ctx.measureText(label).width;

        const labelPosition = getLabelPosition(
            item,
            labelWidth
        );

        const normalIconSize = scale(ICON_NORMAL_SIZE);
        const highlightIconSize = scale(ICON_HIGHLIGHT_SIZE);

        const labelSize =
            scale(LABEL_NORMAL_SIZE) +
            (
                (iconSize - normalIconSize) /
                (highlightIconSize - normalIconSize)
            ) *
            (
                scale(LABEL_HIGHLIGHT_SIZE) -
                scale(LABEL_NORMAL_SIZE)
            );

        drawLabel(
            label,
            labelPosition.x,
            labelPosition.y,
            labelSize,
            highlighted
        );
    }

    ctx.setTransform(1, 0, 0, 1, 0, 0);
}


// ============================================================
// DRAW EVERYTHING
// ============================================================

function draw() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);

    ctx.clearRect(
        0,
        0,
        canvas.width,
        canvas.height
    );

    drawBarrel();

    if (!document.body.classList.contains("login-active")) {
        drawItems();
        drawCentreMessage();
    }
}


// ============================================================
// MOUSE DOWN
// ============================================================

canvas.addEventListener("mousedown", e => {
    if (document.body.classList.contains("login-active")) {
        return;
    }

    const rect = canvas.getBoundingClientRect();

    mouseX = e.clientX - rect.left;
    mouseY = e.clientY - rect.top;

    mouseInside = true;

    if (selected) {
        const clickedIndex = getHoveredItem();

        if (clickedIndex !== -1) {
            dragging = false;
            dragMoved = false;
            return;
        }
    }

    const distance = Math.hypot(
        mouseX - getBarrelX(),
        mouseY - barrelY()
    );

    if (distance > RADIUS * INSET) {
        return;
    }

    manuallyControlled = true;
    autoRotationActive = false;

    dragging = true;
    dragMoved = false;

    snapping = false;
    clickedSnap = false;

    velocity = 0;

    lastMouseAngle = getMouseAngle(
        mouseX,
        mouseY
    );
});


// ============================================================
// MOUSE MOVE
// ============================================================

canvas.addEventListener("mousemove", e => {
    const rect = canvas.getBoundingClientRect();

    mouseX = e.clientX - rect.left;
    mouseY = e.clientY - rect.top;

    mouseInside = true;

    if (document.body.classList.contains("login-active")) {
        return;
    }

    if (!dragging) {
        return;
    }

    const currentAngle = getMouseAngle(
        mouseX,
        mouseY
    );

    const difference = normalizeAngle(
        currentAngle - lastMouseAngle
    );

    rotation += difference;
    velocity = difference;
    lastMouseAngle = currentAngle;

    if (Math.abs(difference) > DRAG_THRESHOLD) {
        dragMoved = true;
    }
});


// ============================================================
// MOUSE UP
// ============================================================

function stopDragging() {
    dragging = false;
}

canvas.addEventListener("mouseup", stopDragging);
window.addEventListener("mouseup", stopDragging);


// ============================================================
// MOUSE LEAVE
// ============================================================

canvas.addEventListener("mouseleave", () => {
    mouseInside = false;
});


// ============================================================
// CLICK
// ============================================================

canvas.addEventListener("click", e => {
    if (document.body.classList.contains("login-active")) {
        return;
    }

    if (dragMoved) {
        dragMoved = false;
        return;
    }

    const rect = canvas.getBoundingClientRect();

    mouseX = e.clientX - rect.left;
    mouseY = e.clientY - rect.top;

    mouseInside = true;

    const index = getHoveredItem();

    if (index !== -1) {
        selectedIndex = index;
        selected = true;

        barrelTargetX = BARREL_CLOSED_X;
        barrelTargetY = BARREL_SELECTED_Y();

        manuallyControlled = false;
        autoRotationActive = false;

        dragging = false;
        snapping = false;
        clickedSnap = false;

        velocity = 0;

        rotateItemToCentre(index);

        if (LABELS[index] === "LOGIN") {
            window.open108ightLogin();
            return;
        }

        if (LABELS[index] === "GALLERY") {
            window.location.href = "gallery.html";
            return;
        }

        if (LABELS[index] === "PLAYLISTS") {
            if (window.open108ightPlaylists) {
                window.open108ightPlaylists();
            }

            return;
        }

        return;
    }

    if (selected) {
        selected = false;
        selectedIndex = -1;

        barrelTargetX = BARREL_OPEN_X();
        barrelTargetY = BARREL_OPEN_Y();

        snapping = false;
        clickedSnap = false;

        velocity = 0;

        manuallyControlled = false;
        autoRotationActive = AUTO_ROTATION_ENABLED;

        return;
    }

    openBarrel();
});


// ============================================================
// WHEEL
// ============================================================

canvas.addEventListener("wheel", e => {
    if (document.body.classList.contains("login-active")) {
        e.preventDefault();
        return;
    }

    e.preventDefault();

    manuallyControlled = true;
    autoRotationActive = false;

    snapping = false;
    clickedSnap = false;

    velocity = 0;

    rotation -= e.deltaY * WHEEL_SPEED;

}, {
    passive: false
});


// ============================================================
// ANIMATION
// ============================================================

let lastTime = performance.now();

function animate(time) {
    const deltaTime =
        (time - lastTime) / 16.6667;

    lastTime = time;

    if (CENTRE_MESSAGE_PULSE_ENABLED) {
        centrePulseTime += deltaTime * 16.6667;
    }


    // --------------------------------------------------------
    // LOGIN APPEARANCE FALLBACK
    // --------------------------------------------------------

    // If login-transition.js is actively sending progress,
    // allow it to control the transition.
    //
    // If it stops sending progress, smoothly animate the
    // appearance using the login-active class instead.

    const externalProgressIsActive =
        performance.now() - lastExternalProgressTime < 120;

    if (!externalProgressIsActive) {
        const loginTarget =
            document.body.classList.contains("login-active")
                ? 1
                : 0;

        loginTransitionProgress +=
            (loginTarget - loginTransitionProgress) * 0.045;

        if (
            Math.abs(loginTarget - loginTransitionProgress) < 0.001
        ) {
            loginTransitionProgress = loginTarget;
        }
    }


    // --------------------------------------------------------
    // BARREL MOVEMENT
    // --------------------------------------------------------

    if (!loginTransitionLocked) {
        const targetX =
            barrelTargetX === BARREL_CLOSED_X
                ? BARREL_CLOSED_X
                : BARREL_OPEN_X();

        barrelX +=
            (targetX - barrelX) * BARREL_MOVE_SPEED;

        barrelCurrentY +=
            (barrelTargetY - barrelCurrentY) *
            BARREL_MOVE_SPEED;
    }


    // --------------------------------------------------------
    // AUTOMATIC ROTATION
    // --------------------------------------------------------

    const loginActive =
        document.body.classList.contains("login-active");

    const transitioningLogin =
        loginTransitionProgress > 0.0001;

    if (
        (
            !selected &&
            !dragging &&
            !snapping &&
            autoRotationActive &&
            AUTO_ROTATION_ENABLED
        ) ||
        loginActive ||
        transitioningLogin
    ) {
        rotation += AUTO_ROTATION_SPEED * deltaTime;
    }


    // --------------------------------------------------------
    // MOMENTUM
    // --------------------------------------------------------

    if (
        manuallyControlled &&
        !dragging &&
        !snapping &&
        !loginActive &&
        !transitioningLogin
    ) {
        rotation += velocity * deltaTime;

        velocity *= Math.pow(
            FRICTION,
            deltaTime
        );

        if (Math.abs(velocity) < MIN_VELOCITY) {
            velocity = 0;

            if (!clickedSnap) {
                const step = Math.PI * 2 / POINTS;

                let nearestIndex = 0;
                let smallestDifference = Infinity;

                for (let i = 0; i < POINTS; i++) {
                    const itemAngle =
                        -Math.PI / 2 + i * step;

                    const requiredRotation = -itemAngle;

                    const difference = Math.abs(
                        normalizeAngle(
                            requiredRotation - rotation
                        )
                    );

                    if (difference < smallestDifference) {
                        smallestDifference = difference;
                        nearestIndex = i;
                    }
                }

                const nearestItemAngle =
                    -Math.PI / 2 + nearestIndex * step;

                snapTarget = -nearestItemAngle;
                snapping = true;
            }
        }
    }


    // --------------------------------------------------------
    // SNAP
    // --------------------------------------------------------

    if (
        !dragging &&
        snapping &&
        !loginActive &&
        !transitioningLogin
    ) {
        const difference = normalizeAngle(
            snapTarget - rotation
        );

        rotation += difference * SNAP_SPEED;

        if (Math.abs(difference) < SNAP_THRESHOLD) {
            rotation = snapTarget;
            snapping = false;
        }
    }


    // --------------------------------------------------------
    // DRAW
    // --------------------------------------------------------

    draw();

    requestAnimationFrame(animate);
}

requestAnimationFrame(animate);


// ============================================================
// RESIZE
// ============================================================

window.addEventListener("resize", () => {
    resizeCanvas();

    if (!loginTransitionLocked) {
        barrelTargetX = BARREL_OPEN_X();
        barrelTargetY = BARREL_OPEN_Y();
    }

    draw();
});
