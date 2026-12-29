
/* ============================================================
   108IGHT — SMOOTH LOGIN TRANSITION
   Controls the real homepage barrel.
============================================================ */

(() => {

    // --------------------------------------------------------
    // SETTINGS
    // --------------------------------------------------------

    const DURATION = 1200;

    let transitioning = false;
    let loginOpen = false;
    let animationFrame = null;


    // --------------------------------------------------------
    // SMOOTH EASING
    // --------------------------------------------------------

    function ease(t) {
        return t < 0.5
            ? 4 * t * t * t
            : 1 - Math.pow(-2 * t + 2, 3) / 2;
    }


    // --------------------------------------------------------
    // GET CURRENT BARREL POSITION
    // --------------------------------------------------------

    function getBarrelPosition() {
        if (
            typeof window.get108ightBarrelTransitionState ===
            "function"
        ) {
            return window.get108ightBarrelTransitionState();
        }

        return {
            x: window.innerWidth / 2,
            y: window.innerHeight / 2
        };
    }


    // --------------------------------------------------------
    // GET CURRENT TRANSITION PROGRESS
    // --------------------------------------------------------

    function getProgress() {
        if (
            typeof window.get108ightBarrelTransitionProgress ===
            "function"
        ) {
            return window.get108ightBarrelTransitionProgress();
        }

        return 0;
    }


    // --------------------------------------------------------
    // ANIMATE POSITION + APPEARANCE TOGETHER
    // --------------------------------------------------------

    function animateBarrel(
        targetX,
        targetY,
        targetProgress,
        callback
    ) {

        if (animationFrame !== null) {
            cancelAnimationFrame(animationFrame);
            animationFrame = null;
        }

        const start = getBarrelPosition();

        const startX = start.x;
        const startY = start.y;

        const startProgress = getProgress();

        const startTime = performance.now();


        function frame(now) {
            const progress = Math.min(
                (now - startTime) / DURATION,
                1
            );

            const amount = ease(progress);

            // Position follows the same easing curve.

            const x =
                startX + (targetX - startX) * amount;

            const y =
                startY + (targetY - startY) * amount;

            // Appearance follows that exact same curve.

            const visualProgress =
                startProgress +
                (targetProgress - startProgress) * amount;


            window.set108ightBarrelPosition(x, y);

            window.set108ightBarrelTransitionProgress(
                visualProgress
            );


            if (progress < 1) {
                animationFrame = requestAnimationFrame(frame);

            } else {
                animationFrame = null;

                window.set108ightBarrelPosition(
                    targetX,
                    targetY
                );

                window.set108ightBarrelTransitionProgress(
                    targetProgress
                );

                callback?.();
            }
        }


        animationFrame = requestAnimationFrame(frame);
    }


    // ========================================================
    // OPEN LOGIN
    // ========================================================

    window.open108ightLogin = function () {
        if (transitioning || loginOpen) return;

        const screen = document.getElementById("login-screen");

        if (!screen) {
            console.error("108IGHT: Login screen not found.");
            return;
        }

        transitioning = true;
        loginOpen = true;


        // Lock the real homepage barrel.

        if (
            typeof window.begin108ightBarrelTransition ===
            "function"
        ) {
            window.begin108ightBarrelTransition();
        }


        // Reveal the login interface.
        // Its CSS opacity transitions will fade it in.

        document.body.classList.add("login-active");

        screen.setAttribute("aria-hidden", "false");


        // Get the top-left destination.

        const target =
            typeof window.get108ightLoginBarrelTarget ===
            "function"
                ? window.get108ightLoginBarrelTarget()
                : {
                    x: 0,
                    y: 0
                };


        // Move, grow and recolour the barrel together.

        animateBarrel(
            target.x,
            target.y,
            1,
            () => {
                transitioning = false;
            }
        );
    };


    // ========================================================
    // CLOSE LOGIN
    // ========================================================

    window.close108ightLogin = function () {
        if (transitioning || !loginOpen) return;

        transitioning = true;
        loginOpen = false;

        const screen = document.getElementById("login-screen");


        // Fade out the login interface.

        document.body.classList.remove("login-active");

        if (screen) {
            screen.setAttribute("aria-hidden", "true");
        }


        // Return the barrel and reverse its appearance
        // using the same smooth animation.

        animateBarrel(
            window.innerWidth / 2,
            window.innerHeight / 2,
            0,
            () => {

                if (
                    typeof window.finish108ightBarrelTransition ===
                    "function"
                ) {
                    window.finish108ightBarrelTransition();
                }

                transitioning = false;
            }
        );
    };


    // ========================================================
    // CLICKING OUTSIDE LOGIN
    // ========================================================

    document.addEventListener("click", event => {
        if (!loginOpen || transitioning) return;

        // The back button should also close the login screen.

        if (event.target.closest("#back-home")) {
            event.preventDefault();
            window.close108ightLogin();
            return;
        }

        // Clicks inside the login container do nothing.

        if (event.target.closest(".auth-container")) {
            return;
        }

        // Clicking anywhere else closes login.

        event.preventDefault();

        window.close108ightLogin();
    });


    // ========================================================
    // ESCAPE KEY
    // ========================================================

    document.addEventListener("keydown", event => {
        if (
            event.key === "Escape" &&
            loginOpen &&
            !transitioning
        ) {
            window.close108ightLogin();
        }
    });

})();
