"use strict";

const products = {
    "issue-001": {
        id: "issue-001",
        title: "108IGHT — ISSUE 001"
    },
    "issue-002": {
        id: "issue-002",
        title: "108IGHT — ISSUE 002"
    }
};

let bag = [];
let activeFilter = "all";

const bagCount = document.getElementById("bag-count");
const bagItems = document.getElementById("bag-items");
const bagDrawer = document.getElementById("bag-drawer");
const backdrop = document.getElementById("drawer-backdrop");

function showToast(message) {
    const toast = document.getElementById("toast");
    toast.textContent = message;
    toast.classList.add("show");

    clearTimeout(showToast.timeout);
    showToast.timeout = setTimeout(() => {
        toast.classList.remove("show");
    }, 2200);
}

function renderBag() {
    bagCount.textContent = String(bag.length);

    if (bag.length === 0) {
        bagItems.innerHTML = '<p class="empty-bag">YOUR BAG IS EMPTY.</p>';
        return;
    }

    bagItems.innerHTML = bag.map((item, index) => `
        <div class="bag-item">
            <div>
                <h3>${item.title}</h3>
                <p>${item.format === "digital" ? "DIGITAL EDITION" : "PHYSICAL EDITION"}</p>
                <p>PRICE TBC</p>
            </div>
            <button class="remove-item" type="button" data-remove="${index}">REMOVE</button>
        </div>
    `).join("");
}

function openBag() {
    bagDrawer.classList.add("open");
    backdrop.classList.add("open");
    bagDrawer.setAttribute("aria-hidden", "false");
}

function closeBag() {
    bagDrawer.classList.remove("open");
    backdrop.classList.remove("open");
    bagDrawer.setAttribute("aria-hidden", "true");
}

document.querySelectorAll(".add-button").forEach(button => {
    button.addEventListener("click", () => {
        const product = products[button.dataset.add];
        const card = button.closest(".product-card");
        const format = card.querySelector(".format-select").value;

        if (!product) return;

        bag.push({
            ...product,
            format
        });

        renderBag();
        showToast("ADDED TO BAG");
    });
});

document.querySelectorAll(".filter-button").forEach(button => {
    button.addEventListener("click", () => {
        activeFilter = button.dataset.filter;

        document.querySelectorAll(".filter-button").forEach(filter => {
            filter.classList.toggle("active", filter === button);
        });

        filterProducts();
    });
});

document.querySelectorAll("[data-filter-link]").forEach(link => {
    link.addEventListener("click", () => {
        activeFilter = link.dataset.filterLink;

        document.querySelectorAll(".filter-button").forEach(button => {
            button.classList.toggle("active", button.dataset.filter === activeFilter);
        });

        filterProducts();
    });
});

function filterProducts() {
    document.querySelectorAll(".product-card").forEach(card => {
        const select = card.querySelector(".format-select");
        const formats = ["digital", "physical"];

        card.hidden = activeFilter !== "all" && !formats.includes(activeFilter);
        if (!card.hidden) select.value = activeFilter === "all" ? "digital" : activeFilter;
    });
}

document.getElementById("bag-button").addEventListener("click", openBag);
document.getElementById("close-bag").addEventListener("click", closeBag);
backdrop.addEventListener("click", closeBag);

bagItems.addEventListener("click", event => {
    const removeButton = event.target.closest("[data-remove]");
    if (!removeButton) return;

    bag.splice(Number(removeButton.dataset.remove), 1);
    renderBag();
});

document.querySelector(".account-button").addEventListener("click", () => {
    showToast("ACCOUNT ACCESS WILL BE CONNECTED SOON.");
});

document.addEventListener("keydown", event => {
    if (event.key === "Escape") closeBag();
});

renderBag();
