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

async function initMap() {
  setOptions({ key: API_KEY, v: 'weekly' });

  const { Map } = await importLibrary('maps');
  Route = (await importLibrary('routes')).Route;
  AdvancedMarkerElement = (await importLibrary('marker')).AdvancedMarkerElement;

  const start = { lat: 50.8466, lng: 4.3528 };

  map = new Map(document.getElementById('map'), {
    center: start,
    zoom: 15,
    mapId: 'DEMO_MAP_ID'
  });

  new AdvancedMarkerElement({
    position: start,
    map: map,
    title: "Départ : Grand-Place"
  });
}

initMap().then(() => {
  document.querySelector(".search-button").addEventListener("click", lancerRecherche);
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
  return await response.json();
}

function filtrerLieux(lieux, data) {
  return lieux.filter(lieu => {
    const okSortie = lieu.sortie.includes(data.sortie);
    const okBudget = lieu.budget === data.budget;
    return okSortie && okBudget;
  });
}

function genererChemin(lieuxFiltres, data) {
  const activite = lieuxFiltres.find(l => l.activite === data.activite);
  const resto = lieuxFiltres.find(l => l.restaurant === data.restaurant);
  const bar = lieuxFiltres.find(l => l.bar === data.bar);
  return { activite, resto, bar };
}

function ajouterMarkers(chemin) {
  new AdvancedMarkerElement({
    map,
    position: { lat: chemin.activite.lat, lng: chemin.activite.lng },
    title: chemin.activite.nom
  });

  new AdvancedMarkerElement({
    map,
    position: { lat: chemin.bar.lat, lng: chemin.bar.lng },
    title: chemin.bar.nom
  });

  new AdvancedMarkerElement({
    map,
    position: { lat: chemin.resto.lat, lng: chemin.resto.lng },
    title: chemin.resto.nom
  });
}

function afficherChemin(chemin) {
  const start = { lat: 50.8466, lng: 4.3528 };

  const request = {
    origin: start,
    destination: { lat: chemin.resto.lat, lng: chemin.resto.lng },
    intermediates: [
      { location: { lat: chemin.activite.lat, lng: chemin.activite.lng } },
      { location: { lat: chemin.bar.lat, lng: chemin.bar.lng } }
    ],
    travelMode: "WALKING"
  };

  Route.computeRoutes(request).then(({ routes }) => {
    const computedRoute = routes[0];

    const polylines = computedRoute.createPolylines({
      polylineOptions: {
        strokeColor: "#FF0000",
        strokeWeight: 4
      }
    });

    polylines.forEach(polyline => polyline.setMap(map));
  });
}

async function lancerRecherche() {
  const data = getFormData();
  const lieux = await chargerLieux();
  const lieuxFiltres = filtrerLieux(lieux, data);
  const chemin = genererChemin(lieuxFiltres, data);
  ajouterMarkers(chemin);
  afficherChemin(chemin);
}




