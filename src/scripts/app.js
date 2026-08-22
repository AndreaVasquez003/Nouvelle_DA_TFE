"use strict"










const mobileSearch = document.querySelector('.search-barMobile');
const filterPanel = document.getElementById('filterPanel');
const closeBtn = document.querySelector('.close-btn');

mobileSearch.addEventListener('click', () => {
    filterPanel.classList.add('show');
});

closeBtn.addEventListener('click', () => {
    filterPanel.classList.remove('show');
});



const filterButtons = document.querySelectorAll(".filter-button");
const dropdowns = document.querySelectorAll(".dropdown");


filterButtons.forEach(button => {

    button.addEventListener("click", event => {

        event.stopPropagation();

        const filterContainer = button.closest(".filter-container");
        const currentDropdown = filterContainer.querySelector(".dropdown");
        const isOpen = currentDropdown.classList.contains("show");


        dropdowns.forEach(dropdown => {
            dropdown.classList.remove("show");
        });


        if (!isOpen) {
            currentDropdown.classList.add("show");
        }

    });

});


dropdowns.forEach(dropdown => {

    dropdown.addEventListener("click", event => {
        event.stopPropagation();
    });

});


document.addEventListener("click", () => {

    dropdowns.forEach(dropdown => {
        dropdown.classList.remove("show");
    });

});


const filterItems = document.querySelectorAll('.filter-item');


filterItems.forEach(filterItem => {

    const button = filterItem.querySelector('.mobile-filter-btn');
    const subtitle = filterItem.querySelector('.filter-subtitle');
    const dropdown = filterItem.querySelector('.mobile-dropdown');

    const options = filterItem.querySelectorAll(
        '.option input[type="radio"]'
    );


    /* ========================================
       OUVRIR / FERMER LE DROPDOWN
    ======================================== */

    button.addEventListener('click', () => {

        const isOpen = filterItem.classList.contains('open');


        /* Fermer tous les autres filtres */

        filterItems.forEach(item => {

            item.classList.remove('open');

            const itemSubtitle =
                item.querySelector('.filter-subtitle');

            if (itemSubtitle) {

                const defaultText =
                    itemSubtitle.dataset.default;

                if (defaultText) {
                    itemSubtitle.textContent = defaultText;
                }

            }

        });


        /* Si le filtre était fermé → on l'ouvre */

        if (!isOpen) {

            filterItem.classList.add('open');

            subtitle.textContent =
                '';

        }

    });


    /* ========================================
       CHOIX D'UNE OPTION
    ======================================== */

    options.forEach(option => {

        option.addEventListener('change', () => {

            const selectedText =
                option.closest('.option').querySelector('span').textContent;


            /* Mettre le choix dans le bouton */

            subtitle.textContent = selectedText;


            /* Fermer le dropdown */

            filterItem.classList.remove('open');

        });

    });

});

const filterItems2 = document.querySelectorAll('.filter-item');
const nextBtn = document.querySelector('.next-btn');

let currentIndex = 0;

// Ouvrir le premier filtre au chargement
filterItems[currentIndex].classList.add('open');

nextBtn.addEventListener('click', () => {

    // Fermer le filtre actuel
    filterItems2[currentIndex].classList.remove('open');

    // Avancer
    currentIndex++;

    // Si on n’a pas dépassé la liste
    if (currentIndex < filterItems2.length) {
        filterItems2[currentIndex].classList.add('open');
    }
});






















import { setOptions, importLibrary } from '@googlemaps/js-api-loader';

const API_KEY = "AIzaSyCjd6fZxCAmPN_3VX5TKNFhevLahT4MgAw";


let map;
let Route;
let AdvancedMarkerElement;

let currentPolylines = [];
let currentMarkers = [];

async function initMap() {
  setOptions({
    key: API_KEY,
    v: "weekly"
  });

  const { Map } = await importLibrary("maps");
  const { Route: RouteClass } = await importLibrary("routes");
  const { AdvancedMarkerElement: MarkerClass } = await importLibrary("marker");

  Route = RouteClass;
  AdvancedMarkerElement = MarkerClass;

  const start = {
    lat: 50.8466,
    lng: 4.3528
  };

  map = new Map(document.getElementById("map"), {
    center: start,
    zoom: 15,
    mapId: "DEMO_MAP_ID",
    disableDefaultUI: true
  });

  const marker = new AdvancedMarkerElement({
    position: start,
    map: map,
    title: "Départ : Grand-Place"
  });

  currentMarkers.push(marker);
}

initMap()
  .then(() => {
    const searchButton = document.querySelector(".search-button");

    if (searchButton) {
      searchButton.addEventListener("click", lancerRecherche);
    }
  })
  .catch(error => {
    console.error("Erreur initialisation Google Maps :", error);
  });

function getFormData() {
  return {
    sortie: document.querySelector('input[name="sortie"]:checked')?.value,
    budget: document.querySelector('input[name="budget"]:checked')?.value,
    activite: document.querySelector('input[name="activite"]:checked')?.value,
    restaurant: document.querySelector('input[name="restaurant"]:checked')?.value,
    bar: document.querySelector('input[name="bar"]:checked')?.value
  };
}

async function chargerLieux() {
  const response = await fetch("assets/data/lieux.json");

  if (!response.ok) {
    throw new Error(`Erreur chargement lieux.json : ${response.status}`);
  }

  return await response.json();
}

function filtrerLieux(lieux, data) {
  return lieux.filter(lieu => {
    const okSortie =
      lieu.sortie &&
      data.sortie &&
      lieu.sortie.includes(data.sortie);

    const okBudget =
      lieu.budget === data.budget;

    return okSortie && okBudget;
  });
}

function genererChemin(lieuxFiltres, data) {
  const activite = lieuxFiltres.find(
    lieu => lieu.activite === data.activite
  );

  const resto = lieuxFiltres.find(
    lieu => lieu.restaurant === data.restaurant
  );

  const bar = lieuxFiltres.find(
    lieu => lieu.bar === data.bar
  );

  return {
    activite,
    bar,
    resto
  };
}

function supprimerMarkers() {
  currentMarkers.forEach(marker => {
    marker.map = null;
  });

  currentMarkers = [];
}

function supprimerPolylines() {
  currentPolylines.forEach(polyline => {
    polyline.setMap(null);
  });

  currentPolylines = [];
}

function ajouterMarkers(chemin) {
  supprimerMarkers();

  const start = {
    lat: 50.8466,
    lng: 4.3528
  };

  const startMarker = new AdvancedMarkerElement({
    position: start,
    map: map,
    title: "Départ : Grand-Place"
  });

  currentMarkers.push(startMarker);

  const activiteMarker = new AdvancedMarkerElement({
    position: {
      lat: Number(chemin.activite.lat),
      lng: Number(chemin.activite.lng)
    },
    map: map,
    title: chemin.activite.nom
  });

  const barMarker = new AdvancedMarkerElement({
    position: {
      lat: Number(chemin.bar.lat),
      lng: Number(chemin.bar.lng)
    },
    map: map,
    title: chemin.bar.nom
  });

  const restoMarker = new AdvancedMarkerElement({
    position: {
      lat: Number(chemin.resto.lat),
      lng: Number(chemin.resto.lng)
    },
    map: map,
    title: chemin.resto.nom
  });

  currentMarkers.push(
    activiteMarker,
    barMarker,
    restoMarker
  );
}

async function afficherChemin(chemin) {
  supprimerPolylines();

  const start = {
    lat: 50.8466,
    lng: 4.3528
  };

  const activite = {
    lat: Number(chemin.activite.lat),
    lng: Number(chemin.activite.lng)
  };

  const bar = {
    lat: Number(chemin.bar.lat),
    lng: Number(chemin.bar.lng)
  };

  const resto = {
    lat: Number(chemin.resto.lat),
    lng: Number(chemin.resto.lng)
  };

  console.log("START", start);
  console.log("ACTIVITE", activite);
  console.log("BAR", bar);
  console.log("RESTO", resto);

  const request = {
    origin: start,
    destination: resto,
    intermediates: [
      activite,
      bar
    ],
    travelMode: "WALKING",
    fields: ["path"]
  };

  console.log("REQUEST", request);

  try {
    const { routes } = await Route.computeRoutes(request);

    console.log("ROUTES", routes);

    if (!routes || routes.length === 0) {
      console.error("Aucun itinéraire trouvé.");
      return;
    }

    const route = routes[0];

    console.log("ROUTE", route);

    const polylines = route.createPolylines({
      polylineOptions: {
        strokeColor: "#FF0000",
        strokeOpacity: 1,
        strokeWeight: 2
      }
    });

    console.log("POLYLINES", polylines);

    polylines.forEach(polyline => {
      polyline.setMap(map);
      currentPolylines.push(polyline);
    });

    if (route.path) {
      const bounds = new google.maps.LatLngBounds();

      route.path.forEach(point => {
        bounds.extend(point);
      });

      map.fitBounds(bounds);
    }

  } catch (error) {
    console.error(
      "Erreur lors du calcul de l'itinéraire :",
      error
    );
  }
}

async function lancerRecherche() {
  try {
    const data = getFormData();

    console.log("FORM DATA", data);

    const lieux = await chargerLieux();

    const lieuxFiltres = filtrerLieux(
      lieux,
      data
    );

    console.log(
      "LIEUX FILTRES",
      lieuxFiltres
    );

    const chemin = genererChemin(
      lieuxFiltres,
      data
    );

    console.log(
      "CHEMIN",
      chemin
    );

    if (
      !chemin.activite ||
      !chemin.bar ||
      !chemin.resto
    ) {
      console.error(
        "Il manque un lieu :",
        chemin
      );

      return;
    }

    ajouterMarkers(chemin);

    await afficherChemin(chemin);

  } catch (error) {
    console.error(
      "Erreur recherche :",
      error
    );
  }
}



