const form = document.getElementById("shootingForm");
const success = document.getElementById("success");
const neueAnfrage = document.getElementById("neueAnfrage");
const datum = document.getElementById("datum");

// Frühestes wählbares Datum = heute
const heute = new Date();
const iso = new Date(heute.getTime() - heute.getTimezoneOffset() * 60000)
  .toISOString()
  .split("T")[0];
datum.min = iso;

// Regeln pro Feld: gibt eine Fehlermeldung zurück oder "" wenn alles passt
const regeln = {
  vorname: (v) => (v.trim() ? "" : "Bitte gib deinen Vornamen ein."),
  nachname: (v) => (v.trim() ? "" : "Bitte gib deinen Nachnamen ein."),
  typ: (v) => (v ? "" : "Bitte wähle eine Art von Shooting."),
  telefon: (v) => {
    const ziffern = v.replace(/\D/g, "");
    if (!v.trim()) return "Bitte gib deine Telefonnummer ein.";
    if (!/^[+\d\s()\/-]+$/.test(v) || ziffern.length < 7)
      return "Bitte gib eine gültige Telefonnummer ein.";
    return "";
  },
  email: (v) => {
    if (!v.trim()) return "Bitte gib deine E-Mail ein.";
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim())
      ? ""
      : "Bitte gib eine gültige E-Mail ein.";
  },
  datum: (v) => {
    if (!v) return "Bitte wähle ein Wunschdatum.";
    return v < iso ? "Das Datum darf nicht in der Vergangenheit liegen." : "";
  },
};

function pruefeFeld(input) {
  const feld = input.closest(".field");
  const meldung = regeln[input.name](input.value);
  feld.classList.toggle("invalid", Boolean(meldung));
  feld.querySelector(".error").textContent = meldung;
  input.setAttribute("aria-invalid", meldung ? "true" : "false");
  return !meldung;
}

// Live-Prüfung, sobald ein Feld verlassen oder korrigiert wird
form.querySelectorAll("input, select").forEach((el) => {
  el.addEventListener("blur", () => pruefeFeld(el));
  el.addEventListener("input", () => {
    if (el.closest(".field").classList.contains("invalid")) pruefeFeld(el);
  });
});

form.addEventListener("submit", (e) => {
  e.preventDefault();

  const felder = [...form.querySelectorAll("input, select")];
  const ergebnisse = felder.map(pruefeFeld);
  const ersterFehler = felder[ergebnisse.indexOf(false)];

  if (ersterFehler) {
    ersterFehler.focus();
    return;
  }

  const daten = Object.fromEntries(new FormData(form));
  console.log("Neue Anfrage:", daten);

  // HIER kannst du die Daten an ein Backend schicken, z. B.:
  // fetch("https://dein-server.ch/anfrage", {
  //   method: "POST",
  //   headers: { "Content-Type": "application/json" },
  //   body: JSON.stringify(daten),
  // });

  form.hidden = true;
  success.hidden = false;
  success.focus();
});

neueAnfrage.addEventListener("click", () => {
  form.reset();
  form.querySelectorAll(".field").forEach((f) => {
    f.classList.remove("invalid");
    f.querySelector(".error").textContent = "";
  });
  success.hidden = true;
  form.hidden = false;
  form.querySelector("input").focus();
});