const express = require("express");
const path = require("path");

const app = express();

const PORT = process.env.PORT || 3000;
const HOST = "0.0.0.0";

const root = __dirname;

// ============================================================
// HEALTH CHECK
// ============================================================

app.get("/health", (req, res) => {
    res.status(200).send("108IGHT is running.");
});

// ============================================================
// HOMEPAGE AND PLAYLISTS
// ============================================================

app.get([
    "/",
    "/108ight",
    "/108ight/",
    "/playlists",
    "/playlists/",
    "/108ight/playlists",
    "/108ight/playlists/"
], (req, res) => {
    res.sendFile(path.join(root, "pages", "index.html"));
});


// ============================================================
// E-SHOP
// ============================================================

app.get([
    "/eshop",
    "/eshop/",
    "/eshop.html",
    "/108ight/eshop",
    "/108ight/eshop/",
    "/108ight/eshop.html"
], (req, res) => {
    res.sendFile(path.join(root, "pages", "eshop.html"));
});

// ============================================================
// GALLERY
// ============================================================

app.get([
    "/gallery",
    "/gallery/",
    "/gallery.html",
    "/108ight/gallery",
    "/108ight/gallery/",
    "/108ight/gallery.html"
], (req, res) => {
    res.sendFile(path.join(root, "pages", "gallery.html"));
});

// ============================================================
// AUTHENTICATION PAGES
// ============================================================

const pageRoutes = [
    "login",
    "signup",
    "forgot-password",
    "reset-password",
    "account"
];

pageRoutes.forEach(page => {
    app.get([
        `/${page}`,
        `/${page}/`,
        `/${page}.html`,
        `/108ight/${page}`,
        `/108ight/${page}/`,
        `/108ight/${page}.html`
    ], (req, res) => {
        res.sendFile(path.join(root, "pages", `${page}.html`));
    });
});

// ============================================================
// STATIC FILES
// ============================================================

app.use("/108ight", express.static(root));
app.use(express.static(root));

// ============================================================
// 404
// ============================================================

app.use((req, res) => {
    res.status(404).send("108IGHT: Page not found.");
});

// ============================================================
// START SERVER
// ============================================================

app.listen(PORT, HOST, () => {
    console.log(`108IGHT is running on port ${PORT}`);
});
