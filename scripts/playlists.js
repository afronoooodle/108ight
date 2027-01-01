
/* ============================================================
   108IGHT — FULL-SCREEN MUSIC + PLAYLIST SYSTEM
   Supabase playlists, editable queue, artists and track durations
============================================================ */

(() => {
    "use strict";

    // ========================================================
    // MUSIC LIBRARY
    // BEST FRIEND IS THE FIRST TRACK IN THE DEFAULT QUEUE.
    // ========================================================

    const tracks = [
        "ANTBOOGER - BEST FRIEND (PROD.UTAH).mp3",
        "ANTBOOGER - BASEBALL BAT.mp3",
        "ANTBOOGER - BLACK TRUCK.mp3",
        "ANTBOOGER - DELIVERY GUY (PROD.glinkli).mp3",
        "ANTBOOGER - FIE FIE FIE (prod. tenshi x 5starrzoutfive).mp3",
        "ANTBOOGER - HOA (prod. splurcetti).mp3",
        "ANTBOOGER - In the next life [snorkatje].mp3",
        "ANTBOOGER - LANE [kayoki & ANTBOOGER ].mp3",
        "ANTBOOGER - MAC AND CHEESE.mp3",
        "ANTBOOGER - MARTYR W:inamorgue (PROD. Kaiso x MANDUMÈ).mp3",
        "ANTBOOGER - NEEDED YOU (PROD. UTAH).mp3",
        "ANTBOOGER - REVERANCE.mp3",
        "ANTBOOGER - SKY POLICE (PROD.CYRUSXO).mp3",
        "ANTBOOGER - TAY KEITH (PROD. ALOA X BINA).mp3",
        "ANTBOOGER - THE BALLAD OF A MOONCALF (prod. by @NewWav_ ).mp3",
        "ANTBOOGER - TMZ.mp3",
        "ANTBOOGER - Y U COMING FAST (prod. tenshi x derealization).mp3",
        "ANTBOOGER - all i want [snorkatje].mp3",
        "ANTBOOGER - doom doom doom (prod. fukkmetta).mp3",
        "ANTBOOGER - hoed (prod.findx).mp3",
        "ANTBOOGER - i don’t know what it feels like to be sober [snorkatje].mp3",
        "ANTBOOGER - lemon squeese [luvvhate & birdbusinness ].mp3",
        "ANTBOOGER - mamasita (prod.xansays).mp3",
        "ANTBOOGER - outside [snorkatje].mp3",
        "ANTBOOGER - pakistan(prod. Ochoo).mp3",
        "ANTBOOGER - party rockers (prod.bakablitz).mp3",
        "ANTBOOGER - side doe [snorkatje].mp3",
        "ANTBOOGER - snow globe.mp3",
        "ANTBOOGER - tmz [snorkatje].mp3",
        "ANTBOOGER - wya [snorkatje].mp3",
        "ANTBOOGER - yoh (prod. tenshi x 333synx).mp3"
    ];

    // Edit this list when you add more artists.
    const artists = ["ANTBOOGER"];

    // ========================================================
    // SUPABASE
    // ========================================================

    const SUPABASE_URL =
        "https://zbgiyrqzrxqgasfkxdwr.supabase.co";

    const SUPABASE_ANON_KEY =
        "sb_publishable_hTPbRPuHXSc57Qpe5iU5tw_1bobphFu";

    const supabaseClient =
        window.__108IGHT_SUPABASE_CLIENT ||
        (
            window.supabase
                ? window.supabase.createClient(
                    SUPABASE_URL,
                    SUPABASE_ANON_KEY
                )
                : null
        );

    // ========================================================
    // STATE
    // ========================================================

    let currentIndex = 0;
    let currentView = "menu";
    let selectedArtist = null;
    let selectedPlaylistId = null;
    let addingSongsToPlaylist = false;

    let isActive = false;
    let isShuffle = false;
    let isRepeat = false;

    let audio = null;

    // The queue is separate from the complete music library.
    let queue = [...tracks];
    let queuePosition = 0;

    let currentUser = null;
    let playlists = [];
    let playlistsLoading = false;
    let playlistRequestId = 0;
    let playlistLoadError = null;

    // Actual MP3 durations, loaded from metadata.
    const trackDurations = new Map();
    const durationPromises = new Map();

    let pixelFrame = null;
    let pixelCanvas = null;
    let pixelContext = null;
    let smallCanvas = null;
    let smallContext = null;

    const video = document.getElementById("background-video");

    // ========================================================
    // GENERAL HELPERS
    // ========================================================

    function trackTitle(filename) {
        return filename.replace(/\.mp3$/i, "").trim();
    }

    function artistTrackTitle(filename, artist) {
        return filename
            .replace(new RegExp("^" + escapeRegExp(artist) + "\\s*-\\s*", "i"), "")
            .trim();
    }

    function escapeRegExp(value) {
        return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    }

    function escapeHTML(value) {
        return String(value).replace(/[&<>"']/g, character => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[character]);
    }

    function formatTime(seconds) {
        if (!Number.isFinite(seconds) || seconds < 0) return "0:00";

        const hours = Math.floor(seconds / 3600);
        const minutes = Math.floor((seconds % 3600) / 60);
        const remaining = Math.floor(seconds % 60);

        if (hours > 0) {
            return `${hours}:${String(minutes).padStart(2, "0")}:${String(remaining).padStart(2, "0")}`;
        }

        return `${minutes}:${String(remaining).padStart(2, "0")}`;
    }

    function getTrackIndex(filename) {
        return tracks.indexOf(filename);
    }

    function getTrackSource(filename) {
        return `/108ight/assets/music/${encodeURIComponent(filename)}`;
    }

    function getPlaylistById(id) {
        return playlists.find(playlist => playlist.id === id);
    }

    function getTotalDuration(songList) {
        let total = 0;

        for (const filename of songList) {
            const duration = trackDurations.get(filename);

            if (!Number.isFinite(duration)) {
                return null;
            }

            total += duration;
        }

        return total;
    }

    // ========================================================
    // LOAD REAL MP3 DURATIONS
    // Uses metadata-only audio probes, not another player.
    // ========================================================

    function loadTrackDuration(filename) {
        if (trackDurations.has(filename)) {
            return Promise.resolve(trackDurations.get(filename));
        }

        if (durationPromises.has(filename)) {
            return durationPromises.get(filename);
        }

        const promise = new Promise(resolve => {
            const probe = new Audio();

            probe.preload = "metadata";
            probe.src = getTrackSource(filename);

            const finish = duration => {
                if (Number.isFinite(duration) && duration > 0) {
                    trackDurations.set(filename, duration);
                    resolve(duration);
                } else {
                    resolve(null);
                }

                probe.removeAttribute("src");
                probe.load();

                durationPromises.delete(filename);
                refreshVisibleDurations();
            };

            probe.addEventListener("loadedmetadata", () => {
                finish(probe.duration);
            }, { once: true });

            probe.addEventListener("error", () => {
                finish(null);
            }, { once: true });

            probe.load();
        });

        durationPromises.set(filename, promise);

        return promise;
    }

    function loadAllDurations() {
        tracks.forEach(filename => {
            loadTrackDuration(filename);
        });
    }

    function refreshVisibleDurations() {
        document.querySelectorAll("[data-duration-track]").forEach(element => {
            const filename = element.dataset.durationTrack;
            const duration = trackDurations.get(filename);

            element.textContent = Number.isFinite(duration)
                ? formatTime(duration)
                : "--:--";
        });

        const totalElement = document.getElementById("playlist-total-duration");

        if (totalElement) {
            const total = getTotalDuration(queue);

            totalElement.textContent = total === null
                ? "Calculating duration..."
                : formatTime(total);
        }

        const queueStats = document.getElementById("playlist-queue-stats");

        if (queueStats) {
            const total = getTotalDuration(queue);

            queueStats.textContent =
                `${queue.length} songs · ${total === null ? "Calculating..." : formatTime(total)}`;
        }

        document.querySelectorAll("[data-playlist-duration]").forEach(element => {
            const playlist = getPlaylistById(element.dataset.playlistDuration);

            if (!playlist) return;

            const total = getTotalDuration(playlist.tracks || []);

            element.textContent = total === null
                ? "Calculating..."
                : formatTime(total);
        });
    }

    // ========================================================
    // CREATE INTERFACE
    // ========================================================

    function createInterface() {
        if (document.getElementById("playlists-screen")) return;

        const screen = document.createElement("main");
        screen.id = "playlists-screen";

        screen.innerHTML = `
            <div class="playlist-interface">

                <header class="playlist-topbar">
                    <div class="playlist-topbar-left">
                        <button
                            id="playlist-global-back"
                            class="playlist-global-back"
                            type="button"
                            aria-label="Go back"
                        >
                            <span class="playlist-global-back-arrow">›</span>
                        </button>

                        <div class="playlist-brand">Music</div>
                    </div>

                    <div class="playlist-status">
                        <span title="Playing">▶</span>
                        <span title="Headphones">♫</span>
                        <span title="Connected">◉</span>
                        <span class="playlist-battery">
                            <span class="playlist-battery-level"></span>
                        </span>
                        <span>99%</span>
                    </div>
                </header>

                <section class="playlist-main">

                    <nav class="playlist-menu" id="playlist-menu">
                        <button class="playlist-menu-item active" data-menu-view="all-songs">
                            <span>All Songs</span><span>›</span>
                        </button>

                        <button class="playlist-menu-item" data-menu-view="playlists">
                            <span>Playlists</span><span>›</span>
                        </button>

                        <button class="playlist-menu-item" data-menu-view="artists">
                            <span>Artists</span><span>›</span>
                        </button>

                        <button class="playlist-menu-item" data-menu-view="albums">
                            <span>Albums</span><span>›</span>
                        </button>

                        <button class="playlist-menu-item" data-menu-view="genres">
                            <span>Genres</span><span>›</span>
                        </button>

                        <button class="playlist-menu-item" data-menu-view="queue">
                            <span>Current Queue</span><span>›</span>
                        </button>

                        <button class="playlist-menu-item" data-menu-view="search">
                            <span>Search</span><span>›</span>
                        </button>
                    </nav>

                    <section class="playlist-content" id="playlist-content">

                        <div class="playlist-view-heading" id="playlist-view-heading">
                            108IGHT
                        </div>

                        <p class="playlist-view-description" id="playlist-view-description">
                            Select a music category.
                        </p>

                        <input
                            id="playlist-search"
                            class="playlist-search"
                            type="search"
                            placeholder="Search songs..."
                            autocomplete="off"
                            hidden
                        >

                        <div class="playlist-track-list" id="playlist-track-list" hidden></div>

                        <button id="playlist-view-back" class="playlist-view-back" hidden>
                            ‹ BACK TO MUSIC
                        </button>

                    </section>

                </section>

            </div>
        `;

        document.body.appendChild(screen);

        createAudio();
        createPixelCanvas();
        connectControls();
        connectMenu();

        loadAllDurations();
        loadUserPlaylists();
    }

    // ========================================================
    // MENU NAVIGATION
    // ========================================================

    function exitPlaylistScreen() {
    if (window.navigate108ight) {
        window.navigate108ight("/");
    } else {
        window.render108ightPlaylists(false);
    }
}

function navigateBack() {
    if (!isActive) return;

    // Detail → its parent category.
    if (currentView === "artist-detail") {
        selectedArtist = null;
        openMenuView("artists");
        return;
    }

    if (currentView === "playlist-detail") {
        selectedPlaylistId = null;
        addingSongsToPlaylist = false;
        openMenuView("playlists");
        return;
    }

    // Category → main menu.
    if (currentView !== "menu") {
        openMenuView("menu");
        return;
    }

    // Main menu → homepage.
    exitPlaylistScreen();
}

    function connectMenu() {
        const menu = document.getElementById("playlist-menu");

        menu.addEventListener("click", event => {
            const item = event.target.closest("[data-menu-view]");
            if (!item) return;

            openMenuView(item.dataset.menuView);
        });

       document.getElementById("playlist-view-back")
    .addEventListener("click", navigateBack);

document.getElementById("playlist-global-back")
    .addEventListener("click", navigateBack);

// Clicking empty space navigates back one level.
// Interactive elements retain their normal behaviour.
const screen = document.getElementById("playlists-screen");

screen.addEventListener("click", event => {
    const interactiveElement = event.target.closest(
        "button, a, input, textarea, select, [contenteditable='true']"
    );

    if (interactiveElement) return;

    navigateBack();
});

        const search = document.getElementById("playlist-search");

        search.addEventListener("input", () => {
            const query = search.value.toLowerCase().trim();

            document.querySelectorAll(".playlist-track-row").forEach(row => {
                const searchableText = (
                    row.dataset.searchText || row.textContent
                ).toLowerCase();

                row.hidden = !searchableText.includes(query);
            });
        });

        const list = document.getElementById("playlist-track-list");

        list.addEventListener("click", handleListClick);

        openMenuView("menu");
    }

    function openMenuView(view) {
        currentView = view;

        const screen = document.getElementById("playlists-screen");
        const heading = document.getElementById("playlist-view-heading");
        const description = document.getElementById("playlist-view-description");
        const list = document.getElementById("playlist-track-list");
        const search = document.getElementById("playlist-search");
        const back = document.getElementById("playlist-view-back");

        document.querySelectorAll(".playlist-menu-item").forEach(item => {
            item.classList.toggle(
                "active",
                item.dataset.menuView === (view === "menu" ? "all-songs" : view)
            );
        });

        list.hidden = true;
        search.hidden = true;
        back.hidden = true;

        if (view === "menu") {
            screen.classList.remove("playlist-view-open");
            heading.textContent = "108IGHT";
            description.textContent = "Select a music category.";
            return;
        }

        screen.classList.add("playlist-view-open");

        switch (view) {
            case "all-songs":
                heading.textContent = "All Songs";
                description.textContent = `${tracks.length} songs in your music library`;
                renderTrackRows(tracks);
                break;

            case "playlists":
                heading.textContent = "Playlists";
                loadUserPlaylists();
                break;

            case "artists":
                heading.textContent = "Artists";
                renderArtists();
                break;

            case "albums":
                heading.textContent = "Albums";
                description.textContent = "108IGHT MUSIC ARCHIVE";
                list.hidden = false;
                list.innerHTML = emptyMessage("Album information is not currently available.");
                break;

            case "genres":
                heading.textContent = "Genres";
                description.textContent = "Genre information is not currently available.";
                list.hidden = false;
                list.innerHTML = emptyMessage("No genres available.");
                break;

            case "queue":
                heading.textContent = "Current Queue";
                renderQueue();
                break;

            case "search":
                heading.textContent = "Search";
                description.textContent = "Find a track in your music library.";
                renderTrackRows(tracks);
                search.hidden = false;
                search.value = "";
                search.focus();
                break;
        }
    }

    function emptyMessage(message) {
        return `<div class="playlist-empty-state">${escapeHTML(message)}</div>`;
    }

    // ========================================================
    // TRACK ROWS
    // ========================================================

    function renderTrackRows(songList, options = {}) {
        const list = document.getElementById("playlist-track-list");

        list.hidden = false;

        if (!songList.length) {
            list.innerHTML = emptyMessage("There are no songs here.");
            return;
        }

        const artist = options.artist || null;
        const addToPlaylist = options.addToPlaylist || false;
        const removablePlaylist = options.removablePlaylist || null;
        const queueMode = options.queueMode || false;

        list.innerHTML = songList.map((filename, index) => {
            const libraryIndex = getTrackIndex(filename);

            const title = artist
                ? artistTrackTitle(filename, artist)
                : trackTitle(filename);

            const active = filename === tracks[currentIndex];

            let extraAction = "";

            if (addToPlaylist) {
                extraAction = `
                    <button
                        class="playlist-row-action"
                        data-action="add-song"
                        data-track="${escapeHTML(filename)}"
                        type="button"
                    >+ ADD</button>
                `;
            }

            if (removablePlaylist) {
                extraAction = `
                    <button
                        class="playlist-row-action playlist-remove-song"
                        data-action="remove-song"
                        data-track="${escapeHTML(filename)}"
                        type="button"
                    >REMOVE</button>
                `;
            }

            return `
                <div
                    class="playlist-track-row${active ? " active" : ""}"
                    data-search-text="${escapeHTML(filename)}"
                >
                    <button
                        class="playlist-track${active ? " active" : ""}"
                        data-track-index="${libraryIndex}"
                        type="button"
                        ${libraryIndex < 0 ? "disabled" : ""}
                    >
                        <span class="playlist-track-number">
                            ${String(index + 1).padStart(2, "0")}
                        </span>

                        <span class="playlist-track-name">
                            ${escapeHTML(title)}
                        </span>

                        <span class="playlist-track-duration" data-duration-track="${escapeHTML(filename)}">
                            ${trackDurations.has(filename)
                                ? formatTime(trackDurations.get(filename))
                                : "--:--"}
                        </span>
                    </button>

                    ${extraAction}
                </div>
            `;
        }).join("");
    }

    // ========================================================
    // ARTISTS
    // ========================================================

    function renderArtists() {
        const description = document.getElementById("playlist-view-description");
        const list = document.getElementById("playlist-track-list");

        description.textContent = `${artists.length} Artists`;

        list.hidden = false;

        list.innerHTML = artists.map((artist, index) => {
            const count = tracks.filter(track =>
                track.toLowerCase().startsWith(`${artist.toLowerCase()} -`)
            ).length;

            return `
                <div
                    class="playlist-track-row"
                    data-search-text="${escapeHTML(artist)}"
                >
                    <button
                        class="playlist-track"
                        data-action="open-artist"
                        data-artist="${escapeHTML(artist)}"
                        type="button"
                    >
                        <span class="playlist-track-number">
                            ${String(index + 1).padStart(2, "0")}
                        </span>

                        <span class="playlist-track-name">
                            ${escapeHTML(artist)}
                        </span>

                        <span class="playlist-track-duration">
                            ${count} SONGS
                        </span>
                    </button>
                </div>
            `;
        }).join("");
    }

    function renderArtistTracks(artist) {
        currentView = "artist-detail";
        selectedArtist = artist;

        document.getElementById("playlist-view-back").hidden = false;

        const heading = document.getElementById("playlist-view-heading");
        const description = document.getElementById("playlist-view-description");

        const artistTracks = tracks.filter(track =>
            track.toLowerCase().startsWith(`${artist.toLowerCase()} -`)
        );

        heading.textContent = artist;
        description.textContent = `${artistTracks.length} songs`;

        renderTrackRows(artistTracks, { artist });
    }

    // ========================================================
    // QUEUE
    // ========================================================

    function renderQueue() {
        const description = document.getElementById("playlist-view-description");
        const list = document.getElementById("playlist-track-list");

        const total = getTotalDuration(queue);

        description.innerHTML = `
            <span id="playlist-queue-stats">
                ${queue.length} songs · ${total === null ? "Calculating..." : formatTime(total)}
            </span>
        `;

        list.hidden = false;

        if (!queue.length) {
            list.innerHTML = `
                <div class="playlist-empty-state">
                    Your queue is empty.
                </div>
            `;
            return;
        }

        list.innerHTML = `
            <div class="playlist-queue-actions">
                <button class="playlist-row-action" data-action="clear-queue" type="button">
                    CLEAR QUEUE
                </button>
            </div>
        `;

        const rows = document.createElement("div");
        rows.className = "playlist-queue-tracks";

        list.appendChild(rows);

        rows.innerHTML = queue.map((filename, index) => {
            const libraryIndex = getTrackIndex(filename);
            const active = filename === tracks[currentIndex];

            return `
                <div class="playlist-track-row${active ? " active" : ""}">
                    <button
                        class="playlist-track${active ? " active" : ""}"
                        data-track-index="${libraryIndex}"
                        type="button"
                    >
                        <span class="playlist-track-number">
                            ${String(index + 1).padStart(2, "0")}
                        </span>

                        <span class="playlist-track-name">
                            ${escapeHTML(trackTitle(filename))}
                        </span>

                        <span class="playlist-track-duration" data-duration-track="${escapeHTML(filename)}">
                            ${trackDurations.has(filename)
                                ? formatTime(trackDurations.get(filename))
                                : "--:--"}
                        </span>
                    </button>

                    <button
                        class="playlist-row-action playlist-remove-song"
                        data-action="remove-queue-song"
                        data-track="${escapeHTML(filename)}"
                        type="button"
                    >REMOVE</button>
                </div>
            `;
        }).join("");
    }

    function clearQueue() {
        queue = [];
        queuePosition = 0;

        if (currentView === "queue") {
            renderQueue();
        }

        refreshVisibleDurations();
    }

    function removeQueueSong(filename) {
        const oldPosition = queue.indexOf(filename);

        if (oldPosition === -1) return;

        queue.splice(oldPosition, 1);

        if (oldPosition < queuePosition) {
            queuePosition--;
        }

        queuePosition = Math.max(0, Math.min(queuePosition, queue.length - 1));

        if (currentView === "queue") {
            renderQueue();
        }

        refreshVisibleDurations();
    }

    function updateQueuePosition(filename) {
        queuePosition = queue.indexOf(filename);
    }

    // ========================================================
    // SUPABASE PLAYLISTS
    // ========================================================

    async function getLoggedInUser() {
        if (!supabaseClient) {
            throw new Error("Supabase client is unavailable.");
        }

        const { data, error } = await supabaseClient.auth.getUser();

        if (error) throw error;

        return data.user || null;
    }

    async function loadUserPlaylists() {
        const requestId = ++playlistRequestId;

        currentUser = null;
        playlists = [];
        playlistLoadError = null;
        playlistsLoading = true;

        updatePlaylistMenuCount();

        if (currentView === "playlists") {
            renderPlaylists();
        }

        try {
            const user = await getLoggedInUser();

            if (requestId !== playlistRequestId) return;

            currentUser = user;

            if (!user) {
                playlists = [];
                return;
            }

            const { data, error } = await supabaseClient
                .from("user_playlists")
                .select("*")
                .eq("user_id", user.id)
                .order("created_at", { ascending: true });

            if (error) throw error;

            if (requestId !== playlistRequestId) return;

            playlists = (data || []).map(playlist => ({
                ...playlist,
                tracks: Array.isArray(playlist.tracks)
                    ? playlist.tracks
                    : []
            }));

            playlists.forEach(playlist => {
                playlist.tracks.forEach(filename => loadTrackDuration(filename));
            });

        } catch (error) {
            if (requestId !== playlistRequestId) return;

            console.error("Could not verify login or load playlists:", error);

            currentUser = null;
            playlists = [];
            playlistLoadError = "We couldn't verify your login or load your playlists. Please try again.";
        } finally {
            if (requestId === playlistRequestId) {
                playlistsLoading = false;
                updatePlaylistMenuCount();

                if (currentView === "playlists") {
                    renderPlaylists();
                }
            }
        }
    }

    function updatePlaylistMenuCount() {
        const menuItem = document.querySelector(
            '[data-menu-view="playlists"]'
        );

        if (!menuItem) return;

        const label = menuItem.querySelector("span");

        if (label) {
            label.textContent = currentUser
                ? `Playlists (${playlists.length})`
                : "Playlists";
        }
    }

    function renderPlaylists() {
        currentView = "playlists";

        const description = document.getElementById("playlist-view-description");
        const list = document.getElementById("playlist-track-list");

        list.hidden = false;
        document.getElementById("playlist-view-back").hidden = true;

        if (playlistsLoading) {
            description.textContent = "Checking your account...";
            list.innerHTML = emptyMessage(
                "Checking your login and loading your playlists..."
            );
            return;
        }

        if (playlistLoadError) {
            description.textContent = "Your playlists could not be loaded.";

            list.innerHTML = `
                <div class="playlist-login-prompt">
                    <p>${escapeHTML(playlistLoadError)}</p>
                    <button
                        class="playlist-row-action"
                        data-action="retry-playlists"
                        type="button"
                    >TRY AGAIN</button>
                </div>
            `;

            return;
        }

        if (!currentUser) {
            description.textContent = "Your own playlists are available when logged in.";

            list.innerHTML = `
                <div class="playlist-login-prompt">
                    <p>Log in to create and save your own playlists.</p>
                    <button class="playlist-row-action" data-action="login" type="button">
                        LOG IN
                    </button>
                </div>
            `;

            return;
        }

        description.textContent = `${playlists.length} saved playlists`;

        list.innerHTML = `
            <div class="playlist-playlists-toolbar">
                <button class="playlist-row-action" data-action="create-playlist" type="button">
                    + CREATE PLAYLIST
                </button>
            </div>

            ${playlists.length
                ? playlists.map(playlist => {
                    const count = playlist.tracks.length;
                    const total = getTotalDuration(playlist.tracks);

                    return `
                        <div class="playlist-saved-item">
                            <button
                                class="playlist-saved-open"
                                data-action="open-playlist"
                                data-playlist-id="${escapeHTML(playlist.id)}"
                                type="button"
                            >
                                <span class="playlist-saved-name">
                                    ${escapeHTML(playlist.name)}
                                </span>

                                <span class="playlist-saved-count">
                                    ${count} ${count === 1 ? "SONG" : "SONGS"}
                                </span>

                                <span class="playlist-saved-duration" data-playlist-duration="${escapeHTML(playlist.id)}">
                                    ${total === null ? "Calculating..." : formatTime(total)}
                                </span>
                            </button>

                            <button
                                class="playlist-row-action playlist-delete-button"
                                data-action="delete-playlist"
                                data-playlist-id="${escapeHTML(playlist.id)}"
                                type="button"
                            >DELETE</button>
                        </div>
                    `;
                }).join("")
                : emptyMessage("You haven't created any playlists yet.")
            }
        `;
    }

    async function createPlaylist() {
        if (!currentUser) {
            renderPlaylists();
            return;
        }

        const name = window.prompt("What would you like to call your playlist?");

        if (name === null) return;

        const cleanName = name.trim();

        if (!cleanName) {
            window.alert("Please enter a playlist name.");
            return;
        }

        try {
            const { data, error } = await supabaseClient
                .from("user_playlists")
                .insert({
                    user_id: currentUser.id,
                    name: cleanName,
                    tracks: []
                })
                .select()
                .single();

            if (error) throw error;

            playlists.push({
                ...data,
                tracks: []
            });

            updatePlaylistMenuCount();
            renderPlaylists();
        } catch (error) {
            console.error("Could not create playlist:", error);
            window.alert("Your playlist could not be created. Please try again.");
        }
    }

    async function deletePlaylist(id) {
        const playlist = getPlaylistById(id);

        if (!playlist) return;

        if (!window.confirm(`Delete "${playlist.name}"? This cannot be undone.`)) {
            return;
        }

        try {
            const { error } = await supabaseClient
                .from("user_playlists")
                .delete()
                .eq("id", id)
                .eq("user_id", currentUser.id);

            if (error) throw error;

            playlists = playlists.filter(item => item.id !== id);

            if (selectedPlaylistId === id) {
                selectedPlaylistId = null;
                addingSongsToPlaylist = false;
            }

            updatePlaylistMenuCount();
            renderPlaylists();
        } catch (error) {
            console.error("Could not delete playlist:", error);
            window.alert("The playlist could not be deleted. Please try again.");
        }
    }

    function renderPlaylistDetail(id) {
        const playlist = getPlaylistById(id);

        if (!playlist) {
            renderPlaylists();
            return;
        }

        currentView = "playlist-detail";
        selectedPlaylistId = id;

        document.getElementById("playlist-view-back").hidden = false;

        const heading = document.getElementById("playlist-view-heading");
        const description = document.getElementById("playlist-view-description");
        const list = document.getElementById("playlist-track-list");

        heading.textContent = playlist.name;

        const total = getTotalDuration(playlist.tracks);

        description.textContent =
            `${playlist.tracks.length} songs · ${total === null ? "Calculating..." : formatTime(total)}`;

        list.hidden = false;

        const controls = `
            <div class="playlist-detail-toolbar">
                <button class="playlist-row-action" data-action="add-songs" type="button">
                    + ADD SONGS
                </button>

                <button
                    class="playlist-row-action playlist-delete-button"
                    data-action="delete-playlist"
                    data-playlist-id="${escapeHTML(playlist.id)}"
                    type="button"
                >DELETE PLAYLIST</button>
            </div>
        `;

        if (addingSongsToPlaylist) {
            list.innerHTML = `
                ${controls}
                <div class="playlist-add-heading">SELECT SONGS TO ADD</div>
                <div id="playlist-add-track-list"></div>
            `;

            const addList = document.getElementById("playlist-add-track-list");

            addList.innerHTML = tracks.map((filename, index) => {
                const alreadyAdded = playlist.tracks.includes(filename);

                return `
                    <div class="playlist-track-row">
                        <div class="playlist-track">
                            <span class="playlist-track-number">
                                ${String(index + 1).padStart(2, "0")}
                            </span>

                            <span class="playlist-track-name">
                                ${escapeHTML(trackTitle(filename))}
                            </span>

                            <span class="playlist-track-duration" data-duration-track="${escapeHTML(filename)}">
                                ${trackDurations.has(filename)
                                    ? formatTime(trackDurations.get(filename))
                                    : "--:--"}
                            </span>
                        </div>

                        <button
                            class="playlist-row-action"
                            data-action="add-song"
                            data-track="${escapeHTML(filename)}"
                            type="button"
                            ${alreadyAdded ? "disabled" : ""}
                        >${alreadyAdded ? "ADDED" : "+ ADD"}</button>
                    </div>
                `;
            }).join("");

            return;
        }

        list.innerHTML = controls;

        if (!playlist.tracks.length) {
            list.innerHTML += emptyMessage("This playlist is empty. Add some songs to get started.");
            return;
        }

        const rows = document.createElement("div");
        rows.className = "playlist-saved-tracks";

        list.appendChild(rows);

        rows.innerHTML = playlist.tracks.map((filename, index) => {
            const libraryIndex = getTrackIndex(filename);

            return `
                <div class="playlist-track-row${filename === tracks[currentIndex] ? " active" : ""}">
                    <button
                        class="playlist-track"
                        data-track-index="${libraryIndex}"
                        type="button"
                        ${libraryIndex < 0 ? "disabled" : ""}
                    >
                        <span class="playlist-track-number">
                            ${String(index + 1).padStart(2, "0")}
                        </span>

                        <span class="playlist-track-name">
                            ${escapeHTML(trackTitle(filename))}
                        </span>

                        <span class="playlist-track-duration" data-duration-track="${escapeHTML(filename)}">
                            ${trackDurations.has(filename)
                                ? formatTime(trackDurations.get(filename))
                                : "--:--"}
                        </span>
                    </button>

                    <button
                        class="playlist-row-action playlist-remove-song"
                        data-action="remove-song"
                        data-track="${escapeHTML(filename)}"
                        type="button"
                    >REMOVE</button>
                </div>
            `;
        }).join("");
    }

    async function savePlaylistTracks(playlist, newTracks) {
        if (!currentUser || !playlist) return;

        try {
            const { data, error } = await supabaseClient
                .from("user_playlists")
                .update({ tracks: newTracks })
                .eq("id", playlist.id)
                .eq("user_id", currentUser.id)
                .select()
                .single();

            if (error) throw error;

            playlist.tracks = Array.isArray(data.tracks)
                ? data.tracks
                : newTracks;

            playlist.tracks.forEach(filename => loadTrackDuration(filename));

            updatePlaylistMenuCount();

            if (selectedPlaylistId === playlist.id) {
                renderPlaylistDetail(playlist.id);
            } else {
                renderPlaylists();
            }
        } catch (error) {
            console.error("Could not update playlist:", error);
            window.alert("Your playlist could not be updated. Please try again.");
        }
    }

    async function addSongToPlaylist(filename) {
        const playlist = getPlaylistById(selectedPlaylistId);

        if (!playlist || playlist.tracks.includes(filename)) return;

        await savePlaylistTracks(playlist, [...playlist.tracks, filename]);
    }

    async function removeSongFromPlaylist(filename) {
        const playlist = getPlaylistById(selectedPlaylistId);

        if (!playlist) return;

        await savePlaylistTracks(
            playlist,
            playlist.tracks.filter(track => track !== filename)
        );
    }

    // ========================================================
    // MENU ACTION HANDLER
    // ========================================================

    function handleListClick(event) {
        const actionButton = event.target.closest("[data-action]");

        if (actionButton) {
            const action = actionButton.dataset.action;

            if (action === "login") {
                if (window.navigate108ight) {
                    window.navigate108ight("/login");
                } else {
                    window.location.href = "/login";
                }
                return;
            }

            if (action === "retry-playlists") {
                loadUserPlaylists();
                return;
            }

            if (action === "create-playlist") {
                createPlaylist();
                return;
            }

            if (action === "delete-playlist") {
                deletePlaylist(actionButton.dataset.playlistId);
                return;
            }

            if (action === "open-playlist") {
                addingSongsToPlaylist = false;
                renderPlaylistDetail(actionButton.dataset.playlistId);
                return;
            }

            if (action === "add-songs") {
                addingSongsToPlaylist = !addingSongsToPlaylist;
                renderPlaylistDetail(selectedPlaylistId);
                return;
            }

            if (action === "add-song") {
                addSongToPlaylist(actionButton.dataset.track);
                return;
            }

            if (action === "remove-song") {
                removeSongFromPlaylist(actionButton.dataset.track);
                return;
            }

            if (action === "clear-queue") {
                if (window.confirm("Clear the entire current queue?")) {
                    clearQueue();
                }
                return;
            }

            if (action === "remove-queue-song") {
                removeQueueSong(actionButton.dataset.track);
                return;
            }

            if (action === "open-artist") {
                renderArtistTracks(actionButton.dataset.artist);
                return;
            }
        }

        const trackButton = event.target.closest("[data-track-index]");

        if (trackButton) {
            const index = Number(trackButton.dataset.trackIndex);

            if (Number.isInteger(index) && index >= 0) {
                loadTrack(index, true);
            }
        }
    }

    // ========================================================
    // AUDIO PLAYER
    // Uses the existing shared website audio instance.
    // ========================================================

    function createAudio() {
        audio = window.__108IGHT_AUDIO__;

        if (!audio) {
            console.error("The shared 108IGHT audio player is unavailable.");
            return;
        }

        audio.addEventListener("loadedmetadata", updateProgress);
        audio.addEventListener("timeupdate", updateProgress);

        audio.addEventListener("ended", () => {
            if (isRepeat) {
                audio.currentTime = 0;
                audio.play();
            } else {
                nextTrack();
            }
        });

        audio.addEventListener("play", updatePlayButton);
        audio.addEventListener("pause", updatePlayButton);
    }

    function loadTrack(index, autoplay = false) {
        if (index < 0 || index >= tracks.length || !audio) return;

        currentIndex = index;

        const filename = tracks[index];

        updateQueuePosition(filename);

        const trackSource = getTrackSource(filename);
        const title = trackTitle(filename);

        if (window.set108ightTrack) {
            window.set108ightTrack(trackSource, title, autoplay);
        } else {
            audio.src = trackSource;
            audio.load();

            if (autoplay) {
                audio.play().catch(error => {
                    console.warn("Playback could not start:", error);
                });
            }
        }

        const currentTitle = document.getElementById("playlist-current-title");

        if (currentTitle) {
            currentTitle.textContent = title;
        }

        document.querySelectorAll(".playlist-track").forEach(button => {
            const buttonIndex = Number(button.dataset.trackIndex);

            button.classList.toggle("active", buttonIndex === currentIndex);
        });

        document.querySelectorAll(".playlist-track-row").forEach(row => {
            const button = row.querySelector("[data-track-index]");

            if (button) {
                row.classList.toggle(
                    "active",
                    Number(button.dataset.trackIndex) === currentIndex
                );
            }
        });

        updateProgress();
    }

    function togglePlayback() {
        if (!audio) return;

        if (!audio.src) {
            if (queue.length) {
                loadTrack(getTrackIndex(queue[0]), true);
            } else {
                loadTrack(currentIndex, true);
            }
            return;
        }

        if (audio.paused) {
            audio.play().catch(error => {
                console.warn("Playback could not start:", error);
            });
        } else {
            audio.pause();
        }
    }

    function nextTrack() {
        if (!queue.length) return;

        if (isShuffle && queue.length > 1) {
            let nextPosition;

            do {
                nextPosition = Math.floor(Math.random() * queue.length);
            } while (nextPosition === queuePosition);

            queuePosition = nextPosition;
        } else {
            if (queuePosition < 0) return;

            if (queuePosition >= queue.length - 1) {
                if (isRepeat) {
                    queuePosition = 0;
                } else {
                    return;
                }
            } else {
                queuePosition++;
            }
        }

        const nextIndex = getTrackIndex(queue[queuePosition]);

        if (nextIndex !== -1) {
            loadTrack(nextIndex, true);
        }
    }

    function previousTrack() {
        if (!audio) return;

        if (audio.currentTime > 3) {
            audio.currentTime = 0;
            return;
        }

        if (!queue.length || queuePosition <= 0) return;

        queuePosition--;

        const previousIndex = getTrackIndex(queue[queuePosition]);

        if (previousIndex !== -1) {
            loadTrack(previousIndex, true);
        }
    }

    function updatePlayButton() {
        const button = document.getElementById("playlist-play");
        if (!button) return;

        const playing = audio && !audio.paused;

        button.textContent = playing ? "Ⅱ" : "▶";
        button.setAttribute("aria-label", playing ? "Pause" : "Play");

        document.getElementById("playlists-screen")
            ?.classList.toggle("is-playing", playing);
    }

    function updateProgress() {
        if (!audio) return;

        const progress = document.getElementById("playlist-progress");
        if (!progress) return;

        const duration = audio.duration || 0;
        const current = audio.currentTime || 0;

        progress.value = duration ? (current / duration) * 100 : 0;

        const currentTime = document.getElementById("playlist-current-time");
        const durationElement = document.getElementById("playlist-duration");

        if (currentTime) currentTime.textContent = formatTime(current);
        if (durationElement) durationElement.textContent = formatTime(duration);
    }

    // ========================================================
    // KEYBOARD CONTROLS
    // ========================================================

    function connectControls() {
        document.addEventListener("keydown", handleKeyboard);
    }

    function handleKeyboard(event) {
        if (!isActive) return;

        if (event.code === "Escape") {
    event.preventDefault();
    navigateBack();
    return;
}

        if (event.target.matches("input, textarea")) return;

        if (event.code === "Space") {
            event.preventDefault();
            togglePlayback();
        }

        if (event.code === "ArrowRight") {
            nextTrack();
        }

        if (event.code === "ArrowLeft") {
            previousTrack();
        }
    }

    // ========================================================
    // PIXELATED VIDEO BACKGROUND
    // ========================================================

    function createPixelCanvas() {
        pixelCanvas = document.createElement("canvas");
        pixelCanvas.id = "playlists-pixel-canvas";

        pixelContext = pixelCanvas.getContext("2d", {
            alpha: false
        });

        smallCanvas = document.createElement("canvas");
        smallCanvas.width = 200;
        smallCanvas.height = 112;

        smallContext = smallCanvas.getContext("2d", {
            alpha: false
        });

        document.body.appendChild(pixelCanvas);

        resizePixelCanvas();

        window.addEventListener("resize", resizePixelCanvas);
    }

    function resizePixelCanvas() {
        if (!pixelCanvas) return;

        pixelCanvas.width = window.innerWidth;
        pixelCanvas.height = window.innerHeight;
    }

    function drawPixelVideo() {
        if (!isActive || !pixelCanvas || !video) {
            pixelFrame = null;
            return;
        }

        if (video.readyState >= 2) {
            smallContext.drawImage(
                video,
                0,
                0,
                smallCanvas.width,
                smallCanvas.height
            );

            pixelContext.imageSmoothingEnabled = false;

            pixelContext.drawImage(
                smallCanvas,
                0,
                0,
                pixelCanvas.width,
                pixelCanvas.height
            );
        }

        pixelFrame = requestAnimationFrame(drawPixelVideo);
    }

    function startPixelVideo() {
        if (pixelFrame) cancelAnimationFrame(pixelFrame);
        drawPixelVideo();
    }

    function stopPixelVideo() {
        if (pixelFrame) {
            cancelAnimationFrame(pixelFrame);
            pixelFrame = null;
        }
    }

    // ========================================================
    // ROUTE ACTIVATION
    // ========================================================

    function activate() {
        createInterface();

        isActive = true;

        if (audio) {
            const source = audio.currentSrc || audio.src;

            if (source) {
                let filename = "";

                try {
                    filename = decodeURIComponent(
                        new URL(source, document.baseURI)
                            .pathname.split("/").pop()
                    );
                } catch (error) {
                    console.warn("Could not identify the current track.", error);
                }

                const matchingIndex = tracks.indexOf(filename);

                if (matchingIndex !== -1) {
                    currentIndex = matchingIndex;
                    updateQueuePosition(filename);

                    const title = document.getElementById(
                        "playlist-current-title"
                    );

                    if (title) {
                        title.textContent = trackTitle(tracks[currentIndex]);
                    }
                }
            }

            updateProgress();
            updatePlayButton();
        }

        document.body.classList.add("playlists-active");

        loadUserPlaylists();

        if (video) {
            video.muted = true;
            video.playsInline = true;

            video.play().catch(() => {
                console.warn("Background video autoplay was blocked.");
            });
        }

        startPixelVideo();
    }

    function deactivate() {
        isActive = false;

        document.body.classList.remove("playlists-active");

        stopPixelVideo();

        // Music deliberately continues playing after leaving PLAYLISTS.
    }

    window.render108ightPlaylists = function (active) {
        if (active) {
            activate();
        } else {
            deactivate();
        }
    };

    if (window.__108IGHT_INITIAL_ROUTE === "/playlists") {
        activate();
    }

})();


/* ============================================================
   COMPATIBILITY WITH THE EXISTING BARREL CLICK HANDLER
============================================================ */

window.open108ightPlaylists = function () {
    window.render108ightPlaylists(true);
};
