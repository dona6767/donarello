const form = document.getElementById("shootingForm");
const success = document.getElementById("success");
const neueAnfrage = document.getElementById("neueAnfrage");
const datum = document.getElementById("datum");
const sendeButton = form.querySelector(".submit");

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

// Allgemeine Fehlermeldung (z. B. wenn der Server nicht antwortet)
let formFehler = null;
function zeigeFormFehler(text) {
  if (!text && !formFehler) return;
  if (!formFehler) {
    formFehler = document.createElement("p");
    formFehler.className = "error form-error";
    formFehler.setAttribute("role", "alert");
    sendeButton.before(formFehler);
  }
  formFehler.textContent = text;
}

// Live-Prüfung, sobald ein Feld verlassen oder korrigiert wird
form.querySelectorAll("input, select").forEach((el) => {
  el.addEventListener("blur", () => pruefeFeld(el));
  el.addEventListener("input", () => {
    if (el.closest(".field").classList.contains("invalid")) pruefeFeld(el);
  });
});

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  zeigeFormFehler("");

  const felder = [...form.querySelectorAll("input, select")];
  const ergebnisse = felder.map(pruefeFeld);
  const ersterFehler = felder[ergebnisse.indexOf(false)];

  if (ersterFehler) {
    ersterFehler.focus();
    return;
  }

  const daten = Object.fromEntries(new FormData(form));

  // Button sperren, damit nicht doppelt gesendet wird
  sendeButton.disabled = true;
  sendeButton.textContent = "Wird gesendet …";

  try {
    const res = await fetch("anfragen.php", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(daten),
    });
    const ergebnis = await res.json();

    if (!res.ok || !ergebnis.ok) {
      zeigeFormFehler(ergebnis.meldung || "Bitte prüfe deine Eingaben.");
      return;
    }

    form.hidden = true;
    success.hidden = false;
    success.focus();
  } catch (err) {
    zeigeFormFehler(
      "Die Anfrage konnte nicht gesendet werden. Bitte versuche es später erneut."
    );
  } finally {
    sendeButton.disabled = false;
    sendeButton.textContent = "Anfrage senden";
  }
});

neueAnfrage.addEventListener("click", () => {
  form.reset();
  zeigeFormFehler("");
  form.querySelectorAll(".field").forEach((f) => {
    f.classList.remove("invalid");
    f.querySelector(".error").textContent = "";
  });
  success.hidden = true;
  form.hidden = false;
  form.querySelector("input").focus();
});