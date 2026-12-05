// F-11 Public Schools Web GIS - Leaflet front end
const HOME_CENTER = [33.6825, 72.9880];
const HOME_ZOOM = 15;

// marker colours by gender (purple / lavender palette)
const GENDER_COLORS = { Girls: "#b57edc", Boys: "#4b2a7b", "Co-education": "#8459c0" };

// ---------- map and basemaps ----------
const map = L.map("map", { zoomControl: false }).setView(HOME_CENTER, HOME_ZOOM);

const basemaps = {
    "OpenStreetMap": L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: "&copy; OpenStreetMap contributors"
    }),
    "Light gray (Esri)": L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}", {
        maxZoom: 16,
        attribution: "Tiles &copy; Esri"
    }),
    "Satellite (Esri)": L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", {
        maxZoom: 19,
        attribution: "Tiles &copy; Esri"
    })
};
basemaps["OpenStreetMap"].addTo(map);

const boundaryLayer = L.layerGroup().addTo(map);
const subsectorLayer = L.layerGroup().addTo(map);
const schoolLayer = L.layerGroup().addTo(map);
const toolLayer = L.layerGroup().addTo(map);

// ---------- controls ----------
L.control.zoom({ position: "topleft" }).addTo(map);
L.control.scale({ position: "bottomleft", imperial: false }).addTo(map);
L.control.layers(basemaps, {
    "Public schools": schoolLayer,
    "Sub-sectors (F-11/1 to F-11/4)": subsectorLayer,
    "F-11 boundary": boundaryLayer
}, { position: "topright", collapsed: true }).addTo(map);

// small helper for a column of custom buttons
function addButtonControl(buttons) {
    const Ctrl = L.Control.extend({
        options: { position: "topleft" },
        onAdd() {
            const box = L.DomUtil.create("div", "leaflet-bar");
            buttons.forEach(b => {
                const a = L.DomUtil.create("a", "map-btn", box);
                a.href = "#";
                a.title = b.title;
                a.setAttribute("aria-label", b.title);
                a.setAttribute("role", "button");
                a.innerHTML = b.icon;
                L.DomEvent.on(a, "click", e => { L.DomEvent.stop(e); b.onClick(); });
            });
            L.DomEvent.disableClickPropagation(box);
            return box;
        }
    });
    new Ctrl().addTo(map);
}

addButtonControl([
    {
        title: "Zoom to F-11",
        icon: '<svg viewBox="0 0 24 24"><path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z"/></svg>',
        onClick: zoomHome
    },
    {
        title: "Show my location",
        icon: '<svg viewBox="0 0 24 24"><path d="M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zm8.94 3A9 9 0 0 0 13 3.06V1h-2v2.06A9 9 0 0 0 3.06 11H1v2h2.06A9 9 0 0 0 11 20.94V23h2v-2.06A9 9 0 0 0 20.94 13H23v-2h-2.06zM12 19a7 7 0 1 1 0-14 7 7 0 0 1 0 14z"/></svg>',
        onClick: () => map.locate({ setView: true, maxZoom: 16 })
    },
    {
        title: "Full screen map",
        icon: '<svg viewBox="0 0 24 24"><path d="M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z"/></svg>',
        onClick: toggleFullscreen
    }
]);

// legend
const legend = L.control({ position: "bottomright" });
legend.onAdd = () => {
    const div = L.DomUtil.create("div", "legend");
    div.innerHTML = `
        <h4>Legend</h4>
        <div class="row"><span class="sw" style="background:${GENDER_COLORS.Girls}"></span> Girls' institution</div>
        <div class="row"><span class="sw" style="background:${GENDER_COLORS.Boys}"></span> Boys' institution</div>
        <div class="row"><b style="width:14px;text-align:center">S</b> School &nbsp; <b>C</b> College</div>
        <div class="row"><span class="box" style="background:#cbb8ee"></span> Sub-sector (darker = more schools)</div>
        <div class="row"><span class="line"></span> F-11 boundary</div>`;
    return div;
};
legend.addTo(map);

// mouse coordinates
const coords = L.control({ position: "bottomleft" });
coords.onAdd = () => {
    const div = L.DomUtil.create("div", "coords");
    div.textContent = "Lat, Lng";
    return div;
};
coords.addTo(map);
map.on("mousemove", e => {
    document.querySelector(".coords").textContent = `${e.latlng.lat.toFixed(5)}, ${e.latlng.lng.toFixed(5)}`;
});

map.on("locationerror", () => toast("Location not available in this browser"));
map.on("locationfound", e => {
    L.circleMarker(e.latlng, { radius: 7, color: "#2e1a47", fillColor: "#e2d8f5", fillOpacity: 1, weight: 3 })
        .addTo(toolLayer).bindPopup("You are here").openPopup();
});

// ---------- helpers ----------
const $ = id => document.getElementById(id);

function toast(msg) {
    const t = $("toast");
    t.textContent = msg;
    t.classList.remove("hidden");
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => t.classList.add("hidden"), 3000);
}

async function getJSON(url) {
    const res = await fetch(url);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Request failed");
    return data;
}

function escapeHtml(v) {
    return String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function letterFor(category) {
    return category.includes("College") ? "C" : "S";
}

function schoolIcon(p, selected) {
    const color = GENDER_COLORS[p.gender] || "#8459c0";
    const svg = `
        <svg width="34" height="44" viewBox="0 0 34 44">
            <path d="M17 1C8.2 1 1 8 1 16.7 1 28.5 17 43 17 43s16-14.5 16-26.3C33 8 25.8 1 17 1z"
                  fill="${color}" stroke="#ffffff" stroke-width="2"/>
            <circle cx="17" cy="16.5" r="9" fill="#ffffff"/>
            <text x="17" y="21" text-anchor="middle" font-size="12" font-weight="700"
                  font-family="Segoe UI, Arial" fill="${color}">${letterFor(p.category)}</text>
        </svg>`;
    return L.divIcon({
        className: "school-marker" + (selected ? " selected" : ""),
        html: svg,
        iconSize: [34, 44],
        iconAnchor: [17, 43],
        popupAnchor: [0, -38]
    });
}

function popupHtml(p, latlng) {
    const row = (k, v) => (v === null || v === undefined || v === "") ? "" :
        `<tr><td>${k}</td><td>${escapeHtml(v)}</td></tr>`;
    const dir = `https://www.google.com/maps/dir/?api=1&destination=${latlng.lat},${latlng.lng}`;
    const osm = p.osm_ref ? `https://www.openstreetmap.org/${{ n: "node", w: "way", r: "relation" }[p.osm_ref[0]]}/${p.osm_ref.slice(1)}` : null;
    return `
        <div class="popup-head">
            <h3>${escapeHtml(p.name)}</h3>
            <span>${escapeHtml(p.category)} &middot; ${escapeHtml(p.sub_sector)}</span>
        </div>
        <div class="popup-body">
            <table>
                ${row("Short name", p.short_name)}
                ${row("Level", p.level)}
                ${row("Classes", p.classes)}
                ${row("Gender", p.gender)}
                ${row("Managed by", p.managed_by)}
                ${row("FDE list no.", p.fde_list_no)}
                ${row("Address", p.address)}
                ${row("Phone", p.phone)}
                ${row("Coordinates", `${latlng.lat.toFixed(5)}, ${latlng.lng.toFixed(5)}`)}
                ${row("Data source", p.data_source)}
            </table>
            ${p.remarks ? `<p class="note">${escapeHtml(p.remarks)}</p>` : ""}
            <div class="popup-actions">
                <a href="${dir}" target="_blank" rel="noopener">Directions</a>
                ${osm ? `<a href="${osm}" target="_blank" rel="noopener">View on OSM</a>` : ""}
            </div>
        </div>`;
}

// ---------- data loading ----------
let markers = {};
let selectedId = null;

async function loadBoundary() {
    const data = await getJSON("/api/boundary");
    L.geoJSON(data, {
        style: { color: "#2e1a47", weight: 2.5, dashArray: "8 6", fill: false },
        interactive: false
    }).addTo(boundaryLayer);
    $("statArea").textContent = data.features[0].properties.area_km2;
}

async function loadSubsectors() {
    const data = await getJSON("/api/subsectors");
    const shades = ["#efe9fa", "#d9c9f2", "#bfa3e6", "#a07ed6"];
    L.geoJSON(data, {
        style: f => ({
            color: "#6a3fa0",
            weight: 1.5,
            fillColor: shades[Math.min(f.properties.school_count, 3)],
            fillOpacity: 0.35
        }),
        onEachFeature: (f, layer) => {
            const p = f.properties;
            layer.bindTooltip(`${p.name}`, { permanent: true, direction: "center", className: "sector-label" });
            const html = `
                <div class="popup-head"><h3>Sub-sector ${escapeHtml(p.name)}</h3><span>Polygon from PostGIS</span></div>
                <div class="popup-body"><table>
                    <tr><td>Area</td><td>${p.area_km2} km&sup2;</td></tr>
                    <tr><td>Public schools</td><td>${p.school_count}</td></tr>
                </table></div>`;
            // sub-sector info only when no spatial tool is active, otherwise the click runs the tool
            layer.on("click", e => {
                L.DomEvent.stopPropagation(e);
                if (currentTool() === "none") L.popup({ maxWidth: 300 }).setLatLng(e.latlng).setContent(html).openOn(map);
                else runTool(e.latlng);
            });
            layer.on("mouseover", () => layer.setStyle({ weight: 3, fillOpacity: 0.55 }));
            layer.on("mouseout", () => layer.setStyle({ weight: 1.5, fillOpacity: 0.35 }));
        }
    }).addTo(subsectorLayer);
}

async function loadStats() {
    const s = await getJSON("/api/stats");
    $("statTotal").textContent = s.total;
    const g = Object.fromEntries(s.gender.map(r => [r.label, r.n]));
    $("statGirls").textContent = g.Girls || 0;
    $("statBoys").textContent = g.Boys || 0;
}

async function loadOptions() {
    const o = await getJSON("/api/options");
    const fill = (id, values) => values.forEach(v => $(id).add(new Option(v, v)));
    fill("gender", o.gender);
    fill("category", o.category);
    fill("subSector", o.sub_sector);
}

async function loadSchools() {
    const params = new URLSearchParams();
    if ($("search").value.trim()) params.set("search", $("search").value.trim());
    if ($("gender").value) params.set("gender", $("gender").value);
    if ($("category").value) params.set("category", $("category").value);
    if ($("subSector").value) params.set("sub_sector", $("subSector").value);

    try {
        const data = await getJSON("/api/schools?" + params.toString());
        drawSchools(data);
        renderList(data.features);
        if (data.features.length && params.toString()) {
            const b = L.latLngBounds(data.features.map(f => [f.geometry.coordinates[1], f.geometry.coordinates[0]]));
            map.fitBounds(b, { padding: [60, 60], maxZoom: 16 });
        }
    } catch (err) {
        toast(err.message);
    }
}

function drawSchools(data) {
    schoolLayer.clearLayers();
    markers = {};
    data.features.forEach(f => {
        const p = f.properties;
        const latlng = L.latLng(f.geometry.coordinates[1], f.geometry.coordinates[0]);
        const m = L.marker(latlng, { icon: schoolIcon(p, p.id === selectedId), title: p.name, riseOnHover: true })
            .bindPopup(popupHtml(p, latlng), { maxWidth: 300 })
            .bindTooltip(p.short_name, { direction: "top", offset: [0, -40] });
        m.on("click", () => highlight(p.id));
        m.addTo(schoolLayer);
        markers[p.id] = { marker: m, props: p };
    });
}

function renderList(features, distances) {
    const list = $("schoolList");
    list.innerHTML = "";
    $("listCount").textContent = features.length;
    if (!features.length) {
        list.innerHTML = '<li class="empty">No school matches these filters.</li>';
        return;
    }
    features.forEach(f => {
        const p = f.properties;
        const li = document.createElement("li");
        li.dataset.id = p.id;
        const dist = p.distance_m !== undefined ? `<div class="dist">${Number(p.distance_m).toLocaleString()} m away</div>` : "";
        li.innerHTML = `
            <span class="dot" style="background:${GENDER_COLORS[p.gender]}">${letterFor(p.category)}</span>
            <div>
                <div class="title">${escapeHtml(p.short_name)}</div>
                <div class="meta">${escapeHtml(p.category)} &middot; ${escapeHtml(p.gender)} &middot; ${escapeHtml(p.sub_sector)}</div>
                ${dist}
            </div>`;
        li.addEventListener("click", () => openSchool(p.id));
        list.appendChild(li);
    });
}

function highlight(id) {
    selectedId = id;
    Object.values(markers).forEach(({ marker, props }) => marker.setIcon(schoolIcon(props, props.id === id)));
    document.querySelectorAll(".school-list li").forEach(li => li.classList.toggle("active", Number(li.dataset.id) === id));
}

function openSchool(id) {
    const item = markers[id];
    if (!item) return;
    highlight(id);
    map.flyTo(item.marker.getLatLng(), 17, { duration: 0.6 });
    map.once("moveend", () => item.marker.openPopup());
    if (window.innerWidth <= 760) $("map").scrollIntoView({ behavior: "smooth" });
}

// ---------- spatial tools ----------
function currentTool() {
    return document.querySelector('input[name="tool"]:checked').value;
}

document.querySelectorAll('input[name="tool"]').forEach(r => r.addEventListener("change", () => {
    const tool = currentTool();
    $("radiusBox").classList.toggle("hidden", tool !== "within");
    map.getContainer().style.cursor = tool === "none" ? "" : "crosshair";
    if (tool === "none") clearTool();
}));

$("radius").addEventListener("input", () => { $("radiusValue").textContent = $("radius").value; });

function clearTool() {
    toolLayer.clearLayers();
    $("toolResult").classList.add("hidden");
    loadSchools();
}

map.on("click", e => runTool(e.latlng));

async function runTool(clicked) {
    const tool = currentTool();
    if (tool === "none") return;
    const { lat, lng } = clicked;
    map.closePopup();
    toolLayer.clearLayers();
    L.marker(clicked, { icon: L.divIcon({ className: "click-marker", iconSize: [16, 16] }), interactive: false }).addTo(toolLayer);

    try {
        if (tool === "nearest") {
            const data = await getJSON(`/api/nearest?lat=${lat}&lng=${lng}&limit=3`);
            data.features.forEach(f => {
                const to = [f.geometry.coordinates[1], f.geometry.coordinates[0]];
                L.polyline([clicked, to], { interactive: false, color: "#4b2a7b", weight: 2.5, dashArray: "6 6" })
                    .bindTooltip(`${f.properties.distance_m} m`, { permanent: true, className: "distance-label", direction: "center" })
                    .addTo(toolLayer);
            });
            renderList(data.features);
            const first = data.features[0].properties;
            showToolResult(`Nearest public school: <b>${escapeHtml(first.short_name)}</b>, ${first.distance_m} m away. The 3 nearest are listed below.`);
        } else {
            const radius = Number($("radius").value);
            const data = await getJSON(`/api/within?lat=${lat}&lng=${lng}&radius=${radius}`);
            L.circle(clicked, { radius, interactive: false, color: "#6a3fa0", weight: 2, fillColor: "#b39ddb", fillOpacity: 0.2 }).addTo(toolLayer);
            renderList(data.features);
            showToolResult(`<b>${data.features.length}</b> public school(s) within ${radius} m of the clicked point.`);
        }
    } catch (err) {
        toast(err.message);
    }
}

function showToolResult(html) {
    const box = $("toolResult");
    box.innerHTML = html + ' <a href="#" id="clearTool">Clear</a>';
    box.classList.remove("hidden");
    $("clearTool").addEventListener("click", ev => { ev.preventDefault(); clearTool(); });
}

// ---------- other UI ----------
function zoomHome() {
    const b = L.featureGroup(boundaryLayer.getLayers());
    if (b.getLayers().length) map.fitBounds(b.getBounds(), { padding: [20, 20] });
    else map.setView(HOME_CENTER, HOME_ZOOM);
}

function toggleFullscreen() {
    document.body.classList.toggle("fullscreen");
    setTimeout(() => map.invalidateSize(), 260);
}

$("toggleSidebar").addEventListener("click", () => {
    $("sidebar").classList.toggle("collapsed");
    setTimeout(() => map.invalidateSize(), 260);
});

let searchTimer;
$("search").addEventListener("input", () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(loadSchools, 300);
});
["gender", "category", "subSector"].forEach(id => $(id).addEventListener("change", loadSchools));

$("resetBtn").addEventListener("click", () => {
    $("search").value = "";
    ["gender", "category", "subSector"].forEach(id => { $(id).value = ""; });
    toolLayer.clearLayers();
    $("toolResult").classList.add("hidden");
    loadSchools().then(zoomHome);
});

document.addEventListener("keydown", e => {
    if (e.key === "Escape" && document.body.classList.contains("fullscreen")) toggleFullscreen();
});

// ---------- start ----------
(async () => {
    try {
        await Promise.all([loadBoundary(), loadSubsectors(), loadStats(), loadOptions()]);
        await loadSchools();
        zoomHome();
    } catch (err) {
        toast("Could not load data: " + err.message);
    }
})();
