// Բոլոր էջերի ընդհանուր կոդը․ թեմա, վերևի պրոֆիլի պատկերակ, API օգնականներ

// ===== Թեմա =====
const THEME_KEY = "tablebook-theme";

function readTheme() {
  try {
    return localStorage.getItem(THEME_KEY);
  } catch (e) {
    return null;
  }
}

// Սկզբում մուգ թեմա է, եթե օգտատերը բաց չի ընտրել
document.body.classList.toggle("dark", readTheme() !== "light");

const themeBtn = document.getElementById("themeBtn");
if (themeBtn) {
  themeBtn.addEventListener("click", function () {
    const dark = document.body.classList.toggle("dark");
    try {
      localStorage.setItem(THEME_KEY, dark ? "dark" : "light");
    } catch (e) {
      // Եթե պահել չի ստացվում, թեման կփոխվի միայն այս էջում
    }
  });
}

// ===== API =====

// JSON հարցում սերվերին․ վերադարձնում է { ok, status, data }
async function api(method, url, body) {
  const options = { method: method, headers: {}, credentials: "same-origin" };
  if (body !== undefined) {
    options.headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(body);
  }
  try {
    const res = await fetch(url, options);
    let data = {};
    try {
      data = await res.json();
    } catch (e) {
      data = {};
    }
    return { ok: res.ok, status: res.status, data: data };
  } catch (e) {
    return { ok: false, status: 0, data: { error: "Սերվերի հետ կապ չկա։" } };
  }
}

// Ընթացիկ օգտատերը կամ null
async function fetchMe() {
  const res = await api("GET", "/api/me");
  return res.ok ? res.data.user : null;
}

// Սկզբնատառեր․ «Անի» + «Մարտիրոսյան» → «ԱՄ»
function initials(user) {
  const first = Array.from(user.first_name || "")[0] || "";
  const last = Array.from(user.last_name || "")[0] || "";
  return (first + last).toUpperCase();
}

// ===== Ձևերի սխալները =====

// Ցույց է տալիս սխալները դաշտերի տակ․ errors = { դաշտի_անուն: "տեքստ" }
function showErrors(form, errors) {
  form.querySelectorAll("[data-error-for]").forEach(function (el) {
    const field = el.getAttribute("data-error-for");
    el.textContent = errors[field] || "";
    const input = form.querySelector('[name="' + field + '"]');
    if (input) {
      input.classList.toggle("invalid", Boolean(errors[field]));
      input.setAttribute("aria-invalid", errors[field] ? "true" : "false");
    }
  });
}

// Ձևի դաշտերը որպես օբյեկտ
function formValues(form) {
  const values = {};
  new FormData(form).forEach(function (value, key) {
    values[key] = value;
  });
  return values;
}

// ===== Վերևի պատկերակը =====

// Մուտք գործածին՝ սկզբնատառերով կլոր պատկերակ, մյուսներին՝ «Մուտք» հղում
async function renderUserMenu() {
  const slot = document.getElementById("userMenu");
  if (!slot) {
    return null;
  }
  const user = await fetchMe();
  slot.innerHTML = "";

  if (user) {
    const avatar = document.createElement("a");
    avatar.href = "/profile";
    avatar.className = "avatar";
    avatar.id = "avatar";
    avatar.textContent = initials(user);
    avatar.title = "Իմ պրոֆիլը";
    avatar.setAttribute("aria-label", "Իմ պրոֆիլը");
    slot.appendChild(avatar);
  } else {
    const login = document.createElement("a");
    login.href = "/login";
    login.className = "header-link";
    login.textContent = "Մուտք";
    slot.appendChild(login);
  }
  return user;
}

// Էջերը կարող են սպասել այս Promise-ին՝ օգտատիրոջն իմանալու համար
const userReady = renderUserMenu();
