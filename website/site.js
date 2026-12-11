"use strict";

const business = {
  whatsapp: "918460205711",
  displayPhone: "+91 84602 05711",
};

const properties = [
  {
    id: "z-luxuria",
    name: "Z Luxuria",
    type: "Residential",
    location: "Thaltej",
    goals: ["Buy"],
    note: "4 BHK",
    description: "A 4 BHK residence for resale at Z Luxuria in Thaltej, Ahmedabad. Contact SkyShree Realty for the asking price or to arrange a site visit.",
    amount: "Price on inquiry",
    listing: true,
  },
  {
    id: "z38",
    name: "Z38",
    type: "Commercial space",
    location: "Thaltej",
    goals: ["Buy"],
    area: "3,000 sq. ft.",
    note: "Fully furnished",
    description: "A fully furnished commercial space for resale in Thaltej, Ahmedabad. Contact SkyShree Realty for the asking price or to arrange a site visit.",
    amount: "Price on inquiry",
    listing: true,
  },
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
const empty = document.querySelector("#empty-state");
const reset = document.querySelector("#clear-filters");
const resultStatus = document.querySelector("#results-status");
const dialog = document.querySelector("#property-dialog");
const dialogInquiry = document.querySelector("#dialog-inquiry");
const inquiry = document.querySelector("#inquiry-form");
let selectedProperty;
let lastPrefilledNotes = "";

document.querySelector("#properties-title").textContent = "Explore properties";
for (const type of new Set(properties.map((property) => property.type))) {
  for (const select of [search.elements.type, inquiry.elements.category]) {
    if (!Array.from(select.options).some((option) => option.value === type)) {
      select.add(new Option(type));
    }
  }
}

function cardMarkup(property) {
  const categoryIcon = { Showroom: "shop", "Pre-leased": "chart" }[property.type] ?? "office";
  const media = property.image
    ? `<img src="./assets/${property.image}.webp" alt="${property.imageAlt}" width="760" height="504" loading="lazy">`
    : `<div class="card-photo-placeholder">${svgIcon(categoryIcon)}<span>Photos on request</span></div>`;
  return `
    <article class="property-card">
      <div class="card-media">
        ${media}
        <span class="card-label">${property.listing ? "For sale" : property.type + " · Example"}</span>
      </div>
      <div class="card-body">
        <h3>${property.name}</h3>
        <p class="card-location">${svgIcon("pin")}${property.location}, Ahmedabad</p>
        <div class="card-facts">
          ${property.area ? `<span>${svgIcon("area")}${property.area}</span>` : ""}
          <span>${svgIcon(categoryIcon)}${property.note}</span>
        </div>
        <div class="card-bottom">
          <strong>${property.amount}</strong>
          <button class="text-button" type="button" data-property="${property.id}" aria-label="View details for ${property.name}">View details</button>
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

  cards.innerHTML = matches.map(cardMarkup).join("");
  empty.hidden = matches.length > 0;
  reset.hidden = !Object.values(filters).some(Boolean);
  const noun = matches.length === 1 ? "property" : "properties";
  resultStatus.textContent = matches.length + " " + noun + " found.";
}

function showProperty(property) {
  selectedProperty = property;
  document.querySelector("#dialog-label").textContent = property.listing ? "For sale" : "Illustrative property";
  document.querySelector("#dialog-title").textContent = property.name;
  document.querySelector("#dialog-location").textContent = property.location + ", Ahmedabad";
  document.querySelector("#dialog-description").textContent = property.description;
  const image = document.querySelector("#dialog-image");
  image.hidden = !property.image;
  if (property.image) image.src = "./assets/" + property.image + ".webp";
  else image.removeAttribute("src");
  image.alt = property.imageAlt ?? "";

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
  link.href = whatsappUrl("Hello SkyShree Realty, I would like to ask about commercial property in Ahmedabad.");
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
cards.addEventListener("click", (event) => {
  const button = event.target.closest("[data-property]");
  if (!button) return;
  const property = properties.find((item) => item.id === button.dataset.property);
  if (property) showProperty(property);
});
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

renderProperties();
