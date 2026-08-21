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


// Import the needed libraries.
import { setOptions, importLibrary } from '@googlemaps/js-api-loader';

const API_KEY = "AIzaSyCjd6fZxCAmPN_3VX5TKNFhevLahT4MgAw";
async function initMap() {

  setOptions({
    key: API_KEY,
    v: 'weekly'
  });

  // Import des librairies
  const { Map } = await importLibrary('maps');
  const { Route } = await importLibrary('routes');
  const { AdvancedMarkerElement } = await importLibrary('marker');

  const start = {
    lat: 50.8466,
    lng: 4.3528
  };

  // --- LISTE DES ITINÉRAIRES ---
  const routes = [
    {
      destination: {
        lat: 50.83639945260614,
        lng: 4.362710113229954
      },

      waypoints: [
        {
          location: {
            lat: 50.84598703717552,
            lng: 4.3505978113781945
          }
        },
        {
          location: {
            lat: 50.84342201389283,
            lng: 4.358520624869988
          }
        }
      ]
    }
  ];

  // --- CARTE ---
  const map = new Map(document.getElementById('map'), {
    center: start,
    zoom: 15,

    mapTypeControl: false,
    streetViewControl: false,
    fullscreenControl: false,
    zoomControl: false,
    rotateControl: false,

    mapId: 'DEMO_MAP_ID'
  });

  // --- MARQUEUR DE DÉPART ---
  new AdvancedMarkerElement({
    position: start,
    map: map,
    title: "Départ : Grand-Place"
  });

  // --- COULEURS ---
  const colors = [
    "#FF0000",
    "#008000",
    "#0000FF",
    "#FF8C00",
    "#800080"
  ];

  // --- GÉNÉRATION DES ITINÉRAIRES ---
  for (const [index, route] of routes.entries()) {

    try {

      const intermediates = route.waypoints.map(waypoint => ({
        location: waypoint.location
      }));

      const request = {
        origin: start,
        destination: route.destination,
        intermediates: intermediates,
        travelMode: 'WALKING',
        fields: ['path']
      };

      const { routes: computedRoutes } =
        await Route.computeRoutes(request);

      if (!computedRoutes || computedRoutes.length === 0) {
        console.warn(
          `Aucun itinéraire trouvé pour la route ${index + 1}`
        );
        continue;
      }

      const computedRoute = computedRoutes[0];

      // --- POLYLINE ---
      const polylines = computedRoute.createPolylines({
        polylineOptions: {
          strokeColor: colors[index],
          strokeWeight: 5,
          strokeOpacity: 1
        }
      });

      polylines.forEach(polyline => {
        polyline.setMap(map);
      });

    } catch (error) {

      console.error(
        `Erreur itinéraire ${index + 1}:`,
        error
      );

    }
  }
}

initMap();





