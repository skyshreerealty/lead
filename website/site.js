"use strict";

const business = {
  whatsapp: "918460205711",
  displayPhone: "+91 84602 05711",
};

const examples = [
  {
    id: "thaltej-office",
    name: "Furnished office space",
    type: "Office space",
    location: "Thaltej",
    goals: ["Rent"],
    area: "1,200 sq. ft. carpet",
    note: "Furnished",
    image: "office",
    imageAlt: "Illustration of a furnished office with tall windows",
    description: "An example of a furnished commercial office for a growing team. Ask about available layouts, parking and site visits in Thaltej.",
    amount: "Rent on inquiry",
  },
  {
    id: "sbr-showroom",
    name: "Street-facing showroom",
    type: "Showroom",
    location: "Sindhu Bhavan Road",
    goals: ["Rent", "Buy"],
    area: "1,850 sq. ft. carpet",
    note: "Ground floor",
    image: "showroom",
    imageAlt: "Illustration of a street-facing storefront with large glass windows",
    description: "An example of a ground-floor retail space with a visible frontage. Share your brand, area requirement and preferred locations to ask about similar showrooms.",
    amount: "Price on inquiry",
  },
  {
    id: "sg-pre-leased",
    name: "Pre-leased office",
    type: "Pre-leased",
    location: "S.G. Highway",
    goals: ["Buy", "Invest"],
    area: "2,400 sq. ft. carpet",
    note: "Tenant in place",
    image: "investment",
    imageAlt: "Illustration of a commercial office development",
    description: "An example of a commercial investment with an existing tenant. Ask for the tenant, rent, lease tenure, lock-in and asking price for available opportunities.",
    amount: "Deal details on inquiry",
  },
];

const svgIcon = (name) => '<svg class="icon" aria-hidden="true"><use href="#i-' + name + '"></use></svg>';
const whatsappUrl = (message) => "https://wa.me/" + business.whatsapp + "?text=" + encodeURIComponent(message);
const search = document.querySelector("#property-search");
const cards = document.querySelector("#property-cards");
const exampleCards = document.querySelector("#example-cards");
const exampleSection = document.querySelector("#example-section");
const empty = document.querySelector("#empty-state");
const reset = document.querySelector("#clear-filters");
const resultStatus = document.querySelector("#results-status");
const dialog = document.querySelector("#property-dialog");
const dialogInquiry = document.querySelector("#dialog-inquiry");
const inquiry = document.querySelector("#inquiry-form");
let selectedProperty;
let lastPrefilledNotes = "";
let properties = examples;
let loadingCatalog = false;
const catalogSettings = {"url":"https://ppmtcnpsycvksghypqlq.supabase.co","publishableKey":"sb_publishable_nQHDXEnW_tQ9t_kxgUkU7Q_w5KjtnF5"};
const listingPrice = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 0, maximumFractionDigits: 2 });
const areaNumber = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 4 });
const safeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[character]));
const catalogNotice = document.createElement("p");
catalogNotice.className = "catalog-notice";
catalogNotice.setAttribute("role", "status");
catalogNotice.hidden = true;
cards.before(catalogNotice);
const dialogImage = document.querySelector("#dialog-image");
const photoControls = document.createElement("div");
photoControls.className = "card-facts";
dialogImage.after(photoControls);

function addCatalogOptions() {
  const options = [[search.elements.type, "type"], [inquiry.elements.category, "type"], [search.elements.location, "location"]];
  for (const [select, field] of options) {
    const values = new Set(Array.from(select.options, (option) => option.value));
    for (const value of new Set(properties.map((property) => property[field]))) {
      if (!values.has(value)) select.add(new Option(value));
    }
  }
}

function catalogProperty(row, signedPhotos) {
  const rental = row.listing_mode === "Rental";
  const area = row.area?.match(/^([0-9.]+) (.+)$/);
  return {
    id: "listing-" + row.id, name: row.name, location: row.location,
    type: row.property_type === "Commercial" ? "Commercial space" : row.property_type,
    goals: [rental ? "Rent" : "Buy"], offer: rental ? "For rent" : "For sale",
    area: area ? areaNumber.format(Number(area[1])) + " " + (area[2] === "sq.ft" ? "sq. ft." : area[2]) : "",
    note: [row.details, row.availability].filter(Boolean).join(" · "),
    amount: Number(row.price) > 0 ? listingPrice.format(Number(row.price)) + (rental ? " / month" : "") : (rental ? "Rent on inquiry" : "Price on inquiry"),
    photos: row.photo_paths.map((path) => signedPhotos.get(path)).filter(Boolean),
    description: "Contact SkyShree Realty to ask about this property or arrange a site visit.", listing: true,
  };
}

async function loadPublishedListings() {
  if (loadingCatalog) return;
  loadingCatalog = true;
  if (!cards.childElementCount && !exampleCards.childElementCount) renderProperties();
  try {
    const { createClient } = await import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm");
    const client = createClient(catalogSettings.url, catalogSettings.publishableKey, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      global: { fetch: (input, options) => fetch(input, { ...options, cache: "no-store" }) },
    });
    const listings = [];
    for (let offset = 0; ; offset += 100) {
      const { data, error } = await client.from("skyshree_public_listings")
        .select("id,name,location,property_type,listing_mode,availability,area,details,price,photo_paths")
        .order("updated_at", { ascending: false }).order("id").range(offset, offset + 99);
      if (error) throw error;
      listings.push(...data);
      if (data.length < 100) break;
    }
    const paths = [...new Set(listings.flatMap((listing) => listing.photo_paths))];
    const signedPhotos = new Map();
    for (let offset = 0; offset < paths.length; offset += 100) {
      const { data } = await client.storage.from("skyshree-project-files").createSignedUrls(paths.slice(offset, offset + 100), 600);
      for (const photo of data ?? []) {
        if (photo.signedUrl?.startsWith(catalogSettings.url + "/storage/v1/object/sign/")) signedPhotos.set(photo.path, photo.signedUrl);
      }
    }
    properties = [...listings.map((listing) => catalogProperty(listing, signedPhotos)), ...examples];
    catalogNotice.hidden = true;
  } catch {
    properties = examples;
    catalogNotice.textContent = "Listings are temporarily unavailable. Contact us for current properties.";
    catalogNotice.hidden = false;
  } finally {
    loadingCatalog = false;
    addCatalogOptions();
    renderProperties();
  }
}

function cardMarkup(property) {
  const categoryIcon = { Showroom: "shop", "Pre-leased": "chart" }[property.type] ?? "office";
  const photo = property.photos?.[0] || (property.image ? "./assets/" + property.image + ".webp" : "");
  const media = photo
    ? `<img src="${safeHtml(photo)}" alt="${safeHtml(property.imageAlt ?? "Photo of " + property.name)}" width="760" height="504" loading="lazy">`
    : `<div class="card-photo-placeholder">${svgIcon(categoryIcon)}<span>Photos on request</span></div>`;
  return `
    <article class="property-card">
      <div class="card-media">
        ${media}
        <span class="card-label">${safeHtml(property.offer ? property.offer + " · " + property.type : property.type)}</span>
      </div>
      <div class="card-body">
        <h3>${safeHtml(property.name)}</h3>
        <p class="card-location">${svgIcon("pin")}${safeHtml(property.location)}, Ahmedabad</p>
        <div class="card-facts">
          ${property.area ? `<span>${svgIcon("area")}${safeHtml(property.area)}</span>` : ""}
          <span>${svgIcon(categoryIcon)}${safeHtml(property.note)}</span>
        </div>
        <div class="card-bottom">
          <strong>${safeHtml(property.amount)}</strong>
          <button class="text-button" type="button" data-property="${safeHtml(property.id)}" aria-label="View details for ${safeHtml(property.name)}">View details</button>
        </div>
      </div>
    </article>`;
}

function renderProperties() {
  const filters = Object.fromEntries(new FormData(search));
  const matches = properties.filter((property) =>
    (!filters.type || property.type === filters.type) &&
    (!filters.location || property.location === filters.location) &&
    (!filters.goal || property.goals.includes(filters.goal))
  );

  const listings = matches.filter((property) => property.listing);
  const sampleMatches = matches.filter((property) => !property.listing);
  cards.innerHTML = listings.map(cardMarkup).join("");
  exampleCards.innerHTML = sampleMatches.map(cardMarkup).join("");
  exampleSection.hidden = sampleMatches.length === 0 || (loadingCatalog && !listings.length);
  empty.hidden = listings.length > 0 || loadingCatalog || !catalogNotice.hidden;
  reset.hidden = !Object.values(filters).some(Boolean);
  const noun = listings.length === 1 ? "listing" : "listings";
  const activeFilters = Object.values(filters).filter(Boolean).join(" · ");
  resultStatus.textContent = loadingCatalog && !listings.length ? "Loading listings…"
    : !catalogNotice.hidden ? "Published listings" : listings.length + " " + noun + (activeFilters ? " · " + activeFilters : "");
}

function showProperty(property) {
  selectedProperty = property;
  document.querySelector("#dialog-label").textContent = property.offer ?? "Illustrative property";
  document.querySelector("#dialog-title").textContent = property.name;
  document.querySelector("#dialog-location").textContent = property.location + ", Ahmedabad";
  document.querySelector("#dialog-description").textContent = property.description;
  const photos = property.photos ?? [];
  const photo = photos[0] || (property.image ? "./assets/" + property.image + ".webp" : "");
  dialogImage.hidden = !photo;
  if (photo) dialogImage.src = photo;
  else dialogImage.removeAttribute("src");
  dialogImage.alt = property.imageAlt ?? "Photo of " + property.name;
  photoControls.replaceChildren();
  if (photos.length > 1) {
    photos.forEach((url, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "text-button";
      button.textContent = "Photo " + (index + 1);
      button.addEventListener("click", () => { dialogImage.src = url; });
      photoControls.append(button);
    });
  }

  const facts = document.querySelector("#dialog-facts");
  facts.replaceChildren();
  const propertyFacts = [[property.listing ? "Size" : "Example size", property.area], ["Details", property.note], ["Looking to", property.goals.join(" / ")]];
  if (property.listing) propertyFacts.push(["Price", property.amount]);
  for (const [label, value] of propertyFacts) {
    if (!value) continue;
    const group = document.createElement("div");
    const term = document.createElement("dt");
    const detail = document.createElement("dd");
    term.textContent = label;
    detail.textContent = value;
    group.append(term, detail);
    facts.append(group);
  }

  dialogInquiry.textContent = property.type === "Pre-leased" ? "Request similar deal details" : "Request a site visit";
  dialog.showModal();
}

function prefillInquiry({ interest, category, location, notes }) {
  if (interest) inquiry.elements.interest.value = interest;
  if (category) inquiry.elements.category.value = category;
  if (location) inquiry.elements.location.value = location;
  const noteField = inquiry.elements.notes;
  if (notes && (!noteField.value.trim() || noteField.value === lastPrefilledNotes)) {
    noteField.value = notes;
    lastPrefilledNotes = notes;
  }
}

for (const link of document.querySelectorAll("[data-whatsapp]")) {
  link.href = whatsappUrl("Hello SkyShree Realty, I would like to ask about property in Ahmedabad.");
  link.target = "_blank";
  link.rel = "noopener";
}
document.querySelector("#whatsapp-label").textContent = business.displayPhone;
document.querySelector("#phone-label").textContent = business.displayPhone;
const callLink = document.querySelector("#call-link");
callLink.href = "tel:+" + business.whatsapp;
callLink.hidden = false;

search.addEventListener("submit", (event) => {
  event.preventDefault();
  renderProperties();
  document.querySelector("#properties-title").scrollIntoView({ block: "start" });
});
reset.addEventListener("click", () => {
  search.reset();
  renderProperties();
  search.elements.type.focus();
});
for (const link of document.querySelectorAll("[data-location]")) {
  link.addEventListener("click", () => {
    search.reset();
    search.elements.location.value = link.dataset.location;
    renderProperties();
  });
}
for (const grid of [cards, exampleCards]) {
  grid.addEventListener("click", (event) => {
    const button = event.target.closest("[data-property]");
    if (!button) return;
    const property = properties.find((item) => item.id === button.dataset.property);
    if (property) showProperty(property);
  });
}
document.querySelector(".dialog-close").addEventListener("click", () => dialog.close());
dialogInquiry.addEventListener("click", () => {
  const { name, type, location, goals, listing } = selectedProperty;
  const notes = listing
    ? "I'd like to arrange a site visit for " + name + " in " + location + "."
    : type === "Pre-leased"
      ? "Please share current investment options similar to the " + name.toLowerCase() + " example."
      : "I'd like to arrange a visit for a property similar to the " + name.toLowerCase() + " example.";
  prefillInquiry({
    interest: type === "Pre-leased" ? "Invest" : goals[0],
    category: type,
    location,
    notes,
  });
  dialog.close();
});
document.querySelector("#empty-inquiry").addEventListener("click", () => prefillInquiry({
  interest: search.elements.goal.value,
  category: search.elements.type.value,
  location: search.elements.location.value,
}));
for (const link of document.querySelectorAll("[data-interest]")) {
  link.addEventListener("click", () => prefillInquiry(link.dataset));
}

inquiry.elements.phone.addEventListener("input", () => inquiry.elements.phone.setCustomValidity(""));
inquiry.addEventListener("submit", (event) => {
  event.preventDefault();
  const values = Object.fromEntries(new FormData(inquiry));
  const typedPhone = values.phone.trim();
  const compactPhone = typedPhone.replace(/[\s()-]/g, "");
  if (!/^\+?\d{8,15}$/.test(compactPhone)) {
    inquiry.elements.phone.setCustomValidity("Enter a valid mobile number with 8 to 15 digits.");
    inquiry.elements.phone.reportValidity();
    return;
  }
  const lines = [
    ["Name", values.name],
    ["Mobile", typedPhone],
    ["Looking to", values.interest],
    ["Property type", values.category],
    ["Preferred location", values.location],
    ["Budget", values.budget],
    ["Details", values.notes],
  ].filter(([, value]) => value.trim()).map(([label, value]) => label + ": " + value.trim());
  const message = ["Hello SkyShree Realty, I'd like to enquire about a property.", "", ...lines].join("\n");
  const outbound = document.createElement("a");
  outbound.href = whatsappUrl(message);
  outbound.target = "_blank";
  outbound.rel = "noopener";
  document.body.append(outbound);
  outbound.click();
  outbound.remove();
  document.querySelector("#form-status").textContent = "Your inquiry is ready to review in WhatsApp.";
});

const menu = document.querySelector(".menu-toggle");
const nav = document.querySelector("#site-nav");
function setMenu(open) {
  menu.setAttribute("aria-expanded", String(open));
  menu.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
  nav.toggleAttribute("data-open", open);
}
menu.addEventListener("click", () => setMenu(menu.getAttribute("aria-expanded") !== "true"));
nav.addEventListener("click", (event) => {
  if (event.target.closest("a")) setMenu(false);
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
    setMenu(false);
    menu.focus();
  }
});

addCatalogOptions();
void loadPublishedListings();
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) void loadPublishedListings();
});
