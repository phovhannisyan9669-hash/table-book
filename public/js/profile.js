// «Իմ պրոֆիլը» էջը

// +37491234567 → +374 91 234 567
function formatPhone(phone) {
  const m = /^\+374(\d{2})(\d{3})(\d{3})$/.exec(phone || "");
  return m ? "+374 " + m[1] + " " + m[2] + " " + m[3] : phone;
}

// «2026-12-14 10:20:00» → «14.12.2026»
function formatDay(value) {
  const day = String(value || "").slice(0, 10).split("-");
  return day.length === 3 ? day[2] + "." + day[1] + "." + day[0] : "";
}

// Լցնում ենք պրոֆիլի տվյալները
function renderProfile(user) {
  document.getElementById("profileAvatar").textContent = initials(user);
  document.getElementById("profileName").textContent = user.first_name + " " + user.last_name;
  document.getElementById("profileEmail").textContent = user.email;
  document.getElementById("profilePhone").textContent = formatPhone(user.phone);
  document.getElementById("profileCreated").textContent = formatDay(user.created_at);
}

// ===== Իմ ամրագրումները =====

// Բեռնում և ցույց ենք տալիս միայն այս օգտատիրոջ ամրագրումները
async function loadMyBookings() {
  const list = document.getElementById("myBookings");
  const res = await api("GET", "/api/bookings/mine");
  list.innerHTML = "";

  if (!res.ok) {
    const error = document.createElement("li");
    error.className = "bookings-empty";
    error.textContent = res.data.error || "Չհաջողվեց բեռնել ամրագրումները։";
    list.appendChild(error);
    return;
  }

  if (res.data.bookings.length === 0) {
    const empty = document.createElement("li");
    empty.className = "bookings-empty";
    empty.append("Դեռ ամրագրումներ չկան։ ");
    const link = document.createElement("a");
    link.href = "/";
    link.className = "text-link";
    link.textContent = "Ամրագրել սեղան";
    empty.appendChild(link);
    list.appendChild(empty);
    return;
  }

  for (const booking of res.data.bookings) {
    const li = document.createElement("li");
    li.className = "booking";
    const when = document.createElement("strong");
    when.textContent = formatDay(booking.date) + ", " + booking.time;
    const info = document.createElement("div");
    info.className = "booking-info";
    info.textContent = booking.guests + " հյուր" +
      (booking.table_id ? " · Սեղան " + booking.table_id : "");
    li.append(when, info);
    list.appendChild(li);
  }
}

// Դուրս գալ․ ջնջում ենք սեսիան սերվերում և անցնում գլխավոր էջ
document.getElementById("logoutBtn").addEventListener("click", async function () {
  await api("POST", "/api/logout");
  window.location.href = "/";
});

// Էջը բացելիս ստանում ենք օգտատիրոջը․ եթե սեսիան ավարտվել է, ուղարկում ենք մուտքի էջ
userReady.then(function (user) {
  if (!user) {
    window.location.href = "/login";
    return;
  }
  renderProfile(user);
  loadMyBookings();
});
