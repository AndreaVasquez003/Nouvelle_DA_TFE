"use strict"




const barMobile = document.querySelector(".search_barMobile");
const filterTableau = document.getElementById("filterTableau");
const closeBtn = document.querySelector(".close_btn");
const mobileSearch = document.querySelector(".mobile_search");

if (barMobile && filterTableau) {
    barMobile.addEventListener("click", () => {
        filterTableau.classList.add("show");
    });
}

if (closeBtn && filterTableau) {
    closeBtn.addEventListener("click", () => {
        filterTableau.classList.remove("show");
    });
}

const filterButtons =
    document.querySelectorAll(".filtre_button");

const dropdowns =
    document.querySelectorAll(".dropdown");

filterButtons.forEach(button => {

    button.addEventListener("click", event => {

        event.stopPropagation();

        const filterContainer =
            button.closest(".container_filtre");

        if (!filterContainer) {
            return;
        }

        const currentDropdown =
            filterContainer.querySelector(".dropdown");

        if (!currentDropdown) {
            return;
        }

        const isOpen =
            currentDropdown.classList.contains("show");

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

const filterItems =
    document.querySelectorAll(".filtre_item");

filterItems.forEach(filterItem => {

    const button =
        filterItem.querySelector(".mobile_filtreBtn");

    const subtitle =
        filterItem.querySelector(".filtre_SousTitre");

    const options =
        filterItem.querySelectorAll(
            '.choix input[type="radio"]'
        );

    if (!button || !subtitle) {
        return;
    }

    button.addEventListener("click", () => {

        const isOpen =
            filterItem.classList.contains("open");

        filterItems.forEach(item => {

            item.classList.remove("open");

            const itemSubtitle =
                item.querySelector(".filtre_SousTitre");

            if (itemSubtitle) {

                const defaultText =
                    itemSubtitle.dataset.default;

                if (defaultText) {
                    itemSubtitle.textContent =
                        defaultText;
                }
            }
        });

        if (!isOpen) {

            filterItem.classList.add("open");

            subtitle.textContent = "";
        }
    });

    options.forEach(choix => {

        choix.addEventListener("change", () => {

            const optionContainer =
                choix.closest(".choix");

            if (!optionContainer) {
                return;
            }

            const span =
                optionContainer.querySelector("span");

            if (span) {
                subtitle.textContent =
                    span.textContent;
            }

            filterItem.classList.remove("open");
        });
    });
});







const filterItems2 = document.querySelectorAll(".filtre_item");
const nextBtn = document.querySelector(".next_btn");
const clearBtn = document.querySelector(".clear_btn");

let currentIndex = 0;

document.querySelectorAll(".filtre_titre").forEach(title => {
    title.dataset.initialText = title.textContent;
    title.dataset.initialColor = getComputedStyle(title).color;
    title.dataset.initialOpacity = getComputedStyle(title).opacity;
});

function passerEnRecherche() {
    nextBtn.textContent = "Recherche";
    nextBtn.classList.add("search-mode");

    nextBtn.removeEventListener("click", suivant);
    nextBtn.addEventListener("click", lancerRecherche);
}

function suivant() {
    if (currentIndex >= filterItems2.length - 1) {
        return;
    }

    filterItems2[currentIndex].classList.remove("open");

    currentIndex++;

    filterItems2[currentIndex].classList.add("open");
}

function remettreEnSuivant() {
    nextBtn.textContent = "Suivant";
    nextBtn.classList.remove("search-mode");

    nextBtn.removeEventListener("click", lancerRecherche);
    nextBtn.addEventListener("click", suivant);

    filterItems2.forEach(filterItem => {
        filterItem.classList.remove("open");
    });

    currentIndex = 0;

    if (filterItems2.length > 0) {
        filterItems2[0].classList.add("open");
    }
}

if (filterItems2.length > 0) {
    filterItems2[0].classList.add("open");
}

filterItems2.forEach((filterItem, index) => {
    const options = filterItem.querySelectorAll(
        '.choix input[type="radio"]'
    );

    options.forEach(choix => {
        choix.addEventListener("change", () => {
            const title = filterItem.querySelector(".filtre_titre");

            const text = choix
                .closest(".choix")
                .querySelector("span").textContent;

            title.textContent = text;

            title.style.setProperty(
                "color",
                "#97D643",
                "important"
            );

            title.style.setProperty(
                "opacity",
                "1",
                "important"
            );

            if (index === filterItems2.length - 1) {
                passerEnRecherche();
            }
        });
    });
});

if (nextBtn) {
    nextBtn.addEventListener("click", suivant);
}

if (clearBtn) {
    clearBtn.addEventListener("click", () => {

        document.querySelectorAll(
            "input[type='radio']"
        ).forEach(input => {
            input.checked = false;
        });

        document.querySelectorAll(
            ".filtre_titre"
        ).forEach(title => {

            title.textContent =
                title.dataset.initialText;

            title.style.setProperty(
                "color",
                title.dataset.initialColor,
                "important"
            );

            title.style.setProperty(
                "opacity",
                title.dataset.initialOpacity,
                "important"
            );
        });

        remettreEnSuivant();
    });
}


















import { setOptions, importLibrary } from "@googlemaps/js-api-loader";

const API_KEY = "AIzaSyCjd6fZxCAmPN_3VX5TKNFhevLahT4MgAw";


let map;
let Route;
let AdvancedMarkerElement;
let infoWindow;

let currentPolylines = [];
let currentMarkers = [];
let selectedPathIndex = null;

const ROUTE_COLORS = [
    "#FF0000",
    "#0066FF",
    "#545136",
    "#9900FF",
    "#FF8800",
    "#FF1493",
    "#00B8D4",
    "#FFD000",
    "#8B4513",
    "#00CC99"
];

async function initMap() {
    setOptions({
        key: API_KEY,
        v: "weekly"
    });

    const { Map } = await importLibrary("maps");
    const routesLibrary = await importLibrary("routes");
    const markerLibrary = await importLibrary("marker");

    Route = routesLibrary.Route;
    AdvancedMarkerElement = markerLibrary.AdvancedMarkerElement;

    const start = {
        lat: 50.8466,
        lng: 4.3528
    };

    map = new Map(
        document.getElementById("map"),
        {
            center: start,
            zoom: 15,
            mapId: "DEMO_MAP_ID",
            disableDefaultUI: true
        }
    );

    infoWindow = new google.maps.InfoWindow();

    const startElement = creerMarkerElement(
        "",
        "#00A651"
    );

    const startMarker = new AdvancedMarkerElement({
        position: start,
        map: map,
        title: "Départ : Grand-Place",
        content: startElement
    });

    currentMarkers.push(startMarker);
}

initMap()
    .then(() => {
        const searchButton = document.querySelector(".search_button");
        const erreurPopup = document.querySelector("#erreurPopup");
        const erreurPopupClose = document.querySelector("#erreurPopupClose");

        if (searchButton) {
            searchButton.addEventListener("click", () => {
                const data = getFormData();

                const preferences = [
                    data.sortie,
                    data.budget,
                    data.activite,
                    data.restaurant,
                    data.bar
                ];

                if (preferences.some(preference => !preference)) {
                    erreurPopup.classList.add("active");
                    return;
                }

                lancerRecherche();
            });
        } else {
            console.error("Le bouton .search_button est introuvable.");
        }

        erreurPopupClose.addEventListener("click", () => {
            erreurPopup.classList.remove("active");
        });

        erreurPopup.addEventListener("click", (event) => {
            if (event.target === erreurPopup) {
                erreurPopup.classList.remove("active");
            }
        });
    })
    .catch(error => {
        console.error(
            "Erreur lors de l'initialisation de Google Maps :",
            error
        );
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
    try {
        const response = await fetch(
            "./assets/data/lieux.json"
        );

        if (!response.ok) {
            throw new Error(
                `Erreur HTTP ${response.status}`
            );
        }

        return await response.json();
    } catch (error) {
        console.error(
            "Erreur lors du chargement de lieux.json :",
            error
        );

        return [];
    }
}

function normaliser(valeur) {
    if (
        valeur === null ||
        valeur === undefined
    ) {
        return "";
    }

    return String(valeur)
        .toLowerCase()
        .normalize("NFD")
        .replace(
            /[\u0300-\u036f]/g,
            ""
        )
        .trim();
}

function normaliserSortie(valeur) {
    return normaliser(valeur)
        .replace(
            "en couple",
            "couple"
        )
        .replace(
            "entre amis",
            "amis"
        )
        .replace(
            "en famille",
            "famille"
        );
}

function correspondSortie(
    lieu,
    sortie
) {
    if (
        !Array.isArray(lieu.sortie) ||
        !sortie
    ) {
        return false;
    }

    const sortieRecherchee =
        normaliserSortie(
            sortie
        );

    return lieu.sortie.some(
        item =>
            normaliserSortie(item) ===
            sortieRecherchee
    );
}

function correspondCategorie(
    valeurLieu,
    valeurFormulaire
) {
    if (
        valeurLieu === null ||
        valeurLieu === undefined ||
        valeurFormulaire === null ||
        valeurFormulaire === undefined
    ) {
        return false;
    }

    const recherche =
        normaliser(
            valeurFormulaire
        );

    if (
        Array.isArray(valeurLieu)
    ) {
        return valeurLieu.some(
            item =>
                normaliser(item) ===
                recherche
        );
    }

    return (
        normaliser(valeurLieu) ===
        recherche
    );
}

function melangerTableau(
    tableau
) {
    const copie = [
        ...tableau
    ];

    for (
        let i = copie.length - 1;
        i > 0;
        i--
    ) {
        const j =
            Math.floor(
                Math.random() *
                (i + 1)
            );

        [
            copie[i],
            copie[j]
        ] = [
            copie[j],
            copie[i]
        ];
    }

    return copie;
}

function trouverLieux(
    lieuxCategorie,
    preference,
    data
) {
    if (!preference) {
        return [];
    }

    const lieuxAvecPreference =
        lieuxCategorie.filter(
            lieu => {
                let valeurCategorie;

                if (
                    lieu.activite !== null &&
                    lieu.activite !== undefined
                ) {
                    valeurCategorie =
                        lieu.activite;
                }

                if (
                    lieu.bar !== null &&
                    lieu.bar !== undefined
                ) {
                    valeurCategorie =
                        lieu.bar;
                }

                if (
                    lieu.restaurant !== null &&
                    lieu.restaurant !== undefined
                ) {
                    valeurCategorie =
                        lieu.restaurant;
                }

                return correspondCategorie(
                    valeurCategorie,
                    preference
                );
            }
        );

    if (
        lieuxAvecPreference.length === 0
    ) {
        return [];
    }

    const sortieEtBudget =
        lieuxAvecPreference.filter(
            lieu =>
                correspondSortie(
                    lieu,
                    data.sortie
                ) &&
                lieu.budget ===
                    data.budget
        );

    if (
        sortieEtBudget.length > 0
    ) {
        return melangerTableau(
            sortieEtBudget
        );
    }

    const sortie =
        lieuxAvecPreference.filter(
            lieu =>
                correspondSortie(
                    lieu,
                    data.sortie
                )
        );

    if (
        sortie.length > 0
    ) {
        return melangerTableau(
            sortie
        );
    }

    const budget =
        lieuxAvecPreference.filter(
            lieu =>
                lieu.budget ===
                data.budget
        );

    if (
        budget.length > 0
    ) {
        return melangerTableau(
            budget
        );
    }

    return melangerTableau(
        lieuxAvecPreference
    );
}

function genererChemins(
    lieux,
    data
) {
    const activites =
        lieux.filter(
            lieu =>
                lieu.activite !== null &&
                lieu.activite !== undefined
        );

    const bars =
        lieux.filter(
            lieu =>
                lieu.bar !== null &&
                lieu.bar !== undefined
        );

    const restaurants =
        lieux.filter(
            lieu =>
                lieu.restaurant !== null &&
                lieu.restaurant !== undefined
        );

    const activitesDisponibles =
        trouverLieux(
            activites,
            data.activite,
            data
        );

    const barsDisponibles =
        trouverLieux(
            bars,
            data.bar,
            data
        );

    const restaurantsDisponibles =
        trouverLieux(
            restaurants,
            data.restaurant,
            data
        );

    const nombreDeChemins =
        Math.min(
            activitesDisponibles.length,
            barsDisponibles.length,
            restaurantsDisponibles.length
        );

    const chemins = [];

    for (
        let i = 0;
        i < nombreDeChemins;
        i++
    ) {
        chemins.push({
            activite:
                activitesDisponibles[i],

            bar:
                barsDisponibles[i],

            resto:
                restaurantsDisponibles[i],

            couleur:
                ROUTE_COLORS[
                    i %
                    ROUTE_COLORS.length
                ],

            numero:
                i + 1
        });
    }

    return chemins;
}

function supprimerMarkers() {
    currentMarkers.forEach(
        marker => {
            if (marker) {
                marker.map = null;
            }
        }
    );

    currentMarkers = [];

    if (infoWindow) {
        infoWindow.close();
    }
}

function supprimerPolylines() {
    currentPolylines.forEach(
        polyline => {
            if (polyline) {
                polyline.setMap(null);
            }
        }
    );

    currentPolylines = [];
    selectedPathIndex = null;
}

function creerMarkerElement(
    lettre,
    couleur
) {
    const element =
        document.createElement(
            "div"
        );

    element.style.width =
        "36px";

    element.style.height =
        "36px";

    element.style.borderRadius =
        "50%";

    element.style.backgroundColor =
        couleur;

    element.style.border =
        "3px solid white";

    element.style.boxShadow =
        "0 2px 6px rgba(0,0,0,0.35)";

    element.style.display =
        "flex";

    element.style.alignItems =
        "center";

    element.style.justifyContent =
        "center";

    element.style.color =
        "white";

    element.style.fontSize =
        "16px";

    element.style.fontWeight =
        "700";

    element.style.fontFamily =
        "Manrope, sans-serif";

    element.style.cursor =
        "pointer";

    element.textContent =
        lettre;

    return element;
}

function afficherInfosLieu(
    lieu,
    marker
) {
    const contenu = `
        <div class="lieu-popup">
            <img
                src="${lieu.photo}"
                alt="${lieu.nom}"
                class="lieu-popup-image"
            >

            <div class="lieu-popup-content">
                <h2>${lieu.nom}</h2>

                <p class="lieu-popup-description">
                    ${lieu.description}
                </p>

                <p class="lieu-popup-info">
                    <strong>Horaires</strong><br>
                    ${lieu.horaire}
                </p>

                <p class="lieu-popup-info">
                    <strong>Adresse</strong><br>
                    ${lieu.addresse}
                </p>
            </div>
        </div>
    `;

    infoWindow.setContent(
        contenu
    );

    infoWindow.open({
        map: map,
        anchor: marker
    });
}

function ajouterMarkers(
    chemins
) {
    supprimerMarkers();

    const start = {
        lat: 50.8466,
        lng: 4.3528
    };

    const startElement =
        creerMarkerElement(
            "",
            "#00A651"
        );

    const startMarker =
        new AdvancedMarkerElement({
            position: start,
            map: map,
            title:
                "Départ : Grand-Place",
            content:
                startElement
        });

    currentMarkers.push(
        startMarker
    );

    chemins.forEach(
        (chemin, index) => {

            if (chemin.activite) {

                const activiteElement =
                    creerMarkerElement(
                        "A",
                        chemin.couleur
                    );

                const markerActivite =
                    new AdvancedMarkerElement({
                        position: {
                            lat: Number(
                                chemin.activite.lat
                            ),
                            lng: Number(
                                chemin.activite.lng
                            )
                        },
                        map: map,
                        title:
                            `Chemin ${index + 1} - ${chemin.activite.nom}`,
                        content:
                            activiteElement,
                        gmpClickable:
                            true
                    });

                markerActivite.cheminIndex =
                    index;

                markerActivite.addEventListener(
                    "gmp-click",
                    () => {
                        afficherInfosLieu(
                            chemin.activite,
                            markerActivite
                        );
                    }
                );

                currentMarkers.push(
                    markerActivite
                );
            }

            if (chemin.bar) {

                const barElement =
                    creerMarkerElement(
                        "B",
                        chemin.couleur
                    );

                const markerBar =
                    new AdvancedMarkerElement({
                        position: {
                            lat: Number(
                                chemin.bar.lat
                            ),
                            lng: Number(
                                chemin.bar.lng
                            )
                        },
                        map: map,
                        title:
                            `Chemin ${index + 1} - ${chemin.bar.nom}`,
                        content:
                            barElement,
                        gmpClickable:
                            true
                    });

                markerBar.cheminIndex =
                    index;

                markerBar.addEventListener(
                    "gmp-click",
                    () => {
                        afficherInfosLieu(
                            chemin.bar,
                            markerBar
                        );
                    }
                );

                currentMarkers.push(
                    markerBar
                );
            }

            if (chemin.resto) {

                const restaurantElement =
                    creerMarkerElement(
                        "C",
                        chemin.couleur
                    );

                const markerRestaurant =
                    new AdvancedMarkerElement({
                        position: {
                            lat: Number(
                                chemin.resto.lat
                            ),
                            lng: Number(
                                chemin.resto.lng
                            )
                        },
                        map: map,
                        title:
                            `Chemin ${index + 1} - ${chemin.resto.nom}`,
                        content:
                            restaurantElement,
                        gmpClickable:
                            true
                    });

                markerRestaurant.cheminIndex =
                    index;

                markerRestaurant.addEventListener(
                    "gmp-click",
                    () => {
                        afficherInfosLieu(
                            chemin.resto,
                            markerRestaurant
                        );
                    }
                );

                currentMarkers.push(
                    markerRestaurant
                );
            }
        }
    );
}




function afficherResumeChemin(chemin) {
    const resume = document.getElementById("resumeChemin");

    const resumeActivite = document.getElementById("resumeActivite");
    const resumeActiviteAdresse = document.getElementById("resumeActiviteAdresse");
    const resumeActivitePhoto = document.getElementById("resumeActivitePhoto");

    const resumeBar = document.getElementById("resumeBar");
    const resumeBarAdresse = document.getElementById("resumeBarAdresse");
    const resumeBarPhoto = document.getElementById("resumeBarPhoto");

    const resumeRestaurant = document.getElementById("resumeRestaurant");
    const resumeRestaurantAdresse = document.getElementById("resumeRestaurantAdresse");
    const resumeRestaurantPhoto = document.getElementById("resumeRestaurantPhoto");

    if (!resume) {
        return;
    }

    resumeActivite.textContent =
        chemin.activite?.nom || "";

    resumeActiviteAdresse.textContent =
        chemin.activite?.addresse || "";

    resumeActivitePhoto.src =
        chemin.activite?.photo || "";

    resumeActivitePhoto.alt =
        chemin.activite?.nom || "";

    resumeBar.textContent =
        chemin.bar?.nom || "";

    resumeBarAdresse.textContent =
        chemin.bar?.addresse || "";

    resumeBarPhoto.src =
        chemin.bar?.photo || "";

    resumeBarPhoto.alt =
        chemin.bar?.nom || "";

    resumeRestaurant.textContent =
        chemin.resto?.nom || "";

    resumeRestaurantAdresse.textContent =
        chemin.resto?.addresse || "";

    resumeRestaurantPhoto.src =
        chemin.resto?.photo || "";

    resumeRestaurantPhoto.alt =
        chemin.resto?.nom || "";

    resume.classList.add("show");
}




async function afficherChemins(
    chemins
) {
    supprimerPolylines();

    if (
        !chemins ||
        chemins.length === 0
    ) {
        console.error(
            "Aucun chemin à afficher."
        );

        return;
    }

    const start = {
        lat: 50.8466,
        lng: 4.3528
    };

    for (
        let i = 0;
        i < chemins.length;
        i++
    ) {
        const chemin =
            chemins[i];

        if (
            !chemin.activite ||
            !chemin.bar ||
            !chemin.resto
        ) {
            console.error(
                `Chemin ${i + 1} incomplet :`,
                chemin
            );

            continue;
        }

        const activite = {
            lat: Number(
                chemin.activite.lat
            ),
            lng: Number(
                chemin.activite.lng
            )
        };

        const bar = {
            lat: Number(
                chemin.bar.lat
            ),
            lng: Number(
                chemin.bar.lng
            )
        };

        const resto = {
            lat: Number(
                chemin.resto.lat
            ),
            lng: Number(
                chemin.resto.lng
            )
        };

        const request = {
            origin:
                start,

            destination:
                resto,

            intermediates: [
                activite,
                bar
            ],

            travelMode:
                "WALKING",

            fields: [
                "path"
            ]
        };

        try {
            const result =
                await Route.computeRoutes(
                    request
                );

            if (
                !result.routes ||
                result.routes.length === 0
            ) {
                console.error(
                    `Aucun itinéraire trouvé pour le chemin ${i + 1}.`
                );

                continue;
            }

            const route =
                result.routes[0];

            const polylines =
                route.createPolylines({
                    polylineOptions: {
                        strokeColor:
                            chemin.couleur,

                        strokeOpacity:
                            1,

                        strokeWeight:
                            2,

                        clickable:
                            true
                    }
                });

            polylines.forEach(
                polyline => {

                    polyline.setMap(
                        map
                    );

                    polyline.cheminIndex =
                        i;

                    polyline.addListener(
                        "click",
                        () => {
                            selectedPathIndex =
                                i;

                            currentPolylines.forEach(
                                autrePolyline => {
                                    if (
                                        autrePolyline.cheminIndex ===
                                        selectedPathIndex
                                    ) {
                                        autrePolyline.setMap(
                                            map
                                        );
                                    } else {
                                        autrePolyline.setMap(
                                            null
                                        );
                                    }
                                }
                            );

                            currentMarkers.forEach(
                                marker => {
                                    if (
                                        marker.cheminIndex ===
                                            undefined ||
                                        marker.cheminIndex ===
                                            selectedPathIndex
                                    ) {
                                        marker.map =
                                            map;
                                    } else {
                                        marker.map =
                                            null;
                                    }
                                }
                            );

                            afficherResumeChemin(
                                chemins[i]
                            );
                        }
                    );

                    currentPolylines.push(
                        polyline
                    );
                }
            );
        } catch (error) {
            console.error(
                `Erreur lors du calcul du chemin ${i + 1} :`,
                error
            );
        }
    }

    try {
        const bounds =
            new google.maps.LatLngBounds();

        bounds.extend(
            start
        );

        chemins.forEach(
            chemin => {

                if (
                    chemin.activite
                ) {
                    bounds.extend({
                        lat: Number(
                            chemin.activite.lat
                        ),
                        lng: Number(
                            chemin.activite.lng
                        )
                    });
                }

                if (
                    chemin.bar
                ) {
                    bounds.extend({
                        lat: Number(
                            chemin.bar.lat
                        ),
                        lng: Number(
                            chemin.bar.lng
                        )
                    });
                }

                if (
                    chemin.resto
                ) {
                    bounds.extend({
                        lat: Number(
                            chemin.resto.lat
                        ),
                        lng: Number(
                            chemin.resto.lng
                        )
                    });
                }
            }
        );

        map.fitBounds(
            bounds
        );
    } catch (error) {
        console.error(
            "Erreur lors de l'ajustement de la carte :",
            error
        );
    }
}

async function lancerRecherche() {
    try {
        const data =
            getFormData();

        console.log(
            "CHOIX DU FORMULAIRE :",
            data
        );

        const lieux =
            await chargerLieux();

        if (!lieux.length) {
            console.error(
                "Aucun lieu trouvé."
            );

            return;
        }

        const chemins =
            genererChemins(
                lieux,
                data
            );

        console.log(
            "CHEMINS GÉNÉRÉS :",
            chemins
        );

        if (
            chemins.length === 0
        ) {
            console.error(
                "Impossible de générer un chemin avec les réponses du formulaire."
            );

            return;
        }

        ajouterMarkers(
            chemins
        );

        await afficherChemins(
            chemins
        );

        filterTableau.classList.remove(
            "show"
        );

        mobileSearch.style.top =
            "5%";

    } catch (error) {
        console.error(
            "Erreur lors de la recherche :",
            error
        );
    }
}






filterButtons.forEach(button => {
  button.addEventListener("mouseenter", () => {
    filterButtons.forEach(otherButton => {
      if (otherButton !== button) {
        otherButton.style.backgroundColor = "#DBD7D7";
      }
    });

    button.style.borderRadius = "40px";
  });

  button.addEventListener("mouseleave", () => {
    filterButtons.forEach(otherButton => {
      otherButton.style.backgroundColor = "";
    });

    button.style.borderRadius = "";
  });
});


document.addEventListener(
    "DOMContentLoaded",
    () => {
        const fermerResume =
            document.getElementById(
                "fermerResume"
            );

        const resume =
            document.getElementById(
                "resumeChemin"
            );

        if (
            fermerResume &&
            resume
        ) {
            fermerResume.addEventListener(
                "click",
                () => {
                    resume.classList.remove(
                        "show"
                    );
                }
            );
        }
    }
);





import { gsap } from "gsap";
    
import { DrawSVGPlugin } from "gsap/DrawSVGPlugin";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ScrollToPlugin } from "gsap/ScrollToPlugin";

gsap.registerPlugin(DrawSVGPlugin,ScrollTrigger,ScrollToPlugin);


window.onmousemove = function(){

  if (window.innerWidth < 1200) return;

  var abs =window.event.clientX
  var ord =window.event.clientY

  var abs2 =((window.event.clientX/window.innerWidth)*30)-10;
  var ord2 =((window.event.clientY/window.innerHeight)*30)-10; 

  console.log(abs2);
 
    gsap.to(".svg_cocktails", {x:abs2, y:ord2});
    gsap.to(".svg_homme", {x:-abs2, y:-ord2});    
    gsap.to(".svg_culturel", {x:abs2, y:ord2});
    gsap.to(".svg_marker", {x:-abs2, y:-ord2});
    gsap.to(".svg_burger", {x:-abs2, y:-ord2});
    gsap.to(".svg_beer", {x:abs2, y:ord2});
    gsap.to(".svg_coin", {x:-abs2, y:-ord2});
    gsap.to(".logo_MapsBird", {x:-abs2, y:-ord2});
    gsap.to(".logo_Maps", {x:abs2, y:ord2});
};


const mm = gsap.matchMedia();

mm.add("(max-width: 1199px)", () => {
  gsap.to(".svg_cocktails", {
        x: 10,
        y: 10,
        duration: 2,
        ease: "sine.inOut",
        repeat: -1,
        yoyo: true
  });

    gsap.to(".svg_homme", {
        x: -10,
        y: -10,
        duration: 2,
        ease: "sine.inOut",
        repeat: -1,
        yoyo: true
  });

    gsap.to(".svg_culturel", {
        x: -10,
        y: -10,
        duration: 2,
        ease: "sine.inOut",
        repeat: -1,
        yoyo: true
  });

    gsap.to(".svg_burger", {
        x: 10,
        y: 10,
        duration: 2,
        ease: "sine.inOut",
        repeat: -1,
        yoyo: true
  });

    gsap.to(".svg_marker", {
        x: -10,
        y: -10,
        duration: 2,
        ease: "sine.inOut",
        repeat: -1,
        yoyo: true
  });

    gsap.to(".svg_beer", {
        x: 10,
        y: 10,
        duration: 2,
        ease: "sine.inOut",
        repeat: -1,
        yoyo: true
  });

    gsap.to(".svg_coin", {
        x: 10,
        y: 10,
        duration: 2,
        ease: "sine.inOut",
        repeat: -1,
        yoyo: true
  });
});





gsap.fromTo(".BlocTxt_2", {opacity:0 , x: 1000},{opacity: 1, duration: 1, x: 0,   ease:"expo.out", scrollTrigger:{
    trigger: ".BlocTxt_2",
    start: "top 87%",
  }
});

gsap.fromTo(".BlocTxt_3", {opacity:0 , x: -1000},{opacity: 1, duration: 1, x: 0,   ease:"expo.out", scrollTrigger:{
    trigger: ".BlocTxt_3",
    start: "top 87%",
  }
});

gsap.fromTo(".BlocTxt_4", {opacity:0 , x: 1000},{opacity: 1, duration: 1, x: 0,   ease:"expo.out", scrollTrigger:{
    trigger: ".BlocTxt_4",
    start: "top 87%",
  }
});

gsap.fromTo(".BlocTxt_5", {opacity:0 , x: -1000},{opacity: 1, duration: 1, x: 0,   ease:"expo.out", scrollTrigger:{
    trigger: ".BlocTxt_5",
    start: "top 87%",
  }
});

gsap.fromTo(".BlocTxt_6", {opacity:0 , x: 1000},{opacity: 1, duration: 1, x: 0,   ease:"expo.out", scrollTrigger:{
    trigger: ".BlocTxt_6",
    start: "top 87%",
  }
});

gsap.fromTo(".BlocTxt_7", {opacity:0 , x: -1000},{opacity: 1, duration: 1, x: 0,   ease:"expo.out", scrollTrigger:{
    trigger: ".BlocTxt_7",
    start: "top 87%",
  }
});

gsap.fromTo(".BlocTxt_8", {opacity:0 , x: 1000},{opacity: 1, duration: 1, x: 0,   ease:"expo.out", scrollTrigger:{
    trigger: ".BlocTxt_8",
    start: "top 87%",
  }
});



document.querySelectorAll('.container_filtre').forEach(container => {
    const title = container.querySelector('.filtre_titre');
    const options = container.querySelectorAll('input[type="radio"]');

    options.forEach(choix => {
        choix.addEventListener('change', () => {
            const text = choix.closest('.choix').querySelector('span').textContent;
            title.textContent = text;
            title.style.color = "#97D643";
        });
    });
});

document.querySelectorAll('.filtre_item').forEach(container => {
    const title2 = container.querySelector('.filtre_titre');
    const options2 = container.querySelectorAll('input[type="radio"]');

    options2.forEach(choix => {
        choix.addEventListener('change', () => {
            const text = choix.closest('.choix').querySelector('span').textContent;
            title2.textContent = text;
            title2.style.color = "#97D643";
        });
    });
});




