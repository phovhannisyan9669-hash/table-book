// Ընդհանուր ստուգումներ․ նույն ֆայլն աշխատում է և՛ զննարկչում, և՛ սերվերում,
// որպեսզի կանոնները և սխալի տեքստերը միշտ նույնը լինեն
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api; // Node.js (սերվեր)
  } else {
    root.Validation = api; // Զննարկիչ
  }
})(typeof self !== "undefined" ? self : this, function () {
  // Անուն/ազգանուն․ տառեր (հայերեն, լատիներեն և այլն), բացատ, գծիկ, ապաթարց
  const NAME_RE = /^\p{L}[\p{L}\s'’-]{1,49}$/u;
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  function str(value) {
    return typeof value === "string" ? value.trim() : "";
  }

  // Հեռախոսը բերում ենք +374XXXXXXXX տեսքի, սխալի դեպքում՝ null
  function normalizePhone(raw) {
    const phone = str(raw).replace(/[\s()-]/g, "");
    if (/^0\d{8}$/.test(phone)) {
      return "+374" + phone.slice(1);
    }
    if (/^\+374\d{8}$/.test(phone)) {
      return phone;
    }
    return null;
  }

  // Ստուգում է անունը կամ ազգանունը
  function checkName(value, emptyText, invalidText) {
    if (!value) {
      return emptyText;
    }
    if (!NAME_RE.test(value)) {
      return invalidText;
    }
    return "";
  }

  // Գաղտնաբառ․ առնվազն 8 նիշ, առավելագույնը 72 բայթ (bcrypt-ի սահմանը)
  function checkPassword(value, emptyText) {
    if (!value) {
      return emptyText;
    }
    if (value.length < 8) {
      return "Գաղտնաբառը պետք է ունենա առնվազն 8 նիշ։";
    }
    if (new TextEncoder().encode(value).length > 72) {
      return "Գաղտնաբառը չափազանց երկար է։";
    }
    return "";
  }

  // Պրոֆիլի դաշտերը․ օգտագործվում է գրանցման և պրոֆիլի խմբագրման ժամանակ
  function validateProfile(input) {
    const values = {
      first_name: str(input.first_name),
      last_name: str(input.last_name),
      phone: normalizePhone(input.phone)
    };
    const errors = {};

    const firstError = checkName(values.first_name, "Գրեք անունը։",
      "Անունը պետք է ունենա 2-ից 50 տառ (թույլատրվում են բացատ և գծիկ)։");
    if (firstError) errors.first_name = firstError;

    const lastError = checkName(values.last_name, "Գրեք ազգանունը։",
      "Ազգանունը պետք է ունենա 2-ից 50 տառ (թույլատրվում են բացատ և գծիկ)։");
    if (lastError) errors.last_name = lastError;

    if (!str(input.phone)) {
      errors.phone = "Գրեք հեռախոսահամարը։";
    } else if (!values.phone) {
      errors.phone = "Հեռախոսը պետք է լինի +374XXXXXXXX կամ 0XXXXXXXX տեսքով։";
    }

    return { values: values, errors: errors };
  }

  // Գրանցման ձևը
  function validateRegistration(input) {
    const result = validateProfile(input);
    const errors = result.errors;
    const values = result.values;

    values.email = str(input.email).toLowerCase();
    if (!values.email) {
      errors.email = "Գրեք email-ը։";
    } else if (values.email.length > 254 || !EMAIL_RE.test(values.email)) {
      errors.email = "Email-ը սխալ է, օրինակ՝ name@example.com։";
    }

    const password = typeof input.password === "string" ? input.password : "";
    const passwordError = checkPassword(password, "Գրեք գաղտնաբառը։");
    if (passwordError) {
      errors.password = passwordError;
    }
    if (!passwordError && input.password_confirm !== password) {
      errors.password_confirm = "Գաղտնաբառերը չեն համընկնում։";
    }
    values.password = password;

    return { values: values, errors: errors };
  }

  // Մուտքի ձևը
  function validateLogin(input) {
    const values = {
      email: str(input.email).toLowerCase(),
      password: typeof input.password === "string" ? input.password : ""
    };
    const errors = {};
    if (!values.email) {
      errors.email = "Գրեք email-ը։";
    }
    if (!values.password) {
      errors.password = "Գրեք գաղտնաբառը։";
    }
    return { values: values, errors: errors };
  }

  // Ամրագրում․ today-ը «ՏՏՏՏ-ԱԱ-ՕՕ» տեսքով է, որ անցած օրերը մերժենք
  function validateBooking(input, today) {
    const values = {
      date: str(input.date),
      time: str(input.time),
      guests: Number(input.guests),
      table_id: input.table_id === undefined || input.table_id === null || input.table_id === ""
        ? null : Number(input.table_id)
    };
    const errors = {};

    if (!/^\d{4}-\d{2}-\d{2}$/.test(values.date) || isNaN(Date.parse(values.date)) || values.date < today) {
      errors.date = "Ընտրեք այսօրվա կամ ապագա օր։";
    }
    // Ժամերը 10:00-ից 22:00, ամբողջ ժամերով
    const hour = /^(\d{1,2}):00$/.exec(values.time);
    if (!hour || Number(hour[1]) < 10 || Number(hour[1]) > 22) {
      errors.time = "Ընտրեք ժամը 10:00-ից 22:00։";
    }
    if (!Number.isInteger(values.guests) || values.guests < 1 || values.guests > 10) {
      errors.guests = "Հյուրերի քանակը պետք է լինի 1-ից 10։";
    }
    if (values.table_id !== null && (!Number.isInteger(values.table_id) || values.table_id < 1 || values.table_id > 8)) {
      errors.table_id = "Սեղանը սխալ է։";
    }
    return { values: values, errors: errors };
  }

  function hasErrors(errors) {
    return Object.keys(errors).length > 0;
  }

  return {
    normalizePhone: normalizePhone,
    checkPassword: checkPassword,
    validateProfile: validateProfile,
    validateRegistration: validateRegistration,
    validateLogin: validateLogin,
    validateBooking: validateBooking,
    hasErrors: hasErrors
  };
});
