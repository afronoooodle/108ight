const express = require("express");
const path = require("path");

const app = express();
const PORT = 3000;

const root = __dirname;

// Homepage and playlists
app.get([
    "/",
    "/108ight",
    "/108ight/",
    "/playlists",
    "/playlists/",
    "/108ight/playlists",
    "/108ight/playlists/"
], (req, res) => {
    res.sendFile(path.join(root, "index.html"));
});

// Gallery
app.get([
    "/gallery",
    "/gallery/",
    "/gallery.html",
    "/108ight/gallery",
    "/108ight/gallery/",
    "/108ight/gallery.html"
], (req, res) => {
    res.sendFile(path.join(root, "gallery.html"));
});

// Authentication pages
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
        res.sendFile(path.join(root, `${page}.html`));
    });
});

// Static files
app.use("/108ight", express.static(root));
app.use(express.static(root));

// 404
app.use((req, res) => {
    res.status(404).send("108IGHT: Page not found.");
});

// Start server
app.listen(PORT, () => {
    console.log(`108IGHT is running at http://127.0.0.1:${PORT}/108ight/`);
});
