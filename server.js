// TableBook սերվեր․ Express + express-session + SQLite (node:sqlite)
const path = require("node:path");

// Կարդում ենք .env ֆայլը (SESSION_SECRET, PORT)
try {
  process.loadEnvFile(path.join(__dirname, ".env"));
} catch (e) {
  // .env չկա․ կօգտագործվեն միջավայրի փոփոխականները
}

const express = require("express");
const session = require("express-session");
const bcrypt = require("bcryptjs");
const db = require("./lib/db");
const Validation = require("./public/js/validation");

if (!process.env.SESSION_SECRET || process.env.SESSION_SECRET.length < 16) {
  console.error("SESSION_SECRET-ը բացակայում է կամ կարճ է։ Ստեղծեք .env ֆայլ .env.example-ի օրինակով։");
  process.exit(1);
}

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const BCRYPT_ROUNDS = 12;
const PUBLIC_DIR = path.join(__dirname, "public");

app.disable("x-powered-by");
app.use(express.json({ limit: "10kb" }));

// Սեսիա․ cookie-ն հասանելի չէ JavaScript-ին (httpOnly) և չի ուղարկվում այլ կայքերից (sameSite)
app.use(session({
  name: "tablebook.sid",
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 7 * 24 * 60 * 60 * 1000
  }
}));

// ===== Օգնական ֆունկցիաներ =====

// Օգտատիրոջ տվյալները՝ առանց գաղտնաբառի և հեշի
const selectPublicUser = db.prepare(
  "SELECT id, first_name, last_name, phone, email, created_at FROM users WHERE id = ?"
);
const selectUserByEmail = db.prepare(
  "SELECT id, password_hash FROM users WHERE email = ?"
);
const insertUser = db.prepare(
  "INSERT INTO users (first_name, last_name, phone, email, password_hash) VALUES (?, ?, ?, ?, ?)"
);

function currentUser(req) {
  if (!req.session.userId) {
    return null;
  }
  return selectPublicUser.get(req.session.userId) || null;
}

// Նոր սեսիա մուտքից հետո (պաշտպանում է session fixation-ից)
function startSession(req, userId) {
  return new Promise(function (resolve, reject) {
    req.session.regenerate(function (err) {
      if (err) return reject(err);
      req.session.userId = userId;
      req.session.save(function (saveErr) {
        if (saveErr) return reject(saveErr);
        resolve();
      });
    });
  });
}

// API-ի համար․ առանց մուտքի՝ 401
function requireAuth(req, res, next) {
  const user = currentUser(req);
  if (!user) {
    return res.status(401).json({ error: "Մուտք գործեք ձեր հաշիվ։" });
  }
  req.user = user;
  next();
}

// Կեղծ հեշ․ եթե email-ը չկա, միևնույն է ստուգում ենք, որ պատասխանի ժամանակը չմատնի դա
const DUMMY_HASH = bcrypt.hashSync("dummy-password-for-timing", BCRYPT_ROUNDS);

// Մուտքի փորձերի պարզ սահմանափակում՝ 10 սխալ փորձ 15 րոպեում
const loginAttempts = new Map();
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_MAX = 10;

function tooManyAttempts(key) {
  const entry = loginAttempts.get(key);
  if (!entry || Date.now() - entry.first > LOGIN_WINDOW_MS) {
    return false;
  }
  return entry.count >= LOGIN_MAX;
}

function recordFailedAttempt(key) {
  const entry = loginAttempts.get(key);
  if (!entry || Date.now() - entry.first > LOGIN_WINDOW_MS) {
    loginAttempts.set(key, { first: Date.now(), count: 1 });
  } else {
    entry.count++;
  }
}

// ===== Էջեր =====

function sendPage(name) {
  return function (req, res) {
    res.sendFile(path.join(PUBLIC_DIR, name));
  };
}

// Մուտք գործածին գրանցման/մուտքի էջ ցույց չենք տալիս
function guestOnly(req, res, next) {
  if (currentUser(req)) {
    return res.redirect("/profile");
  }
  next();
}

// Պրոֆիլը միայն մուտք գործածների համար է
function usersOnly(req, res, next) {
  if (!currentUser(req)) {
    return res.redirect("/login");
  }
  next();
}

app.get("/login", guestOnly, sendPage("login.html"));
app.get("/register", guestOnly, sendPage("register.html"));
app.get("/profile", usersOnly, sendPage("profile.html"));

app.use(express.static(PUBLIC_DIR, { extensions: ["html"] }));

// ===== API =====

// Գրանցում
app.post("/api/register", async function (req, res, next) {
  try {
    const { values, errors } = Validation.validateRegistration(req.body || {});
    if (!errors.email && selectUserByEmail.get(values.email)) {
      errors.email = "Այս email-ով հաշիվ արդեն կա։";
    }
    if (Validation.hasErrors(errors)) {
      return res.status(400).json({ errors: errors });
    }

    // Պահում ենք միայն գաղտնաբառի հեշը
    const hash = await bcrypt.hash(values.password, BCRYPT_ROUNDS);
    let result;
    try {
      result = insertUser.run(values.first_name, values.last_name, values.phone, values.email, hash);
    } catch (e) {
      if (String(e.message).includes("UNIQUE")) {
        return res.status(400).json({ errors: { email: "Այս email-ով հաշիվ արդեն կա։" } });
      }
      throw e;
    }

    const userId = Number(result.lastInsertRowid);
    await startSession(req, userId);
    res.status(201).json({ user: selectPublicUser.get(userId) });
  } catch (err) {
    next(err);
  }
});

// Մուտք
app.post("/api/login", async function (req, res, next) {
  try {
    const { values, errors } = Validation.validateLogin(req.body || {});
    if (Validation.hasErrors(errors)) {
      return res.status(400).json({ errors: errors });
    }

    const limitKey = req.ip + "|" + values.email;
    if (tooManyAttempts(limitKey)) {
      return res.status(429).json({
        errors: { password: "Շատ սխալ փորձեր։ Փորձեք 15 րոպե հետո։" }
      });
    }

    const row = selectUserByEmail.get(values.email);
    const ok = await bcrypt.compare(values.password, row ? row.password_hash : DUMMY_HASH);
    if (!row || !ok) {
      recordFailedAttempt(limitKey);
      // Չենք ասում՝ որն է սխալ, որ չբացահայտենք գոյություն ունեցող email-ները
      return res.status(400).json({ errors: { password: "Email-ը կամ գաղտնաբառը սխալ է։" } });
    }

    loginAttempts.delete(limitKey);
    await startSession(req, row.id);
    res.json({ user: selectPublicUser.get(row.id) });
  } catch (err) {
    next(err);
  }
});

// Դուրս գալ
app.post("/api/logout", function (req, res, next) {
  req.session.destroy(function (err) {
    if (err) return next(err);
    res.clearCookie("tablebook.sid");
    res.json({ ok: true });
  });
});

// Ընթացիկ օգտատերը (առանց գաղտնաբառի և հեշի)
app.get("/api/me", requireAuth, function (req, res) {
  res.json({ user: req.user });
});

// ===== Պրոֆիլի խմբագրում =====

const updateProfile = db.prepare(
  "UPDATE users SET first_name = ?, last_name = ?, phone = ? WHERE id = ?"
);

// Փոխում ենք միայն անունը, ազգանունը և հեռախոսը (email-ը և գաղտնաբառը՝ ոչ)
app.put("/api/me", requireAuth, function (req, res) {
  // Նույն ստուգումները, ինչ գրանցման ժամանակ
  const { values, errors } = Validation.validateProfile(req.body || {});
  if (Validation.hasErrors(errors)) {
    return res.status(400).json({ errors: errors });
  }
  updateProfile.run(values.first_name, values.last_name, values.phone, req.user.id);
  res.json({ user: selectPublicUser.get(req.user.id) });
});

// ===== Գաղտնաբառի փոփոխություն =====

const selectPasswordHash = db.prepare("SELECT password_hash FROM users WHERE id = ?");
const updatePasswordHash = db.prepare("UPDATE users SET password_hash = ? WHERE id = ?");

app.put("/api/me/password", requireAuth, async function (req, res, next) {
  try {
    const { values, errors } = Validation.validatePasswordChange(req.body || {});
    if (Validation.hasErrors(errors)) {
      return res.status(400).json({ errors: errors });
    }

    // Հին գաղտնաբառի գուշակումը սահմանափակում ենք նույն կերպ, ինչ մուտքը
    const limitKey = "password|" + req.user.id;
    if (tooManyAttempts(limitKey)) {
      return res.status(429).json({
        errors: { old_password: "Շատ սխալ փորձեր։ Փորձեք 15 րոպե հետո։" }
      });
    }

    // Հին գաղտնաբառը ստուգում ենք սերվերում՝ պահված հեշի հետ
    const row = selectPasswordHash.get(req.user.id);
    const ok = await bcrypt.compare(values.old_password, row.password_hash);
    if (!ok) {
      recordFailedAttempt(limitKey);
      return res.status(400).json({ errors: { old_password: "Հին գաղտնաբառը սխալ է։" } });
    }

    // Նորը պահում ենք միայն հեշով
    loginAttempts.delete(limitKey);
    const hash = await bcrypt.hash(values.new_password, BCRYPT_ROUNDS);
    updatePasswordHash.run(hash, req.user.id);

    // Նոր սեսիա, որ հին սեսիայի նույնացուցիչն այլևս չաշխատի
    await startSession(req, req.user.id);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// ===== Իմ ամրագրումները =====

const insertBooking = db.prepare(
  "INSERT INTO bookings (user_id, date, time, guests, table_id) VALUES (?, ?, ?, ?, ?)"
);
const selectBooking = db.prepare(
  "SELECT id, date, time, guests, table_id, created_at FROM bookings WHERE id = ? AND user_id = ?"
);
// Միայն տվյալ օգտատիրոջ ամրագրումները
const selectMyBookings = db.prepare(
  "SELECT id, date, time, guests, table_id, created_at FROM bookings " +
  "WHERE user_id = ? ORDER BY date, CAST(substr(time, 1, instr(time, ':') - 1) AS INTEGER), id"
);

// Այսօրվա ամսաթիվը սերվերի տեղական ժամով
function todayString() {
  const d = new Date();
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" +
    String(d.getDate()).padStart(2, "0");
}

// Նոր ամրագրում․ user_id-ն վերցնում ենք միայն սեսիայից, երբեք հարցումից
app.post("/api/bookings", requireAuth, function (req, res) {
  const { values, errors } = Validation.validateBooking(req.body || {}, todayString());
  if (Validation.hasErrors(errors)) {
    return res.status(400).json({ errors: errors });
  }
  const result = insertBooking.run(req.user.id, values.date, values.time, values.guests, values.table_id);
  res.status(201).json({ booking: selectBooking.get(Number(result.lastInsertRowid), req.user.id) });
});

app.get("/api/bookings/mine", requireAuth, function (req, res) {
  res.json({ bookings: selectMyBookings.all(req.user.id) });
});

// Անհայտ API հասցե
app.use("/api", function (req, res) {
  res.status(404).json({ error: "Չգտնվեց։" });
});

// Սխալների մշակում
app.use(function (err, req, res, next) {
  if (err.type === "entity.parse.failed" || err.type === "entity.too.large") {
    return res.status(400).json({ error: "Սխալ հարցում։" });
  }
  console.error(err);
  res.status(500).json({ error: "Սերվերի սխալ։ Փորձեք մի փոքր ուշ։" });
});

app.listen(PORT, function () {
  console.log("TableBook-ը աշխատում է՝ http://localhost:" + PORT);
});
