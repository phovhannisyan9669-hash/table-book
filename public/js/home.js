// Թեման և վերևի պրոֆիլի պատկերակը աշխատում են common.js-ում

// Նախագծի հնարավորությունների ցուցակը (օրինակային տվյալներ)
const features = [
  { name: "Ամրագրման ձև", description: "Հյուրն ընտրում է օրը, ժամը և հյուրերի քանակը", done: true },
  { name: "Մուգ և բաց թեմա", description: "Էջի տեսքը փոխվում է մեկ կոճակով", done: true },
  { name: "Ամրագրումների ցուցակ", description: "Սրճարանը տեսնում է բոլոր նոր ամրագրումները", done: true },
  { name: "Ամրագրման հաստատում", description: "Սրճարանը հաստատում կամ մերժում է ամրագրումը", done: true },
  { name: "SMS ծանուցում", description: "Հյուրը ստանում է հաղորդագրություն հաստատումից հետո", done: true },
  { name: "Սեղանների քարտեզ", description: "Սրահի սխեմա՝ ազատ և զբաղված սեղաններով", done: true },
  { name: "Գրանցում և մուտք", description: "Հաշիվ՝ հեշավորված գաղտնաբառով և սեսիայով", done: true },
  { name: "Իմ ամրագրումները", description: "Օգտատիրոջ ամրագրումները պահվում են բազայում", done: true },
  { name: "Պրոֆիլի խմբագրում", description: "Անվան, ազգանվան և հեռախոսի փոփոխություն", done: false },
  { name: "Գաղտնաբառի փոփոխություն", description: "Հին գաղտնաբառի ստուգում և նորի պահում հեշով", done: false }
];

// Վերադարձնում է պատրաստ հնարավորությունների քանակը
function countDone(list) {
  let count = 0;
  for (const item of list) {
    if (item.done) {
      count++;
    }
  }
  return count;
}

// Ցույց ենք տալիս «Պատրաստ է X հնարավորություն Y-ից»
document.getElementById("featuresCount").textContent =
  "Պատրաստ է " + countDone(features) + " հնարավորություն " + features.length + "-ից";

// Կրկնությամբ ստեղծում ենք ցուցակի տարրերը
const featuresList = document.getElementById("featuresList");
for (const item of features) {
  const li = document.createElement("li");
  li.className = item.done ? "feature done" : "feature";

  // Պատրաստի առջև ✓, մնացածի առջև ○
  const mark = document.createElement("span");
  mark.className = "feature-mark";
  mark.textContent = item.done ? "✓" : "○";

  const text = document.createElement("div");
  const name = document.createElement("div");
  name.className = "feature-name";
  name.textContent = item.name;
  const desc = document.createElement("div");
  desc.className = "feature-desc";
  desc.textContent = item.description;
  text.append(name, desc);

  li.append(mark, text);
  featuresList.appendChild(li);
}

// ===== Ամրագրումներ =====

// Բանալին, որով ամրագրումները պահվում են զննարկչում
const STORAGE_KEY = "tablebook-bookings";

// Կարգավիճակների հայերեն անունները
const STATUS_TEXT = {
  pending: "Սպասում է",
  confirmed: "Հաստատված",
  rejected: "Մերժված"
};

// Բեռնում ենք պահված ամրագրումները (եթե չկան՝ դատարկ ցուցակ)
function loadBookings() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  } catch (e) {
    return []; // localStorage-ը հասանելի չէ կամ տվյալը վնասված է
  }
}

let bookings = loadBookings();

// Պահում ենք ամրագրումները զննարկչում
function saveBookings() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings));
  } catch (e) {
    // Եթե պահել չի ստացվում, ամրագրումները մնում են միայն էջում
  }
}

// Այսօրվա ամսաթիվը «ՏՏՏՏ-ԱԱ-ՕՕ» տեսքով
function todayString() {
  const d = new Date();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return d.getFullYear() + "-" + month + "-" + day;
}

// «2026-12-15»-ը դարձնում ենք «15.12.2026»
function formatDate(value) {
  const parts = value.split("-");
  return parts[2] + "." + parts[1] + "." + parts[0];
}

const bookingForm = document.getElementById("bookingForm");
const dateInput = document.getElementById("bookingDate");
const timeSelect = document.getElementById("bookingTime");
const formError = document.getElementById("formError");
const bookingsList = document.getElementById("bookingsList");

// Անցած օրերը չի կարելի ընտրել
dateInput.min = todayString();
dateInput.value = todayString();

// Լցնում ենք ժամերը 10:00-ից 22:00
for (let hour = 10; hour <= 22; hour++) {
  const option = document.createElement("option");
  option.value = hour + ":00";
  option.textContent = hour + ":00";
  timeSelect.appendChild(option);
}

// Ստուգում ենք ձևը․ վերադարձնում է սխալի տեքստը կամ դատարկ տող
function validateBooking(data) {
  if (data.name.length < 2) {
    return "Գրեք անունը (առնվազն 2 տառ)։";
  }
  // Ընդունում ենք +374XXXXXXXX կամ 0XXXXXXXX
  if (!/^(\+374|0)\d{8}$/.test(data.phone)) {
    return "Հեռախոսը պետք է լինի +374XXXXXXXX կամ 0XXXXXXXX տեսքով։";
  }
  if (!data.date || data.date < todayString()) {
    return "Ընտրեք այսօրվա կամ ապագա օր։";
  }
  if (!(data.guests >= 1 && data.guests <= 10)) {
    return "Հյուրերի քանակը պետք է լինի 1-ից 10։";
  }
  // Սեղանը պետք է ընտրված, ազատ և բավարար մեծ լինի
  const table = TABLES.find(function (t) { return t.id === data.tableId; });
  if (!table) {
    return "Ընտրեք սեղանը քարտեզի վրա։";
  }
  if (table.seats < data.guests) {
    return "Սեղան " + table.id + "-ը " + table.seats + " տեղանոց է, ընտրեք ավելի մեծը։";
  }
  if (isTableBusy(table.id, data.date, data.time)) {
    return "Սեղան " + table.id + "-ն այդ ժամին զբաղված է։";
  }
  return "";
}

// Ձևն ուղարկելիս ստեղծում ենք նոր ամրագրում
bookingForm.addEventListener("submit", async function (event) {
  event.preventDefault(); // Թույլ չենք տալիս էջին թարմանալ

  const data = {
    name: document.getElementById("guestName").value.trim(),
    phone: document.getElementById("guestPhone").value.replace(/[\s-]/g, ""),
    date: dateInput.value,
    time: timeSelect.value,
    guests: Number(document.getElementById("guestCount").value),
    tableId: selectedTableId
  };

  const error = validateBooking(data);
  formError.textContent = error;
  if (error) {
    return;
  }

  // Մուտք գործած օգտատիրոջ ամրագրումը պահում ենք նաև բազայում
  const user = await userReady;
  if (user) {
    const submitBtn = bookingForm.querySelector("button[type=submit]");
    submitBtn.disabled = true;
    const res = await api("POST", "/api/bookings", {
      date: data.date,
      time: data.time,
      guests: data.guests,
      table_id: data.tableId
    });
    submitBtn.disabled = false;
    if (!res.ok) {
      const errors = res.data.errors ? Object.values(res.data.errors) : [res.data.error];
      formError.textContent = errors.join(" ") || "Չհաջողվեց պահել ամրագրումը։";
      return;
    }
    data.serverId = res.data.booking.id;
  }

  // Նոր ամրագրումը սկսում է «Սպասում է» կարգավիճակով
  // Եզակի համար․ եթե այդպիսին արդեն կա, մեծացնում ենք 1-ով
  data.id = Date.now();
  while (bookings.some(function (b) { return b.id === data.id; })) {
    data.id++;
  }
  data.status = "pending";
  bookings.push(data);
  saveBookings();
  renderBookings();

  bookingForm.reset();
  dateInput.value = todayString();
  selectedTableId = null;
  renderTableMap();
  fillFromUser(user);
  if (user) {
    showToast("Ամրագրումը պահվեց ձեր պրոֆիլում։");
  }
});

// Մուտք գործածի անունը և հեռախոսը լրացնում ենք ինքնաբերաբար
function fillFromUser(user) {
  if (!user) {
    return;
  }
  document.getElementById("guestName").value = user.first_name + " " + user.last_name;
  document.getElementById("guestPhone").value = user.phone;
}

// Ձևի տակ հուշում ենք՝ մուտք գործել կամ նայել պրոֆիլը
userReady.then(function (user) {
  const hint = document.getElementById("loginHint");
  hint.innerHTML = "";
  const link = document.createElement("a");
  link.className = "text-link";
  if (user) {
    link.href = "/profile";
    link.textContent = "Իմ պրոֆիլը";
    hint.append("Ձեր ամրագրումները պահվում են պրոֆիլում՝ ", link, "։");
  } else {
    link.href = "/login";
    link.textContent = "Մուտք գործեք";
    hint.append(link, ", որ ամրագրումները պահվեն ձեր պրոֆիլում։");
  }
  fillFromUser(user);
});

// Փոխում ենք ամրագրման կարգավիճակը (հաստատել կամ մերժել)
function setStatus(id, status) {
  const booking = bookings.find(function (b) { return b.id === id; });
  if (!booking) {
    return;
  }
  booking.status = status;
  sendSms(booking);
  saveBookings();
  renderBookings();
}

// ===== SMS ծանուցում (սիմուլյացիա) =====
// Իսկական SMS ուղարկելու համար պետք է սերվեր, այստեղ միայն ցույց ենք տալիս

// 0XXXXXXXX-ը դարձնում ենք +374XXXXXXXX
function normalizePhone(phone) {
  return phone.startsWith("0") ? "+374" + phone.slice(1) : phone;
}

// Թաքցնում ենք համարը՝ թողնելով միայն վերջին 3 թվանշանը
function maskPhone(phone) {
  return "+374 ** *** " + normalizePhone(phone).slice(-3);
}

// Կազմում ենք հաղորդագրության տեքստը՝ ըստ կարգավիճակի
function smsText(booking) {
  const when = formatDate(booking.date) + ", " + booking.time;
  if (booking.status === "confirmed") {
    return "TableBook․ Բարև, " + booking.name + "։ Ձեր ամրագրումը (" + when +
      ", " + booking.guests + " հյուր) հաստատված է։ Սպասում ենք Ձեզ։";
  }
  return "TableBook․ Բարև, " + booking.name + "։ Ցավոք, " + when +
    "-ի ամրագրումը մերժված է։ Խնդրում ենք ընտրել այլ ժամ։";
}

// «Ուղարկում» ենք SMS-ը․ պահում ենք պատմության մեջ և ցույց տալիս ծանուցում
function sendSms(booking) {
  const text = smsText(booking);
  if (!booking.messages) {
    booking.messages = [];
  }
  booking.messages.push(text);
  showToast("SMS ուղարկվեց " + maskPhone(booking.phone) + "\n" + text);
}

const toast = document.getElementById("toast");
let toastTimer;

// Ցույց ենք տալիս ծանուցումը 4 վայրկյան
function showToast(message) {
  toast.innerText = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function () {
    toast.classList.remove("show");
  }, 4000);
}

// Նկարում ենք ամրագրումների ցուցակը
function renderBookings() {
  // Ամրագրումները փոխվել են, թարմացնում ենք նաև քարտեզը
  renderTableMap();

  bookingsList.innerHTML = "";

  if (bookings.length === 0) {
    const empty = document.createElement("li");
    empty.className = "bookings-empty";
    empty.textContent = "Դեռ ամրագրումներ չկան։";
    bookingsList.appendChild(empty);
    return;
  }

  for (const booking of bookings) {
    const li = document.createElement("li");
    li.className = "booking";

    // Վերևի տող՝ անուն և կարգավիճակ
    const top = document.createElement("div");
    top.className = "booking-top";
    const name = document.createElement("strong");
    name.textContent = booking.name;
    const status = document.createElement("span");
    status.className = "status status-" + booking.status;
    status.textContent = STATUS_TEXT[booking.status];
    top.append(name, status);

    // Ամրագրման մանրամասները
    const info = document.createElement("div");
    info.className = "booking-info";
    info.textContent = formatDate(booking.date) + ", " + booking.time +
      " · " + booking.guests + " հյուր" +
      (booking.tableId ? " · Սեղան " + booking.tableId : "");

    li.append(top, info);

    // Ուղարկված SMS-ների պատմությունը
    if (booking.messages && booking.messages.length > 0) {
      const smsList = document.createElement("ul");
      smsList.className = "sms-list";
      for (const message of booking.messages) {
        const smsItem = document.createElement("li");
        const label = document.createElement("span");
        label.className = "sms-label";
        label.textContent = "SMS " + maskPhone(booking.phone) + "․ ";
        smsItem.append(label, message);
        smsList.appendChild(smsItem);
      }
      li.appendChild(smsList);
    }

    // Կոճակները ցույց ենք տալիս միայն սպասող ամրագրումների համար
    if (booking.status === "pending") {
      const actions = document.createElement("div");
      actions.className = "booking-actions";

      const confirmBtn = document.createElement("button");
      confirmBtn.type = "button";
      confirmBtn.className = "btn btn-small";
      confirmBtn.textContent = "Հաստատել";
      confirmBtn.addEventListener("click", function () {
        setStatus(booking.id, "confirmed");
      });

      const rejectBtn = document.createElement("button");
      rejectBtn.type = "button";
      rejectBtn.className = "btn btn-small btn-reject";
      rejectBtn.textContent = "Մերժել";
      rejectBtn.addEventListener("click", function () {
        setStatus(booking.id, "rejected");
      });

      actions.append(confirmBtn, rejectBtn);
      li.appendChild(actions);
    }

    bookingsList.appendChild(li);
  }
}

// ===== Սեղանների քարտեզ =====

// Սրահի սեղանները՝ համար և տեղերի քանակ
const TABLES = [
  { id: 1, seats: 2 }, { id: 2, seats: 2 }, { id: 3, seats: 4 }, { id: 4, seats: 4 },
  { id: 5, seats: 4 }, { id: 6, seats: 6 }, { id: 7, seats: 6 }, { id: 8, seats: 10 }
];

const tableMap = document.getElementById("tableMap");
let selectedTableId = null; // Հյուրի ընտրած սեղանը

// Սեղանը զբաղված է, եթե նույն օրվա և ժամի չմերժված ամրագրում ունի
function isTableBusy(tableId, date, time) {
  return bookings.some(function (b) {
    return b.tableId === tableId && b.date === date &&
      b.time === time && b.status !== "rejected";
  });
}

// Նկարում ենք քարտեզը՝ ըստ ընտրված օրվա, ժամի և հյուրերի քանակի
function renderTableMap() {
  const date = dateInput.value;
  const time = timeSelect.value;
  const guests = Number(document.getElementById("guestCount").value) || 1;

  tableMap.innerHTML = "";
  for (const table of TABLES) {
    const busy = isTableBusy(table.id, date, time);
    const tooSmall = table.seats < guests;

    // Եթե ընտրված սեղանն այլևս հասանելի չէ, հանում ենք ընտրությունը
    if (table.id === selectedTableId && (busy || tooSmall)) {
      selectedTableId = null;
    }

    const spot = document.createElement("button");
    spot.type = "button";
    spot.className = "table-spot";
    spot.disabled = busy || tooSmall;
    if (busy) {
      spot.classList.add("busy");
    } else if (tooSmall) {
      spot.classList.add("small-table");
    }
    if (table.id === selectedTableId) {
      spot.classList.add("selected");
    }

    const label = document.createElement("small");
    label.textContent = busy ? "զբաղված" : table.seats + " տեղ";
    spot.append("Սեղան " + table.id, label);

    // Սեղմելիս ընտրում ենք այս սեղանը
    spot.addEventListener("click", function () {
      selectedTableId = table.id;
      renderTableMap();
    });

    tableMap.appendChild(spot);
  }
}

// Օրը, ժամը կամ հյուրերի քանակը փոխելիս թարմացնում ենք քարտեզը
dateInput.addEventListener("change", renderTableMap);
timeSelect.addEventListener("change", renderTableMap);
document.getElementById("guestCount").addEventListener("input", renderTableMap);

// Էջը բացելիս ցույց ենք տալիս պահված ամրագրումները
renderBookings();
