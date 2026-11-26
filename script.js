// ===== Données du restaurant =====
const espaces = [
  { numero: "1", nom: "Table 1", places: 2, zone: "salle" },
  { numero: "2", nom: "Table 2", places: 2, zone: "salle" },
  { numero: "3", nom: "Table 3", places: 4, zone: "salle" },
  { numero: "4", nom: "Table 4", places: 4, zone: "salle" },
  { numero: "V1", nom: "Table VIP 1", places: 4, zone: "vip" },
  { numero: "V2", nom: "Table VIP 2", places: 6, zone: "vip" },
  { numero: "V3", nom: "Table VIP 3", places: 8, zone: "vip" }
];

const zones = {
  salle: "Salle principale",
  vip: "Espace VIP"
};

const plats = [
  { nom: "Poisson braisé & Attiéké", description: "Poisson grillé, semoule de manioc, sauce pimentée et légumes", prix: 4500, categorie: "Plats", image: "poison brèsé.jpeg" },
  { nom: "Pâte blanche & Sauce feuille", description: "Sauce aux feuilles et à la viande, servie avec pâte de maïs", prix: 4000, categorie: "Plats", image: "sauce légume.jpeg" },
  { nom: "Atassi royal", description: "Riz et haricots rouges, sauce tomate, œuf, poisson et spaghetti", prix: 3000, categorie: "Plats", image: "atassi.jpeg" },
  { nom: "Riz au gras & Poulet braisé", description: "Riz parfumé aux épices, poulet grillé, carottes et pommes de terre", prix: 3800, categorie: "Plats", image: "riz au gras.jpeg" },
  { nom: "Telibô & Sauce gombo", description: "Pâte d'igname brune, sauce gombo gluante aux crevettes et viande", prix: 4200, categorie: "Plats", image: "télibo.jpeg" },
  { nom: "Jus de Bissap frais", description: "Infusion d'hibiscus maison, menthe et pointe de vanille", prix: 1000, categorie: "Boissons et desserts", image: "images/bissap.jpg" },
  { nom: "Jus de Gingembre maison", description: "Gingembre frais pressé, citron vert et ananas", prix: 1000, categorie: "Boissons et desserts", image: "images/gingembre.jpg" },
  { nom: "Jus de Baobab (Bouye)", description: "Boisson onctueuse au fruit de baobab", prix: 1200, categorie: "Boissons et desserts", image: "images/baobab.jpg" },
  { nom: "Tchapalo frais", description: "Boisson fermentée traditionnelle à base de mil", prix: 1000, categorie: "Boissons et desserts", image: "images/tchapalo.jpg" },
  { nom: "Beignets de banane", description: "Banane plantain mûre frite, croustillante et dorée", prix: 1500, categorie: "Boissons et desserts", image: "images/beignets-banane.jpg" },
  { nom: "Dèguè au yaourt", description: "Perles de mil et yaourt frais sucré", prix: 1500, categorie: "Boissons et desserts", image: "images/degue.jpg" },
  { nom: "Salade de fruits tropicaux", description: "Mangue, papaye, ananas et banane fraîche", prix: 1500, categorie: "Boissons et desserts", image: "images/salade-fruits.jpg" }
];

// getDay() : 0 = dimanche, 1 = lundi, ..., 6 = samedi. Fermé le lundi.
const joursOuverts = [2, 3, 4, 5, 6, 0];
const nomsJours = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];

// Fidélité : 2 réservations = 1 point, 10 points = 1 plat offert, remise à zéro chaque trimestre
const RESERVATIONS_PAR_POINT = 2;
const SEUIL_PLAT_OFFERT = 10;

const libellesNotes = {
  1: "1/5 — À améliorer",
  2: "2/5 — Moyen",
  3: "3/5 — Satisfaisant",
  4: "4/5 — Très bien",
  5: "5/5 — Exceptionnel (5 étoiles)"
};

// ===== Variables d'état =====
let reservations = [];
let avisClients = [];
let fidelite = {};
let reservationCourante = null;
let noteSelectionnee = 0;
let totalAfficheActuel = 0;
let timerToast = null;

function $(id) {
  return document.getElementById(id);
}

// ===== Fidélité par trimestre =====
// Trimestre en cours, par exemple "2026-T4" (T1 = janvier à mars, T2 = avril à juin, etc.)
function trimestreActuel() {
  let d = new Date();
  return d.getFullYear() + "-T" + (Math.floor(d.getMonth() / 3) + 1);
}

// Nom lisible du trimestre, par exemple "T4 2026"
function nomTrimestre() {
  let d = new Date();
  return "T" + (Math.floor(d.getMonth() / 3) + 1) + " " + d.getFullYear();
}

function normaliserNom(nom) {
  return nom.trim().toLowerCase().replace(/\s+/g, " ");
}

// Renvoie les données du client pour le trimestre en cours.
// Si le trimestre a changé, les compteurs repartent à zéro.
function lireFidelite(nom) {
  let cle = normaliserNom(nom);
  let t = trimestreActuel();
  let f = cle ? fidelite[cle] : null;
  if (!f || f.trimestre !== t) {
    return { trimestre: t, reservations: 0, utilises: 0 };
  }
  return f;
}

// Points disponibles : 1 point toutes les 2 réservations, moins les points déjà utilisés
function pointsPour(f) {
  return Math.max(0, Math.floor(f.reservations / RESERVATIONS_PAR_POINT) - f.utilises);
}

function obtenirPoints(nom) {
  return pointsPour(lireFidelite(nom));
}

// Points que le client aura après la réservation en cours
function pointsApres(nom) {
  let f = lireFidelite(nom);
  return pointsPour({ trimestre: f.trimestre, reservations: f.reservations + 1, utilises: f.utilises });
}

// Nombre de réservations encore nécessaires pour atteindre le plat offert
function reservationsRestantes(nom) {
  let f = lireFidelite(nom);
  let manque = Math.max(0, SEUIL_PLAT_OFFERT - pointsPour(f));
  if (manque === 0) return 0;
  return manque * RESERVATIONS_PAR_POINT - (f.reservations % RESERVATIONS_PAR_POINT);
}

function enregistrerReservationFidelite(nom) {
  let cle = normaliserNom(nom);
  if (!cle) return;
  let f = lireFidelite(nom);
  fidelite[cle] = { trimestre: f.trimestre, reservations: f.reservations + 1, utilises: f.utilises };
}

function utiliserPointsPlatOffert(nom) {
  let cle = normaliserNom(nom);
  if (!cle) return;
  let f = lireFidelite(nom);
  fidelite[cle] = { trimestre: f.trimestre, reservations: f.reservations, utilises: f.utilises + SEUIL_PLAT_OFFERT };
}

function mettreAJourAffichageFidelite(nom) {
  let f = lireFidelite(nom);
  let pts = pointsPour(f);
  let pct = Math.min(100, Math.round((pts / SEUIL_PLAT_OFFERT) * 100));

  $("fideliteBadge").textContent = pts + " / " + SEUIL_PLAT_OFFERT + " points";
  $("fideliteFill").style.width = pct + "%";

  if (pts >= SEUIL_PLAT_OFFERT) {
    $("fideliteStatut").textContent = "★ Plat offert débloqué !";
    $("fideliteDetail").textContent =
      "Vous avez " + pts + " points : choisissez un plat offert dans la commande anticipée. " +
      "Les points sont remis à zéro au trimestre suivant.";
  } else {
    $("fideliteStatut").textContent = "Encore " + reservationsRestantes(nom) + " réservation(s)";
    $("fideliteDetail").textContent =
      "Trimestre en cours (" + nomTrimestre() + ") : " + f.reservations + " réservation(s). " +
      "2 réservations = 1 point. Les points sont remis à zéro à chaque nouveau trimestre.";
  }
}

// Affiche sous le champ nom le solde avant et après la réservation
function apercuPointsSaisie() {
  let nom = $("nom").value;
  let hint = $("apercuPointsForm");
  if (normaliserNom(nom) === "") {
    hint.textContent = "";
    return;
  }
  let actuels = obtenirPoints(nom);
  let apres = pointsApres(nom);
  hint.textContent = "Solde actuel : " + actuels + " pt(s) → après cette réservation : " + apres + " pt(s)" +
    (apres >= SEUIL_PLAT_OFFERT ? " (plat offert disponible !)" : "");
}

// ===== Affichage et animations =====
function animerEntreeVue(element) {
  element.classList.remove("view-enter");
  void element.offsetWidth;
  element.classList.add("view-enter");
}

function afficherErreurAnimee(element, texte) {
  element.textContent = texte;
  element.classList.remove("shake");
  void element.offsetWidth;
  element.classList.add("shake");
}

function afficherToast(texte) {
  let toast = $("toast");
  toast.textContent = texte;
  toast.classList.add("show");
  clearTimeout(timerToast);
  timerToast = setTimeout(function () {
    toast.classList.remove("show");
  }, 3600);
}

function animerCompteur(element, depart, arrivee, duree) {
  let debut = performance.now();
  function etape(maintenant) {
    let progres = Math.min((maintenant - debut) / duree, 1);
    let ease = 1 - Math.pow(1 - progres, 3);
    let valeur = Math.round(depart + (arrivee - depart) * ease);
    element.textContent = valeur.toLocaleString("fr-FR");
    if (progres < 1) {
      requestAnimationFrame(etape);
    }
  }
  requestAnimationFrame(etape);
}

function activerFondPhotoSiDisponible() {
  let bg = document.querySelector(".bg-scene");
  let test = new Image();
  test.onload = function () {
    bg.classList.add("has-photo");
  };
  test.src = "images/fond-restaurant.jpg";
}

// ===== Horaires et jours =====
function estOuvert(date) {
  let jour = new Date(date + "T00:00:00").getDay();
  return joursOuverts.indexOf(jour) !== -1;
}

function nomDuJour(date) {
  let jour = new Date(date + "T00:00:00").getDay();
  return nomsJours[jour];
}

// Week-end : 12h00 à 00h30 en continu. Semaine : 12h00–14h30 et 19h00–23h30
function heureOuverte(date, heure) {
  let jour = new Date(date + "T00:00:00").getDay();
  let weekend = (jour === 6 || jour === 0);
  let parties = heure.split(":");
  let h = parseInt(parties[0], 10);
  let m = parseInt(parties[1] || "0", 10);
  if (isNaN(h) || isNaN(m)) return false;
  let minutes = h * 60 + m;

  if (weekend && minutes < 360) {
    minutes += 1440;
  }

  let creneaux = weekend
    ? [[720, 1470]]
    : [[720, 870], [1140, 1410]];

  return creneaux.some(function (c) {
    return minutes >= c[0] && minutes <= c[1];
  });
}

// ===== Stockage =====
function sauvegarder() {
  try {
    localStorage.setItem("reservations", JSON.stringify(reservations));
    localStorage.setItem("avisClients", JSON.stringify(avisClients));
    localStorage.setItem("fidelite", JSON.stringify(fidelite));
  } catch (e) {}
}

function charger() {
  try {
    let texte = localStorage.getItem("reservations");
    if (texte !== null) reservations = JSON.parse(texte);

    let texteAvis = localStorage.getItem("avisClients");
    if (texteAvis !== null) avisClients = JSON.parse(texteAvis);

    let texteFidelite = localStorage.getItem("fidelite");
    if (texteFidelite !== null) fidelite = JSON.parse(texteFidelite);
  } catch (e) {
    reservations = [];
    avisClients = [];
    fidelite = {};
  }
}

// ===== Tables =====
function espaceEstLibre(numero, date, heure) {
  return !reservations.some(function (r) {
    return r.espace === numero && r.date === date && r.heure === heure;
  });
}

// Choisit la plus petite table libre de la zone qui convient au nombre de personnes
function trouverEspace(personnes, date, heure, zone) {
  let candidats = espaces.filter(function (e) {
    return e.zone === zone && e.places >= personnes && espaceEstLibre(e.numero, date, heure);
  });

  if (candidats.length === 0) return null;

  candidats.sort(function (a, b) {
    return a.places - b.places;
  });
  return candidats[0];
}

// ===== Commande anticipée =====
function remplirSelectPlatOffert(nomClient) {
  let bloc = $("blocPlatOffert");
  let select = $("selectPlatOffert");

  if (obtenirPoints(nomClient) < SEUIL_PLAT_OFFERT) {
    bloc.hidden = true;
    select.innerHTML = '<option value="">-- Aucun plat offert sélectionné --</option>';
    return;
  }

  let options = '<option value="">-- Choisissez votre plat offert (0 FCFA) --</option>';
  plats.forEach(function (p, i) {
    if (p.categorie === "Plats") {
      options += '<option value="' + i + '">' + p.nom + ' (valeur ' +
        p.prix.toLocaleString("fr-FR") + ' FCFA, OFFERT)</option>';
    }
  });

  select.innerHTML = options;
  bloc.hidden = false;
}

function afficherMenu() {
  let categories = ["Plats", "Boissons et desserts"];
  let html = "";
  let compteur = 0;

  categories.forEach(function (cat) {
    html += '<h3 class="menu-categorie">' + cat + '</h3>';

    plats.forEach(function (p, i) {
      if (p.categorie === cat) {
        let delai = compteur * 55;
        compteur++;
        html += '<label class="menu-plat" style="--delay:' + delai + 'ms;">' +
          '<div class="img-wrap">' +
          '<img src="' + p.image + '" alt="' + p.nom + '" onerror="this.parentElement.style.display=\'none\'">' +
          '</div>' +
          '<div class="texte">' +
          '<input type="checkbox" class="choix" data-i="' + i + '"> ' +
          '<strong>' + p.nom + '</strong> – ' + p.prix.toLocaleString("fr-FR") + ' FCFA' +
          '<br><small>' + p.description + '</small>' +
          '</div>' +
          '</label>';
      }
    });
  });

  $("menu").innerHTML = html;
  remplirSelectPlatOffert(reservationCourante ? reservationCourante.nom : "");
  totalAfficheActuel = 0;
  $("totalCommande").textContent = "0";
  $("remiseOffert").textContent = "";
}

function calculerTotal() {
  let total = 0;

  document.querySelectorAll(".choix").forEach(function (c) {
    let carte = c.closest(".menu-plat");
    if (c.checked) {
      total += plats[c.dataset.i].prix;
      if (carte) carte.classList.add("selected");
    } else if (carte) {
      carte.classList.remove("selected");
    }
  });

  let selectOffert = $("selectPlatOffert");
  let pts = reservationCourante ? obtenirPoints(reservationCourante.nom) : 0;

  if (pts >= SEUIL_PLAT_OFFERT && selectOffert.value !== "") {
    let platOffert = plats[parseInt(selectOffert.value, 10)];
    total = Math.max(0, total - platOffert.prix);
    $("remiseOffert").textContent = "Plat offert : " + platOffert.nom +
      " (-" + platOffert.prix.toLocaleString("fr-FR") + " FCFA)";
  } else {
    $("remiseOffert").textContent = "";
  }

  animerCompteur($("totalCommande"), totalAfficheActuel, total, 320);
  totalAfficheActuel = total;
}

function validerCommande() {
  if (!reservationCourante) return;

  let choisis = [];
  let total = 0;
  document.querySelectorAll(".choix").forEach(function (c) {
    if (c.checked) {
      choisis.push(plats[c.dataset.i].nom);
      total += plats[c.dataset.i].prix;
    }
  });

  let selectOffert = $("selectPlatOffert");
  let platOffertNom = null;
  if (obtenirPoints(reservationCourante.nom) >= SEUIL_PLAT_OFFERT && selectOffert.value !== "") {
    let pOffert = plats[parseInt(selectOffert.value, 10)];
    platOffertNom = pOffert.nom;
    total = Math.max(0, total - pOffert.prix);
  }

  let msg = $("messageCommande");

  if (choisis.length === 0 && !platOffertNom) {
    msg.className = "message error";
    afficherErreurAnimee(msg, "Choisissez au moins un plat, une boisson ou un plat offert.");
    return;
  }

  let articles = choisis.slice();
  if (platOffertNom) {
    utiliserPointsPlatOffert(reservationCourante.nom);
    mettreAJourAffichageFidelite(reservationCourante.nom);
    articles.push(platOffertNom + " [offert, 10 pts utilisés]");
  }

  reservationCourante.commande = articles;
  reservationCourante.total = total;
  sauvegarder();

  $("menu").innerHTML = "";
  $("blocPlatOffert").hidden = true;
  $("btnCommander").disabled = true;
  $("btnPasCommander").disabled = true;

  msg.className = "message success";
  msg.textContent = "Commande enregistrée : " + articles.join(", ") +
    " (total : " + total.toLocaleString("fr-FR") + " FCFA). Elle sera prête à votre arrivée.";
  afficherToast(platOffertNom ? "Plat offert appliqué !" : "Commande transmise au chef !");
}

// Affiche la commande seulement si le rendez-vous est dans moins de 30 minutes
function proposerCommande(r, forcerAffichage) {
  let minutesRestantes = (new Date(r.date + "T" + r.heure + ":00") - new Date()) / 60000;
  let zoneCommande = $("zoneCommande");

  if (forcerAffichage || minutesRestantes < 30) {
    reservationCourante = r;
    afficherMenu();
    let msg = $("messageCommande");
    msg.className = "message success";
    msg.textContent = "";
    $("btnCommander").disabled = false;
    $("btnPasCommander").disabled = false;
    zoneCommande.hidden = false;
    animerEntreeVue(zoneCommande);
  } else {
    zoneCommande.hidden = true;
  }
}

// ===== Avis =====
function mettreAJourEtoiles(noteActive, noteSurvol) {
  document.querySelectorAll(".star-btn").forEach(function (btn) {
    let val = parseInt(btn.dataset.note, 10);
    btn.classList.toggle("active", val <= noteActive);
    btn.classList.toggle("hovered", noteSurvol > 0 && val <= noteSurvol);
  });

  let cible = noteSurvol || noteActive;
  $("libelleNote").textContent = cible > 0 ? libellesNotes[cible] : "Sélectionnez une note";
}

function afficherListeAvis() {
  let html = "";

  avisClients.forEach(function (a) {
    html += '<div class="avis-item">' +
      '<div class="avis-item-top">' +
      '<strong>' + a.auteur + '</strong>' +
      '<span class="avis-stars-static">' + "★".repeat(a.note) + "☆".repeat(5 - a.note) + '</span>' +
      '</div>' +
      '<p class="avis-commentaire">' + a.commentaire + '</p>' +
      '</div>';
  });

  $("listeAvis").innerHTML = html;
}

function publierAvis() {
  let msg = $("messageAvis");

  if (noteSelectionnee === 0) {
    msg.className = "message error";
    afficherErreurAnimee(msg, "Veuillez sélectionner une note entre 1 et 5 étoiles.");
    return;
  }

  let texte = $("commentaireAvis").value.trim();
  let auteur = reservationCourante ? reservationCourante.nom : "Client";

  avisClients.unshift({
    id: Date.now(),
    auteur: auteur,
    note: noteSelectionnee,
    commentaire: texte !== "" ? texte : "Réservation fluide et service d'exception."
  });
  sauvegarder();

  $("commentaireAvis").value = "";
  noteSelectionnee = 0;
  mettreAJourEtoiles(0, 0);
  afficherListeAvis();

  msg.className = "message success";
  msg.textContent = "Merci, votre avis a été publié.";
  afficherToast("Avis publié, merci !");
}

// ===== Réservation et confirmation =====
function afficherConfirmation(r) {
  reservationCourante = r;

  let dateLisible = new Date(r.date + "T00:00:00").toLocaleDateString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
  });

  $("merci").textContent = "Merci " + r.nom + ", nous avons hâte de vous accueillir.";
  $("cNom").textContent = r.nom;
  $("cDate").textContent = dateLisible;
  $("cHeure").textContent = r.heure;
  $("cPersonnes").textContent = r.personnes;
  $("cEspace").textContent = r.lieu;
  $("cNumero").textContent = "#" + String(r.id).slice(-6);

  mettreAJourAffichageFidelite(r.nom);

  $("formulaire").hidden = true;
  $("confirmation").hidden = false;
  $("zoneAvis").hidden = true;
  $("zoneCommande").hidden = true;
  animerEntreeVue($("confirmation"));

  proposerCommande(r, false);
  window.scrollTo(0, 0);
}

function nouvelleReservation() {
  $("nom").value = "";
  $("date").value = "";
  $("heure").value = "";
  $("personnes").value = "";
  $("apercuPointsForm").textContent = "";
  $("message").textContent = "";
  $("message").className = "message error";

  $("zoneCommande").hidden = true;
  $("zoneAvis").hidden = true;
  $("confirmation").hidden = true;
  $("formulaire").hidden = false;
  animerEntreeVue($("formulaire"));
  setTabActif("tabFormulaire");
}

function reserver() {
  let nom = $("nom").value.trim();
  let date = $("date").value;
  let heure = $("heure").value;
  let personnes = parseInt($("personnes").value, 10);
  let zone = $("zone").value;
  let message = $("message");

  message.className = "message error";

  if (nom === "" || date === "" || heure === "" || isNaN(personnes)) {
    afficherErreurAnimee(message, "Veuillez remplir tous les champs.");
    return;
  }

  if (personnes < 1 || personnes > 8) {
    afficherErreurAnimee(message, "Le nombre de personnes doit être entre 1 et 8.");
    return;
  }

  if (!estOuvert(date)) {
    afficherErreurAnimee(message, "Le restaurant est fermé le " + nomDuJour(date) + ". Choisissez un autre jour.");
    return;
  }

  if (!heureOuverte(date, heure)) {
    afficherErreurAnimee(message, "Le restaurant n'accepte pas de réservation à cette heure le " + nomDuJour(date) + ".");
    return;
  }

  if (new Date(date + "T" + heure + ":00") < new Date()) {
    afficherErreurAnimee(message, "Cette date et cette heure sont déjà passées.");
    return;
  }

  let espace = trouverEspace(personnes, date, heure, zone);

  if (espace === null) {
    afficherErreurAnimee(message, "Désolé, aucune table disponible dans " + zones[zone] + " pour ce créneau.");
    return;
  }

  let reservation = {
    id: Date.now(),
    nom: nom,
    date: date,
    heure: heure,
    personnes: personnes,
    zone: zone,
    espace: espace.numero,
    lieu: espace.nom
  };

  reservations.push(reservation);
  enregistrerReservationFidelite(nom);
  sauvegarder();

  message.textContent = "";
  afficherConfirmation(reservation);
  afficherToast("Réservation confirmée ! Fidélité mise à jour");
}

// ===== Aperçu maquette (barre en haut) =====
function setTabActif(idActif) {
  ["tabFormulaire", "tabConfirmation", "tabCommande", "tabAvis"].forEach(function (id) {
    $(id).classList.toggle("active", id === idActif);
  });
}

function afficherVue(vue) {
  if (vue === "formulaire") {
    $("formulaire").hidden = false;
    $("confirmation").hidden = true;
    setTabActif("tabFormulaire");
    return;
  }

  let dernier = reservations[reservations.length - 1];
  if (!dernier) {
    afficherToast("Faites d'abord une réservation pour voir cet aperçu.");
    return;
  }

  afficherConfirmation(dernier);

  if (vue === "commande") {
    proposerCommande(dernier, true);
    setTabActif("tabCommande");
  } else if (vue === "avis") {
    $("zoneAvis").hidden = false;
    setTabActif("tabAvis");
  } else {
    setTabActif("tabConfirmation");
  }
}

// ===== Initialisation =====
$("btnReserver").addEventListener("click", reserver);
$("btnNouvelle").addEventListener("click", nouvelleReservation);
$("btnCommander").addEventListener("click", validerCommande);
$("btnPasCommander").addEventListener("click", function () {
  $("menu").innerHTML = "";
  $("btnCommander").disabled = true;
  $("btnPasCommander").disabled = true;
  $("messageCommande").className = "message success";
  $("messageCommande").textContent = "D'accord, vous pourrez commander à votre arrivée.";
});
$("btnEnvoyerAvis").addEventListener("click", publierAvis);
$("menu").addEventListener("change", calculerTotal);
$("selectPlatOffert").addEventListener("change", calculerTotal);
$("nom").addEventListener("input", apercuPointsSaisie);

$("tabFormulaire").addEventListener("click", function () { afficherVue("formulaire"); });
$("tabConfirmation").addEventListener("click", function () { afficherVue("confirmation"); });
$("tabCommande").addEventListener("click", function () { afficherVue("commande"); });
$("tabAvis").addEventListener("click", function () { afficherVue("avis"); });
$("tabReset").addEventListener("click", function () {
  if (confirm("Effacer toutes les réservations, avis et points de test ?")) {
    reservations = [];
    avisClients = [];
    fidelite = {};
    sauvegarder();
    nouvelleReservation();
    afficherListeAvis();
    afficherToast("Données de test effacées.");
  }
});

document.querySelectorAll(".star-btn").forEach(function (btn) {
  btn.addEventListener("click", function () {
    noteSelectionnee = parseInt(btn.dataset.note, 10);
    mettreAJourEtoiles(noteSelectionnee, 0);
  });
  btn.addEventListener("mouseenter", function () {
    mettreAJourEtoiles(noteSelectionnee, parseInt(btn.dataset.note, 10));
  });
  btn.addEventListener("mouseleave", function () {
    mettreAJourEtoiles(noteSelectionnee, 0);
  });
});

// Au démarrage
charger();
activerFondPhotoSiDisponible();
afficherListeAvis();