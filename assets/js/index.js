const NASA_API = "https://science.nasa.gov/wp-json/wp/v2/apod-basic";
const LAUNCHES_API =
  "https://ll.thespacedevs.com/2.3.0/launches/upcoming/?limit=10&mode=normal";
const PLANETS_API =
  "https://api.le-systeme-solaire.net/rest/bodies/?filter[]=isPlanet,eq,true";
const SOLAR_API_KEY = "ff94ffee-0fa8-422b-8683-ad3e6cc9fa8f"; 

const $ = (id) => document.getElementById(id);
const setText = (id, value) => ($(id).textContent = value);


const safe = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const plain = (value) =>
  new DOMParser()
    .parseFromString(value?.rendered ?? value ?? "", "text/html")
    .body.textContent.trim();

const formatDate = (
  date,
  options = { year: "numeric", month: "short", day: "numeric" },
) => new Date(date).toLocaleDateString("en-US", options);

const today = () => new Date().toLocaleDateString("en-CA");

// ========== Today in Space ==========
const dateInput = $("apod-date-input");
const apodImage = $("apod-image");
let fullImage = "";

function showDateLabel() {
  dateInput.nextElementSibling.textContent = formatDate(
    dateInput.value + "T00:00",
  );
}

async function getAPOD(date = "") {
  $("apod-loading").classList.remove("hidden");
  apodImage.classList.add("hidden");
  $("apod-image-container").querySelector("iframe")?.remove();
  fullImage = "";

  try {
    const url = date
      ? `${NASA_API}/${date.slice(2).replaceAll("-", "")}`
      : NASA_API;
    const response = await fetch(url);
    if (!response.ok) throw new Error("No data for this date");
    const data = await response.json();
    const apod = Array.isArray(data) ? data[0] : data;
    if (!apod) throw new Error("No data for this date");
    displayAPOD(apod, date || today());
  } catch (error) {
    console.error(error);
    setText("apod-title", "Failed to load today's image");
    setText("apod-explanation", "Please try again later");
  } finally {
    $("apod-loading").classList.add("hidden");
  }
}

function displayAPOD(apod, requestedDate) {
  console.log("APOD data:", apod);
  const date = apod.date || requestedDate;
  const media = apod.hdurl || apod.url || apod.image_url;
  const type = apod.media_type || "image";

  setText("apod-title", plain(apod.title) || "No title");
  setText("apod-explanation", plain(apod.explanation || apod.content));
  setText("apod-date", `Astronomy Picture of the Day - ${date}`);
  $("apod-date-detail").innerHTML =
    `<i class="far fa-calendar mr-2"></i>${safe(date)}`;
  setText("apod-date-info", date);
  setText("apod-media-type", type);
  setText(
    "apod-copyright",
    `© ${plain(apod.copyright || apod.credit) || "NASA"}`,
  );

  if (type === "video") {
    const video = document.createElement("iframe");
    video.src = apod.url;
    video.className = "w-full h-full";
    video.allowFullscreen = true;
    $("apod-image-container").appendChild(video);
  } else {
    fullImage = media;
    apodImage.src = media;
    apodImage.classList.remove("hidden");
  }
}

dateInput.addEventListener("change", showDateLabel);
$("load-date-btn").addEventListener(
  "click",
  () => dateInput.value && getAPOD(dateInput.value),
);
$("today-apod-btn").addEventListener("click", () => {
  dateInput.value = today();
  showDateLabel();
  getAPOD();
});
$("apod-image-container")
  .querySelector("button")
  .addEventListener("click", () => {
    if (fullImage) window.open(fullImage, "_blank");
  });

// ========== Launches ==========
function launchInfo(launch) {
  const time = new Date(launch.net).toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
  });
  return {
    name: safe(launch.name),
    status: safe(launch.status?.abbrev || "TBD"),
    agency: safe(launch.launch_service_provider?.name || "Unknown"),
    rocket: safe(launch.rocket?.configuration?.name || "Unknown"),
    location: safe(launch.pad?.location?.name || "Unknown"),
    country: safe(
      launch.pad?.country?.name ||
        launch.pad?.location?.country?.name ||
        "Unknown",
    ),
    time: `${time} UTC`,
    image: safe(launch.image?.image_url || ""),
  };
}

const picture = (info) =>
  info.image
    ? `<img src="${info.image}" alt="${info.name}" class="w-full h-full object-cover">`
    : `<i class="fas fa-rocket text-5xl text-slate-700"></i>`;

const box = (icon, label, value) => `
  <div class="bg-slate-900/50 rounded-xl p-4">
    <p class="text-xs text-slate-400 mb-1 flex items-center gap-2"><i class="fas ${icon}"></i>${label}</p>
    <p class="font-semibold">${value}</p>
  </div>`;

const row = (icon, value) => `
  <div class="flex items-center gap-2 text-sm">
    <i class="fas ${icon} text-slate-500 w-4"></i><span class="text-slate-300 line-clamp-1">${value}</span>
  </div>`;

function displayFeatured(launch) {
  const info = launchInfo(launch);
  const days = Math.max(
    0,
    Math.ceil((new Date(launch.net) - new Date()) / 86400000),
  );
  const date = formatDate(launch.net, {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });

  $("featured-launch").innerHTML = `
    <div class="bg-slate-800/30 border border-slate-700 rounded-3xl overflow-hidden">
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6 p-8">
        <div>
          <div class="flex items-center gap-3 mb-4">
            <span class="px-4 py-1.5 bg-blue-500/20 text-blue-400 rounded-full text-sm font-semibold"><i class="fas fa-star mr-2"></i>Featured Launch</span>
            <span class="px-4 py-1.5 bg-green-500/20 text-green-400 rounded-full text-sm font-semibold">${info.status}</span>
          </div>
          <h3 class="text-3xl font-bold mb-3">${info.name}</h3>
          <div class="flex gap-4 mb-6 text-slate-400">
            <span><i class="fas fa-building mr-2"></i>${info.agency}</span>
            <span><i class="fas fa-rocket mr-2"></i>${info.rocket}</span>
          </div>
          <div class="inline-flex items-center gap-3 px-6 py-3 bg-blue-500/20 rounded-xl mb-6">
            <i class="fas fa-clock text-2xl text-blue-400"></i>
            <div><p class="text-2xl font-bold text-blue-400">${days}</p><p class="text-xs text-slate-400">Days Until Launch</p></div>
          </div>
          <div class="grid xl:grid-cols-2 gap-4 mb-6">
            ${box("fa-calendar", "Launch Date", date)}
            ${box("fa-clock", "Launch Time", info.time)}
            ${box("fa-map-marker-alt", "Location", info.location)}
            ${box("fa-globe", "Country", info.country)}
          </div>
          <p class="text-slate-300 leading-relaxed">${safe(launch.mission?.description || "No description available.")}</p>
        </div>
        <div class="min-h-[400px] rounded-2xl overflow-hidden bg-slate-900/50 flex items-center justify-center">${picture(info)}</div>
      </div>
    </div>`;
}

function launchCard(launch) {
  const info = launchInfo(launch);
  return `
    <div class="bg-slate-800/50 border border-slate-700 rounded-2xl overflow-hidden hover:border-blue-500/30 transition-all group">
      <div class="relative h-48 bg-slate-900/50 flex items-center justify-center">
        ${picture(info)}
        <span class="absolute top-3 right-3 px-3 py-1 bg-slate-900/50 rounded-full text-xs font-semibold">${info.status}</span>
      </div>
      <div class="p-5">
        <h4 class="font-bold text-lg mb-2 line-clamp-2 group-hover:text-blue-400">${info.name}</h4>
        <p class="text-sm text-slate-400 mb-3"><i class="fas fa-building mr-2"></i>${info.agency}</p>
        <div class="space-y-2 mb-4">
          ${row("fa-calendar", formatDate(launch.net))}
          ${row("fa-clock", info.time)}
          ${row("fa-rocket", info.rocket)}
          ${row("fa-map-marker-alt", info.location)}
        </div>
        <div class="flex items-center gap-2 pt-4 border-t border-slate-700">
          <button class="flex-1 px-4 py-2 bg-slate-700 rounded-lg hover:bg-slate-600 text-sm font-semibold">Details</button>
          <button class="px-3 py-2 bg-slate-700 rounded-lg hover:bg-slate-600"><i class="far fa-heart"></i></button>
        </div>
      </div>
    </div>`;
}

async function getLaunches() {
  const grid = $("launches-grid");
  grid.innerHTML = `<p class="text-blue-400">Loading launches...</p>`;
  $("featured-launch").innerHTML = "";

  try {
    const response = await fetch(LAUNCHES_API);
    if (!response.ok)
      throw new Error(`Failed to load launches (${response.status})`);
    const { results } = await response.json();

    setText("launches-count", `${results.length} Launches`);
    setText("launches-count-mobile", results.length);
    displayFeatured(results[0]);
    grid.innerHTML = results.slice(1).map(launchCard).join("");
  } catch (error) {
    console.error(error);
    grid.innerHTML = `<p class="text-red-400">${safe(error.message)}</p>`;
  }
}

// ========== Planets ==========
const PLANETS = {
  Mercury: [
    "#6b7280",
    "Terrestrial",
    "bg-orange-500/50 text-orange-200",
    "the smallest planet and the closest to the Sun.",
  ],
  Venus: [
    "#f97316",
    "Terrestrial",
    "bg-orange-500/50 text-orange-200",
    "the second planet from the Sun and the hottest one.",
  ],
  Earth: [
    "#3b82f6",
    "Terrestrial",
    "bg-orange-500/50 text-orange-200",
    "the third planet from the Sun and the only one known to harbor life.",
  ],
  Mars: [
    "#ef4444",
    "Terrestrial",
    "bg-orange-500/50 text-orange-200",
    "the fourth planet from the Sun, known as the Red Planet.",
  ],
  Jupiter: [
    "#fdba74",
    "Gas Giant",
    "bg-purple-500/50 text-purple-200",
    "the largest planet in our solar system.",
  ],
  Saturn: [
    "#facc15",
    "Gas Giant",
    "bg-purple-500/50 text-purple-200",
    "famous for its bright ring system.",
  ],
  Uranus: [
    "#22d3ee",
    "Ice Giant",
    "bg-blue-500/50 text-blue-200",
    "an ice giant that rotates on its side.",
  ],
  Neptune: [
    "#2563eb",
    "Ice Giant",
    "bg-blue-500/50 text-blue-200",
    "the farthest planet from the Sun.",
  ],
};
let planets = [];

const AU = 149597870.7;
const millions = (km) => `${(km / 1e6).toFixed(1)}M km`;
const period = (days) =>
  days < 365
    ? `${Math.round(days)} days`
    : `${(days / 365.25).toFixed(1)} years`;
const sci = (value, exponent, unit) => `${value} × 10^${exponent} ${unit}`;

function displayPlanet(p) {
  const name = p.englishName;
  const moons = p.moons?.length || 0;
  const temp = `${Math.round(p.avgTemp - 273.15)}°C`;
  $("planet-detail-image").src = `./assets/images/${name.toLowerCase()}.png`;
  $("planet-detail-image").alt = name;

  const values = {
    name,
    description: `${name} is ${PLANETS[name][3]}`,
    distance: millions(p.semimajorAxis),
    radius: `${Math.round(p.meanRadius).toLocaleString("en-US")} km`,
    mass: p.mass ? sci(p.mass.massValue, p.mass.massExponent, "kg") : "N/A",
    density: `${p.density} g/cm³`,
    "orbital-period": period(p.sideralOrbit),
    rotation: `${p.sideralRotation} hours`,
    moons,
    gravity: `${p.gravity} m/s²`,
  };
  for (const [key, value] of Object.entries(values)) {
    const id =
      key === "name" || key === "description"
        ? `planet-detail-${key}`
        : `planet-${key}`;
    setText(id, value);
  }

  setText("planet-discoverer", p.discoveredBy || "Known since antiquity");
  setText("planet-discovery-date", p.discoveryDate || "Ancient times");
  setText("planet-body-type", p.bodyType || "Planet");
  setText(
    "planet-volume",
    p.vol ? sci(p.vol.volValue, p.vol.volExponent, "km³") : "N/A",
  );
  setText("planet-perihelion", millions(p.perihelion));
  setText("planet-aphelion", millions(p.aphelion));
  setText("planet-eccentricity", p.eccentricity);
  setText("planet-inclination", `${p.inclination}°`);
  setText("planet-axial-tilt", `${p.axialTilt}°`);
  setText("planet-temp", temp);
  setText("planet-escape", `${(p.escape / 1000).toFixed(1)} km/s`);

  $("planet-facts").innerHTML = [
    `Type: ${PLANETS[name][1]}`,
    `Number of known moons: ${moons}`,
    `Average temperature: ${temp}`,
    `One orbit takes ${period(p.sideralOrbit)}`,
  ]
    .map(
      (fact) =>
        `<li class="flex items-start"><i class="fas fa-check text-green-400 mt-1 mr-2"></i><span class="text-slate-300">${fact}</span></li>`,
    )
    .join("");
}

const planetCard = (p) => `
  <div class="planet-card bg-slate-800/50 border border-slate-700 rounded-2xl p-4 transition-all cursor-pointer group hover:border-blue-500/50" data-name="${p.englishName}">
    <div class="mb-3 h-24 flex items-center justify-center">
      <img class="w-20 h-20 object-contain group-hover:scale-110 transition-transform" src="./assets/images/${p.englishName.toLowerCase()}.png" alt="${p.englishName}">
    </div>
    <h4 class="font-semibold text-center text-sm">${p.englishName}</h4>
    <p class="text-xs text-slate-400 text-center">${(p.semimajorAxis / AU).toFixed(2)} AU</p>
  </div>`;

function tableRow(p) {
  const [color, type, badge] = PLANETS[p.englishName];
  const mass = (p.mass.massValue * 10 ** p.mass.massExponent) / 5.97237e24;
  const cells = [
    (p.semimajorAxis / AU).toFixed(2),
    Math.round(p.meanRadius * 2).toLocaleString("en-US"),
    mass.toFixed(3),
    period(p.sideralOrbit),
    p.moons?.length || 0,
    `<span class="px-2 py-1 rounded text-xs ${badge}">${type}</span>`,
  ];
  return `
    <tr class="hover:bg-slate-800/30 transition-colors">
      <td class="px-4 md:px-6 py-3 md:py-4 sticky left-0 bg-slate-800 z-10">
        <div class="flex items-center space-x-3">
          <div class="w-8 h-8 rounded-full" style="background-color:${color}"></div>
          <span class="font-semibold">${p.englishName}</span>
        </div>
      </td>
      ${cells.map((c) => `<td class="px-4 md:px-6 py-3 md:py-4 text-slate-300 whitespace-nowrap">${c}</td>`).join("")}
    </tr>`;
}

async function getPlanets() {
  const grid = $("planets-grid");
  try {
    const response = await fetch(PLANETS_API, {
      headers: { Authorization: `Bearer ${SOLAR_API_KEY}` },
    });
    if (!response.ok)
      throw new Error(
        `Failed to load planets (${response.status}). Check your API key.`,
      );
    planets = (await response.json()).bodies.filter(
      (p) => PLANETS[p.englishName],
    );
    grid.innerHTML = planets.map(planetCard).join("");
    $("planet-comparison-tbody").innerHTML = planets.map(tableRow).join("");
    displayPlanet(planets.find((p) => p.englishName === "Earth"));
  } catch (error) {
    console.error(error);
    grid.innerHTML = `<p class="text-red-400 col-span-full">${safe(error.message)}</p>`;
  }
}

$("planets-grid").addEventListener("click", (e) => {
  const card = e.target.closest(".planet-card");
  if (card)
    displayPlanet(planets.find((p) => p.englishName === card.dataset.name));
});

// ========== Navigation ==========
const links = document.querySelectorAll(".nav-link");

links.forEach((link) =>
  link.addEventListener("click", (e) => {
    e.preventDefault();
    document
      .querySelectorAll(".app-section")
      .forEach((section) =>
        section.classList.toggle("hidden", section.id !== link.dataset.section),
      );
    links.forEach((item) => {
      const active = item === link;
      item.classList.toggle("bg-blue-500/10", active);
      item.classList.toggle("text-blue-400", active);
      item.classList.toggle("text-slate-300", !active);
    });
    $("sidebar").style.transform = ""; 
  }),
);

$("sidebar-toggle").addEventListener("click", () => {
  const sidebar = $("sidebar");
  sidebar.style.transform = sidebar.style.transform ? "" : "translateX(0)";
});

// ========== Start ==========
dateInput.max = dateInput.value = today();
showDateLabel();
getAPOD();
getLaunches();
getPlanets();
