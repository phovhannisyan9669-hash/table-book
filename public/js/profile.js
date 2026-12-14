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
});
