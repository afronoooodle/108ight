
/* ============================================================
   108IGHT — REAL HOMEPAGE BARREL LOGIN TRANSITION
============================================================ */

(() => {

    const DURATION = 900;

    let transitioning = false;
    let loginOpen = false;
    let animationFrame = null;

    const ease = t => {

        // Smooth ease-in-out.

        return t < 0.5
            ? 4 * t * t * t
            : 1 - Math.pow(-2 * t + 2, 3) / 2;

    };


    function getBarrelPosition() {

        if (
            typeof window.get108ightBarrelTransitionState === "function"
        ) {

            return window.get108ightBarrelTransitionState();

        }

        return {
            x: window.innerWidth / 2,
            y: window.innerHeight / 2
        };

    }


    function animateBarrel(targetX, targetY, callback) {

        if (animationFrame !== null) {
            cancelAnimationFrame(animationFrame);
            animationFrame = null;
        }

        const start = getBarrelPosition();

        const startX = start.x;
        const startY = start.y;

        const startTime = performance.now();


        function frame(now) {

            const progress = Math.min(
                (now - startTime) / DURATION,
                1
            );

            const amount = ease(progress);

            const x =
                startX + (targetX - startX) * amount;

            const y =
                startY + (targetY - startY) * amount;


            window.set108ightBarrelPosition(x, y);


            if (progress < 1) {

                animationFrame = requestAnimationFrame(frame);

            } else {

                animationFrame = null;

                window.set108ightBarrelPosition(targetX, targetY);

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


        // Lock the actual homepage barrel.

        if (typeof window.begin108ightBarrelTransition === "function") {
            window.begin108ightBarrelTransition();
        }


        // Reveal login interface.

        document.body.classList.add("login-active");

        screen.setAttribute("aria-hidden", "false");


        // Get the top-left position from the actual barrel settings.

        const target =
            typeof window.get108ightLoginBarrelTarget === "function"
                ? window.get108ightLoginBarrelTarget()
                : {
                    x: 250,
                    y: 270
                };


        // Move the original barrel.

        animateBarrel(
            target.x,
            target.y,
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


        // Begin fading out the login interface.

        document.body.classList.remove("login-active");

        if (screen) {
            screen.setAttribute("aria-hidden", "true");
        }


        // Return the original barrel to the homepage centre.

        animateBarrel(
            window.innerWidth / 2,
            window.innerHeight / 2,
            () => {

                if (
                    typeof window.finish108ightBarrelTransition === "function"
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


        // Anything inside the login container is not a click-off.

        if (event.target.closest(".auth-container")) {
            return;
        }


        // Clicking anywhere else returns to the homepage.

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
