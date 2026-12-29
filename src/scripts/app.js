"use strict"

import * as Tone from "tone";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import WaveSurfer from "wavesurfer.js";


function initialiserMenu() {
    const headerBtn = document.querySelector(".btn_header");
    const menuAccueil = document.querySelector(".menu_accueil");
    const RectangleRouge1 = document.getElementById("rectangle_presentation1");
    const RectangleRouge2 = document.getElementById("rectangle_presentation2");

    if (!headerBtn || !menuAccueil || !RectangleRouge1 || !RectangleRouge2) return;


    const texteMenu = headerBtn.firstChild;
    headerBtn.setAttribute("aria-controls", menuAccueil.id);
    headerBtn.setAttribute("aria-expanded", "false");

    const animationMenu = gsap.fromTo([RectangleRouge1, RectangleRouge2], {
        y: 0,
        yPercent: -100,
        autoAlpha: 0
    }, {
        yPercent: 0,
        autoAlpha: 1,
        duration: 0.5,
        stagger: 0.1,
        ease: "sine.inOut",
        paused: true,
        onReverseComplete: () => {
            document.documentElement.classList.remove("menu_ouvert");
        }
    });

    headerBtn.addEventListener("click", () => {

        const ouvert = headerBtn.classList.toggle("ouvert");
        headerBtn.setAttribute("aria-expanded", String(ouvert));

        if (ouvert) {
            document.documentElement.classList.add("menu_ouvert");
            texteMenu.textContent = "Fermer";
            animationMenu.play();
        } else {
            texteMenu.textContent = "Menu";
            animationMenu.reverse();
        }

    });

    menuAccueil.addEventListener("click", (event) => {

        if (event.target === menuAccueil && headerBtn.classList.contains("ouvert")) {
            headerBtn.click();
        }

    });

    function fermerAvecEchap(event) {
        if (event.key === "Escape" && headerBtn.classList.contains("ouvert")) {
            headerBtn.click();
            headerBtn.focus();
        }
    }

    document.addEventListener("keydown", fermerAvecEchap);

    window.addEventListener("pagehide", function () {
        animationMenu.pause(0);
        headerBtn.classList.remove("ouvert");
        headerBtn.setAttribute("aria-expanded", "false");
        texteMenu.textContent = "Menu";
        document.documentElement.classList.remove("menu_ouvert");
    });
}

initialiserMenu();

if (document.querySelector(".accueil, .page_presentation")) {
    history.scrollRestoration = "manual";
}

const ESPACE_POINTS_CRAYON = 2;
const tablesCrayon = new Map();

function creerBruitCrayon(seed) {

    if (tablesCrayon.has(seed)) return tablesCrayon.get(seed);

    let aleatoire = Math.max(1, Math.min(2147483646, Math.floor(seed)));

    function nombreAleatoire() {
        aleatoire = (aleatoire * 16807) % 2147483647;
        return aleatoire;
    }

    const permutation = Array.from({ length: 256 }, (_, i) => i);

    const gradients = Array.from({ length: 4 }, () => {

        const valeurs = [];

        for (let i = 0; i < 256; i++) {

            let x, y, longueur;

            do {
                x = (nombreAleatoire() % 512 - 256) / 256;
                y = (nombreAleatoire() % 512 - 256) / 256;
                longueur = Math.hypot(x, y);
            } while (longueur === 0 || longueur > 1);

            valeurs.push([x / longueur, y / longueur]);

        }

        return valeurs;

    });

    for (let i = 255; i > 0; i--) {
        const j = nombreAleatoire() % 256;
        const ancienneValeur = permutation[i];
        permutation[i] = permutation[j];
        permutation[j] = ancienneValeur;
    }

    const tables = { permutation, gradients };
    tablesCrayon.set(seed, tables);

    return tables;
}

function bruitPerlin(x, y, canal, tables) {

    const ix = Math.floor(x);
    const iy = Math.floor(y);

    const dx = x - ix;
    const dy = y - iy;

    const tx = dx * dx * (3 - 2 * dx);
    const ty = dy * dy * (3 - 2 * dy);

    function coin(cx, cy, px, py) {

        const adresse = tables.permutation[(tables.permutation[cx & 255] + cy) & 255];
        const gradient = tables.gradients[canal][adresse];

        return gradient[0] * px + gradient[1] * py;
    }

    const bas = coin(ix, iy, dx, dy) * (1 - tx) + coin(ix + 1, iy, dx - 1, dy) * tx;
    const haut = coin(ix, iy + 1, dx, dy - 1) * (1 - tx) + coin(ix + 1, iy + 1, dx - 1, dy - 1) * tx;

    return bas * (1 - ty) + haut * ty;
}

function turbulenceCrayon(x, y, canal, parametres) {

    let valeur = 0;
    let frequenceX = parametres.frequenceX;
    let frequenceY = parametres.frequenceY;
    let poids = 1;

    for (let i = 0; i < parametres.octaves; i++) {

        valeur += bruitPerlin(x * frequenceX, y * frequenceY, canal, parametres.tables) * poids;

        frequenceX *= 2;
        frequenceY *= 2;
        poids /= 2;

    }

    return Math.max(0, Math.min(1, 0.5 + valeur * 0.5));
}

function parametresCrayon(path) {

    const groupe = path.closest("[filter]");

    if (!groupe) return null;

    const reference = groupe.getAttribute("filter").match(/#([^)]+)/);

    if (!reference) return null;

    const filtre = Array.from(path.ownerSVGElement.querySelectorAll("filter")).find(element => element.id === reference[1]);

    if (!filtre) return null;

    return lireFiltreCrayon(filtre, groupe);
}

function lireFiltreCrayon(filtre, groupe) {

    const bruit = filtre.querySelector("feTurbulence");
    const deplacement = filtre.querySelector("feDisplacementMap");

    if (!bruit || !deplacement) return null;

    const frequences = (bruit.getAttribute("baseFrequency") || "0.25").trim().split(/\s+/).map(Number);
    const seed = Number(bruit.getAttribute("seed") || 9747);

    return {
        groupe,
        frequenceX: frequences[0],
        frequenceY: frequences.length > 1 ? frequences[1] : frequences[0],
        octaves: Number(bruit.getAttribute("numOctaves") || 1),
        scale: Number(deplacement.getAttribute("scale") || 0),
        tables: creerBruitCrayon(seed)
    };
}

function deplacerPointCrayon(x, y, parametres) {

   
    const rouge = turbulenceCrayon(x, y, 0, parametres);
    const vert = turbulenceCrayon(x, y, 1, parametres);

    return {
        x: x - parametres.scale * (rouge - 0.5),
        y: y - parametres.scale * (vert - 0.5)
    };
}

function bordsCrayon(path, point, distance, longueur, demiTrait, parametres) {

    const avant = path.getPointAtLength(Math.max(0, distance - 0.5));
    const apres = path.getPointAtLength(Math.min(longueur, distance + 0.5));
    const dx = apres.x - avant.x;
    const dy = apres.y - avant.y;
    const norme = Math.hypot(dx, dy) || 1;

    const nx = -dy / norme * demiTrait;
    const ny = dx / norme * demiTrait;

    const gauche = deplacerPointCrayon(point.x + nx, point.y + ny, parametres);
    const droite = deplacerPointCrayon(point.x - nx, point.y - ny, parametres);

    return {
        gaucheX: gauche.x,
        gaucheY: gauche.y,
        droiteX: droite.x,
        droiteY: droite.y
    };
}

function contourCrayon(points) {

    let d = `M ${points[0].gaucheX.toFixed(2)} ${points[0].gaucheY.toFixed(2)}`;

    for (let i = 1; i < points.length; i++) {
        d += ` L ${points[i].gaucheX.toFixed(2)} ${points[i].gaucheY.toFixed(2)}`;
    }

    for (let i = points.length - 1; i >= 0; i--) {
        d += ` L ${points[i].droiteX.toFixed(2)} ${points[i].droiteY.toFixed(2)}`;
    }

    return d + " Z";
}

function appliquerCrayonPresentation() {

    const filtre = document.getElementById("crayon_presentation");

    if (!filtre) return;

    const parametres = lireFiltreCrayon(filtre, filtre);
    const chemins = document.querySelectorAll(".presentation_ligne path, .presentation_cercle path");

    if (!parametres || !chemins.length) return;

    const ns = "http://www.w3.org/2000/svg";
    const svgMesure = document.createElementNS(ns, "svg");
    const mesure = document.createElementNS(ns, "path");

    svgMesure.style.position = "absolute";
    svgMesure.style.visibility = "hidden";
    svgMesure.setAttribute("width", "1");
    svgMesure.setAttribute("height", "1");
    svgMesure.appendChild(mesure);
    document.body.appendChild(svgMesure);

    try {

        chemins.forEach((path, index) => {

            path.removeAttribute("filter");
            mesure.setAttribute("d", path.getAttribute("d"));

            const longueur = mesure.getTotalLength();

            if (!longueur) return;

            const nombre = Math.ceil(longueur / ESPACE_POINTS_CRAYON);
            const epaisseur = Number(path.getAttribute("stroke-width") || 1.4);
            const points = [];

            for (let i = 0; i <= nombre; i++) {

                const distance = longueur * i / nombre;
                const point = mesure.getPointAtLength(distance);

                points.push(bordsCrayon(mesure, point, distance, longueur, epaisseur / 2, parametres));

            }

            const contour = contourCrayon(points);
            const svg = path.ownerSVGElement;
            const opacite = path.getAttribute("stroke-opacity") || "0.62";

            if (svg.classList.contains("presentation_cercle")) {
                path.setAttribute("d", contour);
                path.setAttribute("fill", path.getAttribute("stroke"));
                path.setAttribute("fill-opacity", opacite);
                path.setAttribute("fill-rule", "evenodd");
                path.setAttribute("stroke", "none");
                return;
            }

           
            const defs = document.createElementNS(ns, "defs");
            const decoupe = document.createElementNS(ns, "clipPath");
            const forme = document.createElementNS(ns, "path");

            decoupe.id = "trait_crayon_" + index;
            forme.setAttribute("d", contour);
            forme.setAttribute("clip-rule", "evenodd");
            decoupe.appendChild(forme);
            defs.appendChild(decoupe);
            svg.appendChild(defs);

            path.setAttribute("clip-path", "url(#" + decoupe.id + ")");
            path.setAttribute("stroke-width", epaisseur + parametres.scale * 2);
            path.setAttribute("stroke-opacity", opacite);
            path.setAttribute("stroke-linecap", "butt");

        });

    } finally {
        svgMesure.remove();
    }

    filtre.remove();

}

if (document.querySelector(".page_presentation")) {

    appliquerCrayonPresentation();

    const disques = gsap.utils.toArray(".presentation_disque__el");
    const container = document.querySelector(".presentation_disque");
    const lien = document.querySelector(".presentation_lien");

    const contenu = document.querySelectorAll(".presentation_titre, .presentation_question, .presentation_texte, .header_presentation");
    const lignes = document.querySelectorAll(".presentation_ligne");

    let apparitionDisques;
    let rotationDisques;
    let sortieEnCours = false;
    let positionDisques;
    let hauteurInitiale;

    function arreterTextes() {
        gsap.killTweensOf(contenu);
        gsap.killTweensOf(lignes);
        gsap.killTweensOf(".presentation_ligne path");
    }

    function arreterPresentation() {
        if (apparitionDisques) apparitionDisques.kill();
        if (rotationDisques) rotationDisques.kill();
        arreterTextes();
    }

    function terminerPresentation() {
        reactiverScrollCd();

        container.classList.remove("presentation_disque--modif");
        document.querySelector(".section_presentation").classList.remove("section_presentation--modif");
        document.querySelector(".header_presentation").classList.remove("header_presentation--modif");
    }

    function lancerAnimation() {
        arreterPresentation();
        sortieEnCours = false;
        gsap.set(container, { clearProps: "transform" });

        window.scrollTo(0, 0);

        container.classList.add("presentation_disque--modif");
        document.documentElement.style.overflow = "hidden";
        document.body.style.overflow = "hidden";

        const ordinateur = window.matchMedia("(min-width: 1200px)").matches;

        gsap.set(contenu, { opacity: 0 });
        gsap.set(lignes, { opacity: 0 });
        gsap.set(disques, { x: 0, y: 0, rotation: 0, scale: 1, opacity: 0 });

        if (ordinateur) {

            gsap.set(".presentation_ligne path", { strokeDasharray: 1000, strokeDashoffset: -1000 });
            gsap.set(".presentation_ligne--modif path", { strokeDasharray: 560, strokeDashoffset: -560 });
            gsap.set(".presentation_ligne--modif2 path", { strokeDasharray: 570, strokeDashoffset: 570 });
            gsap.set(".presentation_ligne--modif3 path", { strokeDasharray: 1000, strokeDashoffset: 1000 });
            gsap.set(".presentation_ligne--modif4 path", { strokeDasharray: 810, strokeDashoffset: 810 });
            gsap.set(".presentation_ligne--modif5 path", { strokeDasharray: 250, strokeDashoffset: -250 });
            gsap.set(".presentation_ligne--modif6 path", { strokeDasharray: 250, strokeDashoffset: 250 });
            gsap.set(".presentation_ligne--modif7 path", { strokeDasharray: 310, strokeDashoffset: -310 });

        } else {

            gsap.set(".presentation_ligne path", { clearProps: "strokeDasharray,strokeDashoffset" });

        }

        positionDisques = container.getBoundingClientRect();
        hauteurInitiale = window.innerHeight;
        const centreX = window.innerWidth / 2;
        const centreY = window.innerHeight / 2;
        const taille = Math.min(window.innerWidth, window.innerHeight);

        const positions = disques.map(disque => {

            const rect = disque.getBoundingClientRect();

            return {
                x: rect.left + rect.width / 2,
                y: rect.top + rect.height / 2
            };

        });

        const angles = [210, 270, 330, 90, 150, 30];
        const orbite = { progression: 0 };

        function tournerDisques() {

            const progression = orbite.progression;
            const rayon = taille * (0.15 + progression * 0.19);

            let transition = Math.max(0, (progression - 0.65) / 0.35);

            transition = transition * transition * (3 - 2 * transition);

            disques.forEach((disque, index) => {

                const angle = angles[index] * Math.PI / 180 + progression * Math.PI * 2;

                const x = centreX + Math.cos(angle) * rayon - positions[index].x;
                const y = centreY + Math.sin(angle) * rayon - positions[index].y;

                gsap.set(disque, {
                    x: x * (1 - transition),
                    y: y * (1 - transition),
                    rotation: progression * 360,
                    scale: 0.5 + progression * 0.5,
                });

            });

        }

        tournerDisques();

        apparitionDisques = gsap.to(disques, {
            opacity: 1,
            duration: 0.6,
            stagger: 0.08,
            ease: "sine.inOut",
            onReverseComplete: function () {
                window.location.href = lien.href;
            }
        });

        rotationDisques = gsap.to(orbite, {
            progression: 1,
            duration: 2.4,
            delay: 1,
            ease: "power1.out",
            onUpdate: tournerDisques,
            onReverseComplete: function () {
                apparitionDisques.timeScale(2.3);
                apparitionDisques.reverse();
            }
        });

        gsap.to(contenu, {
            opacity: 1,
            duration: 1,
            delay: 2.6,
            ease: "power2.out",
            onComplete: function () {
                if (!ordinateur) terminerPresentation();
            }
        });

        if (ordinateur) {

            gsap.to(lignes, {
                opacity: 1,
                duration: 1,
                delay: 2.6,
                ease: "power2.out"
            });

            gsap.to(".presentation_ligne path", {
                strokeDashoffset: 0,
                duration: 5,
                delay: 2.6,
                ease: "sine.inOut",
                onComplete: terminerPresentation
            });

        } else {

            gsap.set(lignes, { opacity: 1 });

        }

    }

    gsap.set(".page_presentation, .header_presentation", { opacity: 0 });
    const imagesPretes = disques.map(disque => disque.decode());
    Promise.allSettled(imagesPretes).then(() => {
        lancerAnimation();
        gsap.set(".page_presentation", { clearProps: "opacity" });
    });

    window.addEventListener("pagehide", function () {
        arreterPresentation();
    });

    lien.addEventListener("click", function (event) {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
        if (!apparitionDisques || apparitionDisques.time() === 0) return;

        event.preventDefault();

        if (sortieEnCours) return;
        sortieEnCours = true;

        container.classList.add("presentation_disque--modif");
        document.documentElement.style.overflow = "hidden";
        document.body.style.overflow = "hidden";

        const position = container.getBoundingClientRect();

        gsap.set(container, {
            x: positionDisques.left - position.left,
            y: positionDisques.top - position.top + (window.innerHeight - hauteurInitiale) / 2
        });

        arreterTextes();

        gsap.set(contenu, { opacity: 0 });
        gsap.set(lignes, { opacity: 0 });

        if (rotationDisques.time() > 0) {
            rotationDisques.timeScale(2.3);
            rotationDisques.reverse();
        } else {
            rotationDisques.kill();
            apparitionDisques.timeScale(2.3);
            apparitionDisques.reverse();
        }
    });

    window.addEventListener("pageshow", function (event) {

        if (event.persisted) {
            lancerAnimation();
        }

    });

}

function bloquerScrollCd() {
    document.documentElement.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
}

function reactiverScrollCd() {
    document.documentElement.style.overflow = "";
    document.body.style.overflow = "";
}

const accueil = document.querySelector(".accueil");

if (accueil) {

    const carresAccueil = ".carre_animation_titre, .carre_animation_intro, .carre_animation_fiche";

    function arreterOuvertureAccueil() {
        gsap.killTweensOf(accueil, "opacity");
        gsap.killTweensOf(carresAccueil);
    }

    function lancerOuvertureAccueil() {
        window.scrollTo(0, 0);
        arreterOuvertureAccueil();

        gsap.set(accueil, { opacity: 0 });
        gsap.set(carresAccueil, { y: 0, yPercent: 0 });

        gsap.to(accueil, {
            opacity: 1,
            duration: 0.2
        });

        gsap.to(".carre_animation_titre", {
            y: "-110%",
            delay: 0.2,
            duration: 0.9,
            ease: "sine.out"
        });

        gsap.to(".carre_animation_intro, .carre_animation_fiche", {
            y: "100%",
            delay: 0.2,
            duration: 0.9,
            ease: "sine.out"
        });
    }

    lancerOuvertureAccueil();

    const galerie = document.querySelector(".galerie_disques");
    const liste = document.querySelector(".liste_disques");
    const disques = gsap.utils.toArray(".disque");

    let indexActuel = 2;
    let animationEnCours = false;
    let transitionEnCours = false;

    const informationsDisques = [
        {
            artiste: "The Notorious B.I.G.",
            morceau: "Juicy"
        },
        {
            artiste: "Big Thief",
            morceau: "Paul"
        },
        {
            artiste: "The Smashing Pumpkins",
            morceau: "1979"
        },
        {
            artiste: "Mac DeMarco",
            morceau: "My Kind of Woman"
        },
        {
            artiste: "Empire of the Sun",
            morceau: "Walking on a Dream"
        },
        {
            artiste: "Kanye West",
            morceau: "Ghost Town"
        },

        {
            artiste: "Drake",
            morceau: "Passionfruit"
        }
    ];

        const ficheMorceau = [
        {
            titre: "Juicy",
            interprete: "The Notorious B.I.G.",
            annee: "1994",
            album: "Ready to Die"
        },
        {
            titre: "Paul",
            interprete: "Big Thief",
            annee: "2016",
            album: "Masterpiece"
        },
        {
            titre: "1979",
            interprete: "The Smashing Pumpkins",
            annee: "1995",
            album: "Mellon Collie and the Infinite Sadness"
        },
        {
            titre: "My Kind of Woman",
            interprete: "Mac DeMarco",
            annee: "2012",
            album: "2"
        },
        {
            titre: "Walking on a Dream",
            interprete: "Empire of the Sun",
            annee: "2008",
            album: "Walking on a Dream"
        },
        {
            titre: "Ghost Town",
            interprete: "Kanye West",
            annee: "2018",
            album: "ye"
        },

        {
            titre: "Passionfruit",
            interprete: "Drake",
            annee: "2017",
            album: "More Life"
        }
    ];


    const pagesDisques = [
        "Biggi.html",
        "BigThief.html",
        "Pumpkins.html",
        "DeMarco.html",
        "EmpireOfTheSun.html",
        "Kanye.html",
        "Drake.html"
    ];

    const lienDisque = document.querySelector(".lien_disque");

    const nomArtiste = document.querySelector(".nom_artiste");
    const nomMorceau = document.querySelector(".nom_morceau");
    const titreMorceau = document.querySelector(".titre_morceau");
    const valeursInfos = document.querySelectorAll(".fiche_morceau .valeur");

    function lancerGif(disque) {
        const gif = disque.querySelector(".gif_disque");
        const chemin = disque.dataset.gif;

        if (!gif || !chemin) return;

        gif.removeAttribute("src");

        requestAnimationFrame(() => {
            gif.src = chemin + "?t=" + Date.now();
        });
    }

    const musique = [];

    function animationFiche(callback) {
        const textes = document.querySelectorAll(".valeur, .infos, .fiche_morceau h2" );
        
        gsap.to(textes, {
            y: -105,
            duration: 0.35,
            stagger: 0.04,
            ease: "power2.in",
            onComplete: () => {
                callback();

                gsap.fromTo(textes, {
                    y: 105
                }, {
                    opacity:1,
                    y: 0,
                    duration: 0.5,
                    stagger: 0.06,
                    ease: "power2.out"
                });
            }
        });
    }

    function animationLegende(callback) {
        const textes2 = document.querySelectorAll( ".legende_CD, .lien_disque");  

        gsap.to(textes2, {
            opacity: 0,
            y: 30,
            duration: 0.35,
            stagger: 0.04,
            ease: "power2.in",
            onComplete: () => {
                callback();

                gsap.fromTo(textes2, {
                    opacity: 0,
                    y: -30
                }, {
                    opacity: 1,
                    y: 0,
                    duration: 0.5,
                    stagger: 0.06,
                    ease: "power2.out"
                });
            }
        });
    }

    function centrerDisque(index, initialisation = false, duree = 1) {
        musique.forEach(audio => {   
            audio.pause();
            audio.currentTime = 0;
        });

        animationRotation_Scroll.forEach(animationRotation => {
            animationRotation.pause();
        });

        index = Math.max(0, Math.min(index, disques.length - 1));

        const disque = disques[index];

        const infos = informationsDisques[index];
        const fiche = ficheMorceau[index];

        animationFiche(() => {

            titreMorceau.textContent = fiche.titre;
            valeursInfos[0].textContent = fiche.interprete;
            valeursInfos[1].textContent = fiche.annee;
            valeursInfos[2].textContent = fiche.album;
        });

        animationLegende(() => {
            nomArtiste.textContent = infos.artiste;
            nomMorceau.textContent = infos.morceau;
        });

        const centreGalerie =
            galerie.getBoundingClientRect().left +
            galerie.getBoundingClientRect().width / 2;

        const centreDisque =
            disque.getBoundingClientRect().left +
            disque.getBoundingClientRect().width / 2;

        const decalage = centreGalerie - centreDisque;

        indexActuel = index;

        lienDisque.href = pagesDisques[index];

        if (initialisation) {
            gsap.set(liste, {
                x: gsap.getProperty(liste, "x") + decalage
            });
        } else {
            animationEnCours = true;

            gsap.to(liste, {
                x: `+=${decalage}`,
                duration: duree,
                ease: duree < 1 ? "power2.out" : "power1.inOut",
                onComplete: () => {
                    animationEnCours = false;
                }
            });
        }

        disques.forEach((element, i) => {
            element.classList.toggle("active", i === index);

            gsap.to(element, {
                scale: i === index ? 1.2 : 0.85,
                duration: 0.5,
                ease: "power2.out"
            });
        });

        lancerGif(disque);
    }

    const animationRotation_Scroll = [];

    disques.forEach((disque, index) => {

        const imageDisque = disque.querySelector(".image_disque");
        const audio = new Audio(disque.dataset.audio);
        musique.push(audio);

        const animationRotation = gsap.to(imageDisque, {
            rotation: "+=360",
            repeat: -1,
            duration: 4,
            ease: "none",
            paused: true
        });

        animationRotation_Scroll.push(animationRotation);

        disque.addEventListener("mouseenter", () => {
            gsap.to(imageDisque, {
                scale: 0.9,
            });
        });

        disque.addEventListener("mouseleave", () => {
            gsap.to(imageDisque, {
                scale: 1,
            });
        });

        disque.addEventListener("click", () => {

            if (animationEnCours || transitionEnCours || deplacementAccueil) return;
            if (document.documentElement.classList.contains("menu_ouvert")) return;

            if (index !== indexActuel) {
                centrerDisque(index);
                return;
            }

            if (audio.paused) {

                audio.currentTime = 0;

                audio.play().catch(error => {
                    animationRotation.pause();
                    console.log("Lecture audio impossible :", error);
                });

                animationRotation.play();

            } else {

                audio.pause();
                animationRotation.pause();

            }

        });

    });

    // const btnPlay = document.querySelector(".btn_play");
    // const btnPause = document.querySelector(".btn_pause");

    // btnPlay.addEventListener("click", () => {
    //     const audio = musique[indexActuel];

    //     audio.play()
    // });

    // btnPause.addEventListener("click", () => {
    //     const audio = musique[indexActuel];

    //     audio.pause();
    // });

    const pageScroll = document.scrollingElement;

    let deplacementAccueil = false;
    let gesteEnCours = false;
    let finGeste;
    let debutToucher;

    function descendreVersDisques() {

        const distance = galerie.getBoundingClientRect().bottom - window.innerHeight;

        if (distance <= 1) return false;

        const destination = Math.min(pageScroll.scrollTop + distance, pageScroll.scrollHeight - pageScroll.clientHeight);

        if (destination <= pageScroll.scrollTop + 1) return false;

        deplacementAccueil = true;

        gsap.to(pageScroll, {
            scrollTop: destination,
            duration: 0.7,
            ease: "sine.inOut",
            onComplete: () => {
                deplacementAccueil = false;
            },
            onInterrupt: () => {
                deplacementAccueil = false;
            }
        });

        return true;

    }

    function attendreFinGeste() {

        gesteEnCours = true;
        clearTimeout(finGeste);

        finGeste = setTimeout(() => {
            gesteEnCours = false;
        }, 180);

    }

    accueil.addEventListener("wheel", event => {

        if (event.ctrlKey || document.documentElement.classList.contains("menu_ouvert")) return;

        if (transitionEnCours || deplacementAccueil || gesteEnCours) {
            event.preventDefault();
            attendreFinGeste();
            return;
        }

        const horizontal = Math.abs(event.deltaX) > Math.abs(event.deltaY);

        if (!horizontal && event.deltaY > 0 && descendreVersDisques()) {
            event.preventDefault();
            attendreFinGeste();
            return;
        }

        if (!liste.contains(event.target)) return;

        const delta = horizontal ? event.deltaX : event.deltaY;

        if (!horizontal && delta < 0 && (indexActuel === 0 || pageScroll.scrollTop <= 0)) return;

        event.preventDefault();

        if (animationEnCours || Math.abs(delta) < 25) return;

        if (delta > 0) {
            centrerDisque(indexActuel + 1);
        } else {
            centrerDisque(indexActuel - 1);
        }

    }, { passive: false });

    function annulerSlide() {
        if (debutToucher && debutToucher.horizontal) {
            gsap.set(liste, { x: debutToucher.position });
        }

        debutToucher = null;
    }

    accueil.addEventListener("touchstart", event => {

        annulerSlide();

        if (event.touches.length !== 1 || transitionEnCours || deplacementAccueil) return;
        if (document.documentElement.classList.contains("menu_ouvert")) return;

        debutToucher = {
            x: event.touches[0].clientX,
            y: event.touches[0].clientY,
            position: gsap.getProperty(liste, "x"),
            surGalerie: galerie.contains(event.target) && !animationEnCours,
            horizontal: false
        };

    }, { passive: true });

    accueil.addEventListener("touchmove", event => {

        if (!debutToucher) return;

        if (event.touches.length !== 1 || transitionEnCours || deplacementAccueil || document.documentElement.classList.contains("menu_ouvert")) {
            annulerSlide();
            return;
        }

        const x = event.touches[0].clientX - debutToucher.x;
        const y = event.touches[0].clientY - debutToucher.y;

        if (!debutToucher.horizontal) {

            if (Math.max(Math.abs(x), Math.abs(y)) < 8) return;

            if (Math.abs(y) >= Math.abs(x)) {
                debutToucher = null;
                if (y < 0 && descendreVersDisques() && event.cancelable) event.preventDefault();
                return;
            }

            if (!debutToucher.surGalerie || animationEnCours) {
                debutToucher = null;
                return;
            }

            debutToucher.horizontal = true;
        }

        if (event.cancelable) event.preventDefault();

        const premier = indexActuel === 0 && x > 0;
        const dernier = indexActuel === disques.length - 1 && x < 0;
        const distance = premier || dernier ? x * 0.2 : x;

        gsap.set(liste, { x: debutToucher.position + distance });

    }, { passive: false });

    accueil.addEventListener("touchend", event => {

        if (!debutToucher || !debutToucher.horizontal) {
            debutToucher = null;
            return;
        }

        if (event.cancelable) event.preventDefault();

        const distance = event.changedTouches[0].clientX - debutToucher.x;
        const position = debutToucher.position;

        debutToucher = null;

        if (distance <= -40 && indexActuel < disques.length - 1) {
            centrerDisque(indexActuel + 1, false, 0.4);
        } else if (distance >= 40 && indexActuel > 0) {
            centrerDisque(indexActuel - 1, false, 0.4);
        } else {
            animationEnCours = true;

            gsap.to(liste, {
                x: position,
                duration: 0.25,
                ease: "power2.out",
                onComplete: () => {
                    animationEnCours = false;
                }
            });
        }

    }, { passive: false });

    accueil.addEventListener("touchcancel", annulerSlide);

    function initialiserSlider() {
        if (transitionEnCours) return;

        gsap.set(disques, {
            scale: 0.85
        });

        gsap.set(disques[indexActuel], {
            scale: 1.2
        });

        disques.forEach((disque, index) => {
            disque.classList.toggle("active", index === indexActuel);
        });

        centrerDisque(indexActuel, true);
    }

    initialiserSlider();

    let largeurAccueil = window.innerWidth;

    window.addEventListener("resize", () => {
        if (window.innerWidth === largeurAccueil || transitionEnCours) return;

        largeurAccueil = window.innerWidth;
        annulerSlide();
        gsap.killTweensOf(liste, "x");
        animationEnCours = false;
        initialiserSlider();
    });


    const transitionCd = document.querySelector(".transition_cd");
    const imageTransition = document.querySelector(".transition_cd__image");
    const cadreTransition = document.querySelector(".transition_cd__cadre");
    const flottementTransition = document.querySelector(".transition_cd__flottement");

    let imageSelectionnee;

    if (lienDisque && transitionCd && imageTransition && cadreTransition && flottementTransition) {

        lienDisque.addEventListener("click", function (event) {

            if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;

            event.preventDefault();

            if (transitionEnCours) return;

            transitionEnCours = true;
            animationEnCours = true;
            gsap.killTweensOf(pageScroll, "scrollTop");
            bloquerScrollCd();

            const disque = disques[indexActuel];
            const destination = lienDisque.href;
            imageSelectionnee = disque.querySelector(".image_disque");

            const position = imageSelectionnee.getBoundingClientRect();
            const rotation = Number(gsap.getProperty(imageSelectionnee, "rotation")) || 0;
            const taille = imageSelectionnee.offsetWidth * gsap.getProperty(imageSelectionnee, "scaleX") * gsap.getProperty(disque, "scaleX");

            imageTransition.src = imageSelectionnee.currentSrc || imageSelectionnee.src;

            gsap.set(transitionCd, {
                display: "flex",
                backgroundColor: "rgba(242, 242, 242, 0)"
            });

            const positionTransition = cadreTransition.getBoundingClientRect();

            gsap.set(cadreTransition, {
                x: position.left + position.width / 2 - positionTransition.left - positionTransition.width / 2,
                y: position.top + position.height / 2 - positionTransition.top - positionTransition.height / 2,
                scale: taille / positionTransition.width
            });

            const angleDepart = (rotation % 360 + 360) % 360;
            const tempsDepart = Date.now();

            imageTransition.style.animationDelay = "-" + angleDepart / 90 + "s";
            flottementTransition.style.animationDelay = "0s";
            transitionCd.classList.add("transition_cd--modif");

            imageSelectionnee.style.visibility = "hidden";

            musique.forEach(audio => audio.pause());
            animationRotation_Scroll.forEach(animationRotation => animationRotation.pause());

            arreterOuvertureAccueil();

            gsap.to(accueil, {
                opacity: 0,
                duration: 0.6,
                ease: "power2.out"
            });

            gsap.to(transitionCd, {
                backgroundColor: "#F2F2F2",
                duration: 0.6
            });

            gsap.to(cadreTransition, {
                x: 0,
                y: 0,
                scale: 1,
                duration: 0.95,
                ease: "power2.inOut",
                onComplete: function () {

                    try {
                        sessionStorage.setItem("transition_cd", JSON.stringify({
                            image: imageTransition.src,
                            destination: destination,
                            rotation: angleDepart,
                            temps: tempsDepart
                        }));
                    } catch (error) {
                        console.log("Transition CD indisponible");
                    }

                    window.location.assign(destination);
                }
            });

        });

    }

    window.addEventListener("pagehide", function () {
        annulerSlide();
        arreterOuvertureAccueil();
        if (transitionCd) gsap.killTweensOf(transitionCd);
        if (cadreTransition) gsap.killTweensOf(cadreTransition);
        gsap.killTweensOf(pageScroll, "scrollTop");
        gsap.killTweensOf(liste);
        musique.forEach(audio => audio.pause());
        animationRotation_Scroll.forEach(rotation => rotation.pause());
        clearTimeout(finGeste);
    });

    window.addEventListener("pageshow", function (event) {
        if (!event.persisted) return;

        transitionEnCours = false;
        animationEnCours = false;
        deplacementAccueil = false;
        gesteEnCours = false;
        debutToucher = null;
        reactiverScrollCd();

        if (imageSelectionnee) {
            imageSelectionnee.style.visibility = "";
            gsap.set(imageSelectionnee, { scale: 1 });
        }

        if (transitionCd) {
            transitionCd.classList.remove("transition_cd--modif");
            gsap.set(transitionCd, { clearProps: "display,backgroundColor" });
        }

        if (cadreTransition) gsap.set(cadreTransition, { clearProps: "transform" });

        lancerOuvertureAccueil();
        initialiserSlider();
    });

} else if (document.querySelector(".page_artiste") || document.querySelector(".mixage_container")) {

    initialiserPageArtiste();

}

async function initialiserPageArtiste() {

    try {

        const transitionEnregistree = sessionStorage.getItem("transition_cd");

        if (transitionEnregistree) {

            sessionStorage.removeItem("transition_cd");
            const informationsTransition = JSON.parse(transitionEnregistree);

            if (informationsTransition.destination === window.location.href) {

                const transition = document.querySelector(".transition_cd");
                const image = document.querySelector(".transition_cd__image");
                const flottement = document.querySelector(".transition_cd__flottement");

                const tempsEcoule = Date.now() - informationsTransition.temps;
                const rotation = (informationsTransition.rotation + tempsEcoule * 0.09 + 360) % 360;

                image.src = informationsTransition.image;
                image.style.animationDelay = "-" + rotation / 90 + "s";
                flottement.style.animationDelay = "-" + (tempsEcoule % 2000) / 1000 + "s";

                bloquerScrollCd();
                transition.classList.add("transition_cd--modif");


            }

        }

    } catch (error) {
        console.log("Transition CD indisponible");
    }

    await new Promise(resolve => {
        requestAnimationFrame(() => requestAnimationFrame(resolve));
    });

    const svgs = document.querySelectorAll("svg.svg_wave1, svg.svg_wave2, svg.svg_wave3");
    const cheminSvg = Array.from(svgs, svg => Array.from(svg.querySelectorAll("path.wave")));
    const contenueSvg = cheminSvg.flat();

    const lineSettings = [
        {
            direction: 0.5,
            amplitude: 18,
            duration: 0.12,
            ease: "power2.out",
            bass: 5.0,
            mids: 0,
            highs: 0
        },
        {
            direction: -0.5,
            amplitude: 25,
            duration: 0.20,
            ease: "elastic.out(1, 0.5)",
            bass: 0,
            mids: 10,
            highs: 0
        },
        {
            direction: 0.5,
            amplitude: 20,
            duration: 0.28,
            ease: "power3.out",
            bass: 0,
            mids: 0,
            highs: 10
        },
        {
            direction: -0.5,
            amplitude: 25,
            duration: 0.15,
            ease: "back.out(2)",
            bass: 10,
            mids: 0,
            highs: 0
        },
        {
            direction: 0.5,
            amplitude: 15,
            duration: 0.32,
            ease: "elastic.out(1, 0.7)",
            bass: 5,
            mids: 5,
            highs: 5
        }
    ];

    const WAVE_AMPLITUDE = 15.5;
    const WAVE_SPEED = 2.2;
    const WAVE_FREQUENCY = 3.5;
    const WAVE_MIN_INTENSITY = 0;

    const lineAnimations = [];

    for (const [index, path] of contenueSvg.entries()) {

        const length = path.getTotalLength();
        const points = [];
        const parametres = parametresCrayon(path);
        const nombrePoints = parametres ? Math.max(70, Math.ceil(length / ESPACE_POINTS_CRAYON)) : 70;
        const demiTrait = Number(path.getAttribute("stroke-width") || 1.35) / 2;

        for (let i = 0; i <= nombrePoints; i++) {

            const distance = length * i / nombrePoints;
            const point = path.getPointAtLength(distance);

            const progress = i / nombrePoints;
            const envelope = Math.sin(progress * Math.PI);
            const waveShape = Math.sin(progress * Math.PI * 2 * WAVE_FREQUENCY);

            const pointCrayon = {
                x: point.x,
                y: point.y,
                envelope,
                waveShape
            };

            if (parametres) {

                Object.assign(pointCrayon, bordsCrayon(path, point, distance, length, demiTrait, parametres));

            }

            points.push(pointCrayon);

        }

        if (parametres) {

            const couleur = path.getAttribute("stroke") || "#CF1830";

            parametres.groupe.removeAttribute("filter");
            parametres.groupe.style.filter = "none";

            path.style.stroke = "none";
            path.style.fill = couleur;
            path.style.fillOpacity = "0.62";
            path.setAttribute("fill-rule", "evenodd");
            path.setAttribute("d", contourCrayon(points));

        }

        lineAnimations.push({
            path,
            traceInitial: path.getAttribute("d"),
            points,
            parametres,
            settings: lineSettings[index % lineSettings.length],
            bounce: { value: 0 },
            wave: { value: 0 }
        });

        await new Promise(resolve => requestAnimationFrame(resolve));

    }

    svgs.forEach(svg => {
        svg.classList.add("texture_prete");
    });

    gsap.registerPlugin(ScrollTrigger);

    const mediaArtiste = window.matchMedia("(min-width: 768px)");
    const videosEnCours = new Set();
    let transitionTerminee = !document.querySelector(".transition_cd--modif");
    let ambiance = null;

    function creerAmbiance() {

        const audio = new Audio();

        const page = window.location.pathname;

        if (page.includes("Drake.html")) {
            audio.src = "assets/audio/Passionfruit.mp3";
        }

        if (page.includes("BigThief.html")) {
            audio.src = "assets/audio/Paul.mp3";
        }

        if (page.includes("Kanye.html")) {
            audio.src = "assets/audio/GhostTown.mp3";
        }

        if (page.includes("DeMarco.html")) {
            audio.src = "assets/audio/MyKindWoman.mp3";
        }

        if (page.includes("Pumpkins.html")) {
            audio.src = "assets/audio/Pumpkins_1979.mp3";
        }

        if (page.includes("Biggi.html")) {
            audio.src = "assets/audio/Juicy.mp3";
        }

        if (page.includes("EmpireOfTheSun.html")) {
            audio.src = "assets/audio/WalkingDream.mp3";
        }

        audio.loop = true;

        const context = Tone.getContext().rawContext;

        const source = context.createMediaElementSource(audio);
        const analyser = context.createAnalyser();

        analyser.fftSize = 2048;
        analyser.smoothingTimeConstant = 0.75;

        const volumeAudio = context.createGain();

        source.connect(analyser);
        analyser.connect(volumeAudio);
        volumeAudio.connect(context.destination);

        const frequencyData = new Float32Array(analyser.frequencyBinCount);
        const binSize = context.sampleRate / analyser.fftSize;

        function getFrequencyLevel(minFreq, maxFreq) {

            const start = Math.floor(minFreq / binSize);
            const end = Math.min(Math.floor(maxFreq / binSize), frequencyData.length - 1);

            let total = 0;
            let count = 0;

            for (let i = start; i <= end; i++) {

                const db = frequencyData[i];
                const value = Math.max(0, Math.min(1, (db + 70) / 45));

                total += value;
                count++;

            }

            return count ? total / count : 0;
        }

        lineAnimations.forEach(line => {

            line.rebond = gsap.quickTo(line.bounce, "value", {
                duration: line.settings.duration,
                ease: line.settings.ease
            });

        });

        function createSmoothPath(points) {

            let d = `M ${points[0].x} ${points[0].y}`;

            for (let i = 0; i < points.length - 1; i++) {

                const p0 = points[Math.max(0, i - 1)];
                const p1 = points[i];
                const p2 = points[i + 1];
                const p3 = points[Math.min(points.length - 1, i + 2)];

                const cp1x = p1.x + (p2.x - p0.x) / 6;
                const cp1y = p1.y + (p2.y - p0.y) / 6;

                const cp2x = p2.x - (p3.x - p1.x) / 6;
                const cp2y = p2.y - (p3.y - p1.y) / 6;

                d += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${p2.x} ${p2.y}`;

            }

            return d;
        }

        let animationTime = 0;
        let smoothedBass = 0;
        let smoothedMids = 0;
        let smoothedHighs = 0;

        const svgVisibles = new Set();

        const observerVagues = new IntersectionObserver(function (entries) {

            entries.forEach(entry => {

                if (entry.isIntersecting) {
                    svgVisibles.add(entry.target);
                } else {
                    svgVisibles.delete(entry.target);
                }

            });

        });

        function animate() {

            if (!mediaArtiste.matches) return;

            const audioEnCours = !audio.paused && !audio.ended && context.state === "running";

            if (audioEnCours) {
                analyser.getFloatFrequencyData(frequencyData);
            }

            const bass = audioEnCours ? getFrequencyLevel(30, 150) : 0;
            const mids = audioEnCours ? getFrequencyLevel(150, 2000) : 0;
            const highs = audioEnCours ? getFrequencyLevel(2000, 10000) : 0;

            smoothedBass += (bass - smoothedBass) * 0.12;
            smoothedMids += (mids - smoothedMids) * 0.12;
            smoothedHighs += (highs - smoothedHighs) * 0.12;

            const globalIntensity = smoothedBass * 0.5 + smoothedMids * 0.3 + smoothedHighs * 0.2;

            animationTime += gsap.ticker.deltaRatio(60) / 60;

            lineAnimations.forEach(line => {

                if (!svgVisibles.has(line.path.ownerSVGElement)) return;

                const s = line.settings;

                const intensity = smoothedBass * s.bass + smoothedMids * s.mids + smoothedHighs * s.highs;

                const movement = intensity * s.amplitude * s.direction;

                line.rebond(movement);

                const waveValue = Math.sin(animationTime * WAVE_SPEED) * Math.max(WAVE_MIN_INTENSITY, globalIntensity) * WAVE_AMPLITUDE;

                line.wave.value = waveValue;

                const newPoints = line.points.map(point => {

                    const envelope = point.envelope;

                    const waveShape = point.waveShape;

                    const bounce = line.bounce.value * envelope;

                    const wave = line.wave.value * waveShape * envelope;

                    if (line.parametres) {

                        const mouvementY = bounce + wave;

                        return {
                            gaucheX: point.gaucheX,
                            gaucheY: point.gaucheY + mouvementY,
                            droiteX: point.droiteX,
                            droiteY: point.droiteY + mouvementY
                        };

                    }

                    return {
                        x: point.x,
                        y: point.y + bounce + wave
                    };

                });

                line.path.setAttribute("d", line.parametres ? contourCrayon(newPoints) : createSmoothPath(newPoints));

            });

        }

        gsap.to(volumeAudio.gain, {
            value: 0,

            scrollTrigger: {
                trigger: ".mixage",
                start: "top bottom",
                end: "top center",
                scrub: true
            }
        });

        function retirerRelance() {
            document.removeEventListener("click", relancerMusique);
            document.removeEventListener("keydown", relancerMusique);
        }

        function relancerMusique(event) {
            if (event.target.closest(".video_play, video")) return;
            if (event.type === "keydown" && (event.repeat || event.metaKey || event.ctrlKey || event.altKey)) return;

            jouer();
        }

        function jouer() {
            if (!mediaArtiste.matches || !audio.src || videosEnCours.size) return;

            retirerRelance();

            if (context.state !== "running") {
                document.addEventListener("click", relancerMusique);
                document.addEventListener("keydown", relancerMusique);
                context.resume().catch(error => console.log("Contexte audio indisponible :", error));
            }

            audio.play().then(() => {
                if (context.state === "running") retirerRelance();
            }).catch(error => {
                if (error.name === "NotAllowedError" && mediaArtiste.matches && !videosEnCours.size) {
                    document.addEventListener("click", relancerMusique);
                    document.addEventListener("keydown", relancerMusique);
                } else if (error.name !== "AbortError") {
                    console.log("Lecture audio impossible :", error);
                }
            });
        }

        function arreter() {
            audio.pause();
            retirerRelance();
            gsap.ticker.remove(animate);
            observerVagues.disconnect();
            svgVisibles.clear();

            lineAnimations.forEach(line => {
                line.rebond.tween.pause();
                line.bounce.value = 0;
                line.path.setAttribute("d", line.traceInitial);
            });
        }

        function activer() {
            svgs.forEach(svg => observerVagues.observe(svg));
            jouer();
        }

        return { audio, animate, jouer, activer, arreter };
    }

    function lancerVagues() {
        transitionTerminee = true;
        if (mediaArtiste.matches && ambiance) gsap.ticker.add(ambiance.animate);
    }

    function adapterAmbiance() {
        if (!mediaArtiste.matches) {
            if (ambiance) ambiance.arreter();
            return;
        }

        if (!ambiance) ambiance = creerAmbiance();
        ambiance.activer();
        if (transitionTerminee) lancerVagues();
    }

    window.addEventListener("pageshow", function (event) {
        if (event.persisted && mediaArtiste.matches && ambiance) ambiance.jouer();
    });

    window.addEventListener("pagehide", function () {
        if (ambiance) ambiance.audio.pause();
        videosEnCours.clear();
        document.querySelectorAll("video").forEach(video => video.pause());
    });

    document.querySelectorAll("video").forEach(video => {

        video.addEventListener("play", () => {
            if (video.autoplay && video.muted) return;
            if (video.paused || video.ended) return;

            videosEnCours.add(video);
            if (ambiance) ambiance.audio.pause();
        });

        function reprendreMusique() {
            if (!videosEnCours.delete(video)) return;
            if (ambiance && mediaArtiste.matches) ambiance.jouer();
        }

        video.addEventListener("pause", reprendreMusique);
        video.addEventListener("ended", reprendreMusique);

    });

    mediaArtiste.addEventListener("change", adapterAmbiance);
    adapterAmbiance();

    const mediaLigneOrdi = gsap.matchMedia();
    const lignesOrdi = new WeakMap();
    const POINTS_PAR_TRONCON = 64;

    function afficherLigneOrdi(ligne, progression) {

        const distance = Math.max(0, Math.min(1, progression)) * ligne.nombrePoints;

        ligne.troncons.forEach(troncon => {

            const total = troncon.points.length - 1;
            const visible = Math.max(0, Math.min(total, distance - troncon.debut));

            if (visible === troncon.visible) return;

            troncon.visible = visible;

            if (visible === 0) {

                troncon.path.style.visibility = "hidden";

            } else {

                troncon.path.style.visibility = "visible";

                if (visible === total) {

                    troncon.path.setAttribute("d", troncon.d);

                } else {

                    const index = Math.floor(visible);
                    const fraction = visible - index;
                    const points = troncon.points.slice(0, index + 1);
                    const depart = troncon.points[index];
                    const arrivee = troncon.points[index + 1];

                    if (fraction > 0) {

                        points.push({
                            gaucheX: depart.gaucheX + (arrivee.gaucheX - depart.gaucheX) * fraction,
                            gaucheY: depart.gaucheY + (arrivee.gaucheY - depart.gaucheY) * fraction,
                            droiteX: depart.droiteX + (arrivee.droiteX - depart.droiteX) * fraction,
                            droiteY: depart.droiteY + (arrivee.droiteY - depart.droiteY) * fraction
                        });

                    }

                    troncon.path.setAttribute("d", contourCrayon(points));

                }

            }

        });

    }

    function animerLigne(selecteur, fin) {

        document.querySelectorAll(selecteur).forEach(svg => {

            const path = svg.querySelector("path");

            if (!path) return;

            let ligne = lignesOrdi.get(path);

            if (!ligne) {

                const parametres = parametresCrayon(path);
                const longueur = path.getTotalLength();

                if (parametres && longueur) {

                    const nombrePoints = Math.ceil(longueur / ESPACE_POINTS_CRAYON);
                    const epaisseur = Number(path.getAttribute("stroke-width") || 1.4);
                    const couleur = path.getAttribute("stroke") || "#CF1830";
                    const opacite = path.getAttribute("stroke-opacity") || "0.62";
                    const points = [];
                    const troncons = [];

                    for (let i = 0; i <= nombrePoints; i++) {

                        const distance = longueur * i / nombrePoints;
                        const point = path.getPointAtLength(distance);

                        points.push(bordsCrayon(path, point, distance, longueur, epaisseur / 2, parametres));

                    }

                    parametres.groupe.removeAttribute("filter");
                    parametres.groupe.style.filter = "none";

                    for (let debut = 0; debut < nombrePoints; debut += POINTS_PAR_TRONCON) {

                        const pointsTroncon = points.slice(debut, debut + POINTS_PAR_TRONCON + 1);
                        const trace = debut === 0 ? path : document.createElementNS("http://www.w3.org/2000/svg", "path");
                        const d = contourCrayon(pointsTroncon);

                        trace.setAttribute("d", d);
                        trace.style.stroke = "none";
                        trace.style.fill = couleur;
                        trace.style.fillOpacity = opacite;
                        trace.style.visibility = "hidden";
                        trace.setAttribute("fill-rule", "evenodd");

                        if (debut !== 0) path.parentNode.appendChild(trace);

                        troncons.push({ path: trace, points: pointsTroncon, debut, d, visible: 0 });

                    }

                    ligne = { troncons, nombrePoints };
                    lignesOrdi.set(path, ligne);

                }

            }

            if (ligne) {

                const progression = { value: 0 };

                afficherLigneOrdi(ligne, 0);

                gsap.to(progression, {
                    value: 1,
                    ease: "none",
                    onUpdate: function () {
                        afficherLigneOrdi(ligne, progression.value);
                    },
                    scrollTrigger: {
                        trigger: svg,
                        start: "top top",
                        end: fin,
                        scrub: 0.3
                    }
                });

            } else {

                const longueurTrait = Number(path.getAttribute("pathLength")) || path.getTotalLength();

                if (!longueurTrait) return;

                gsap.set(path, {
                    strokeDasharray: longueurTrait,
                    strokeDashoffset: longueurTrait
                });

                gsap.to(path, {
                    strokeDashoffset: 0,
                    ease: "none",
                    scrollTrigger: {
                        trigger: svg,
                        start: "top top",
                        end: fin,
                        scrub: 0.3
                    }
                });

            }

            svg.classList.add("texture_prete");

        });

    }

    mediaLigneOrdi.add("(min-width: 1200px)", function () {

        animerLigne(".ligne_direction_Ordi", "bottom -10%");

    });

    mediaLigneOrdi.add("(max-width: 1199.98px)", function () {

        animerLigne(".ligne_direction", "bottom 70%");

    });

    const transitionCd = document.querySelector(".transition_cd");

    window.addEventListener("pageshow", function (event) {
        if (!event.persisted) return;

        if (transitionCd && transitionCd.classList.contains("transition_cd--modif")) {
            gsap.killTweensOf(transitionCd);
            transitionCd.classList.remove("transition_cd--modif");
            transitionCd.style.display = "none";
            reactiverScrollCd();
            lancerVagues();
        }

        requestAnimationFrame(() => ScrollTrigger.refresh());
    });

    let chargementMixage = Promise.resolve([]);

    gsap.set(".ligne_direction2", { strokeDasharray: "8777", strokeDashoffset: "8777"});
    gsap.to(".ligne_direction2", {
        strokeDashoffset: "0",
        ease:"none",
        scrollTrigger: {
            trigger: ".ligne_direction2",
            start: "top top",
            end:"bottom 85%",
            scrub: true,
        }
    });

    gsap.set(".ligne_direction_Drake", { strokeDasharray: "8777", strokeDashoffset: "8777"});
    gsap.to(".ligne_direction_Drake", {
        strokeDashoffset: "0",
        ease:"none",
        scrollTrigger: {
            trigger: ".ligne_direction_Drake",
            start: "top top",
            end:"bottom 75%",
            scrub: true,
        }
    });

    gsap.set(".ligne_direction4", { strokeDasharray: "8777", strokeDashoffset: "8777"});
    gsap.to(".ligne_direction4", {
        strokeDashoffset: "0",
        ease:"none",
        scrollTrigger: {
            trigger: ".ligne_direction4",
            start: "top top",
            end:"bottom 85%",
            scrub: true,
        }
    });

    gsap.set(".ligne_direction3", { strokeDasharray: "8777", strokeDashoffset: "8777"});
    gsap.to(".ligne_direction3", {
        strokeDashoffset: "0",
        ease:"none",
        scrollTrigger: {
            trigger: ".ligne_direction3",
            start: "top top",
            end:"bottom 85%",
            scrub: true,
        }
    });

    gsap.set(".ligne_direction5", { strokeDasharray: "8777", strokeDashoffset: "8777"});
    gsap.to(".ligne_direction5", {
        strokeDashoffset: "0",
        ease:"none",
        scrollTrigger: {
            trigger: ".ligne_direction5",
            start: "top top",
            end:"bottom 70%",
            scrub: true,
        }
    });

    gsap.set(".ligne_direction6", { strokeDasharray: "8777", strokeDashoffset: "8777"});

    gsap.to(".ligne_direction6", {
        strokeDashoffset: "0",
        ease:"none",
        scrollTrigger: {
            trigger: ".ligne_direction6",
            start: "top top",
            end:"bottom bottom",
            scrub: true,
        }
    });

    const videoDrake = document.querySelector(".video_Drake .video__el");
    const boutonVideo = document.querySelector(".video_Drake .video_play");

    if (videoDrake && boutonVideo) {

        boutonVideo.addEventListener("click", function () {

            videoDrake.controls = true;
            videoDrake.play();
            videoDrake.style.borderRadius = "10%";
            boutonVideo.style.display = "none";

        });

        videoDrake.addEventListener("pause", function () {

            boutonVideo.style.display = "flex";
            videoDrake.style.borderRadius = "50%";

        });

        boutonVideo.addEventListener("mouseenter", function () {

            videoDrake.style.borderRadius = "10%";

        });

        boutonVideo.addEventListener("mouseleave", function () {

            if (videoDrake.paused) {
                videoDrake.style.borderRadius = "50%";
            }

        });

    }








    const introMixageFond = document.querySelector("#intro_mixage_fond");
    const sectionMixage = document.querySelector(".mixage_container");
    const passerMixage = document.querySelector("#passer_mixage");
    const commencerMixage = document.querySelector("#commencer_mixage");
    const ouvrirMixage = document.querySelector("#btn_commencer_mixage");

    if (introMixageFond && sectionMixage && ouvrirMixage && passerMixage && commencerMixage) {

        let ancienOverflow = "";

        sectionMixage.inert = true;

        gsap.to(".mixage_commencer", {opacity: 1, duration: 0.6});

        ouvrirMixage.addEventListener("click", function () {

            ancienOverflow = document.body.style.overflow;
            ouvrirMixage.disabled = true;
            introMixageFond.style.display = "flex";
            document.body.style.overflow = "hidden";
            passerMixage.focus({preventScroll: true});

            gsap.to(".mixage_commencer", {opacity: 0, duration: 0.6, overwrite: "auto"});
            gsap.to(".intro_mixage_fond", {opacity: 1, duration: 0.5, overwrite: "auto"});
            gsap.fromTo(".intro_mixage__etape", {opacity: 0}, {opacity: 1, duration: 0.6, stagger: 0.3, delay: 0.2, overwrite: true});

        });

        function fermerMixage(activerMixage) {

            if (passerMixage.disabled) return;

            passerMixage.disabled = true;
            commencerMixage.disabled = true;

            gsap.to(".intro_mixage_fond", {
                opacity: 0,
                duration: 0.4,
                overwrite: "auto",

                onComplete: function () {

                    introMixageFond.style.display = "none";
                    document.body.style.overflow = ancienOverflow;

                    if (activerMixage === false) {

                        passerMixage.disabled = false;
                        commencerMixage.disabled = false;
                        ouvrirMixage.disabled = false;

                        gsap.to(".mixage_commencer", {opacity: 1, duration: 0.6, overwrite: "auto"});
                        ouvrirMixage.focus({preventScroll: true});

                        return;
                    }

                    ouvrirMixage.style.display = "none";

                    gsap.to(".mixage_container", {
                        filter: "blur(0px)",
                        duration: 0.6,

                        onComplete: function () {

                            sectionMixage.style.pointerEvents = "auto";
                            sectionMixage.inert = false;

                        }
                    });

                }
            });

        }

        passerMixage.addEventListener("click", function () {
            fermerMixage(false);
        });

        commencerMixage.addEventListener("click", function () {
            fermerMixage(true);
        });

    }

    if (document.querySelector(".mixage_container")) {

        const audioDir = document.querySelector('.mixage_container').dataset.audioDir

        const tracks = {
            drums: WaveSurfer.create({
                container: '#waveform-drums',
                height: 100,
                waveColor: '#b8f36b',
                progressColor: '#b8f36b',
                cursorColor: '#cf1830'
            }),

            bass: WaveSurfer.create({
                container: '#waveform-bass',
                height: 100,
                waveColor: '#68c9ed',
                progressColor: '#68c9ed',
                cursorColor: '#cf1830'
            }),

            synthe: WaveSurfer.create({
                container: '#waveform-synthe',
                height: 100,
                waveColor: '#edaa68',
                progressColor: '#edaa68',
                cursorColor: '#cf1830'
            }),

            vocals: WaveSurfer.create({
                container: '#waveform-vocals',
                height: 100,
                waveColor: '#d68af3',
                progressColor: '#d68af3',
                cursorColor: '#cf1830'
            })
        }

        const contexteMixage = new AudioContext()
        const pistes = {}
        const boutonPlay = document.querySelector('#play-all')
        const boutonPause = document.querySelector('#pause-all')
        const boutonStop = document.querySelector('#stop-all')
        const boutonRassembler = document.querySelector('#align-all')
        const anciennesSources = new Set()
        let lectureEnCours = false
        let demandeLecture = 0
        let animationMixage = 0

        boutonPlay.disabled = true
        boutonRassembler.disabled = true

        async function chargerPiste(nom, onde) {
            const volume = contexteMixage.createGain()
            volume.connect(contexteMixage.destination)
            const piste = { onde, volume, buffer: null, source: null, position: 0, depart: 0 }
            pistes[nom] = piste

            const reponse = await fetch(`${audioDir}/${nom}.mp3`)
            if (!reponse.ok) throw new Error(`Piste ${nom} indisponible (${reponse.status})`)

            const donnees = await reponse.arrayBuffer()
            const buffer = await contexteMixage.decodeAudioData(donnees)
            piste.buffer = buffer

            const canal = buffer.getChannelData(0)
            const pas = Math.ceil(canal.length / 16000)
            const dessin = new Float32Array(Math.ceil(canal.length / pas))

            for (let i = 0; i < canal.length; i++) {
                const index = Math.floor(i / pas)
                if (Math.abs(canal[i]) > Math.abs(dessin[index])) dessin[index] = canal[i]
            }

            await onde.load('', [dessin], buffer.duration)

            onde.on('interaction', seconde => {
                if (lectureEnCours) {
                    programmerPiste(piste, seconde, contexteMixage.currentTime)
                } else {
                    piste.position = seconde
                }
            })
        }

        chargementMixage = Promise.allSettled(
            Object.entries(tracks).map(([nom, onde]) => chargerPiste(nom, onde))
        )

        chargementMixage.then(resultats => {
            if (resultats.some(resultat => resultat.status === 'rejected')) {
                boutonPlay.textContent = 'Piste indisponible'
                console.error('Chargement du mixage impossible', resultats)
                return
            }

            boutonPlay.disabled = false
            boutonRassembler.disabled = false
        })

        const toutesLesPistes = Object.values(pistes)

        function lirePosition(piste, instant) {
            if (!piste.source) return piste.position

            const ecoule = Math.max(0, instant - piste.depart)
            return Math.min(piste.buffer.duration, piste.position + ecoule)
        }

        function couperSource(piste, instant) {
            if (!piste.source) return

            const source = piste.source
            if (instant > contexteMixage.currentTime) {
                anciennesSources.add(source)
                source.onended = () => anciennesSources.delete(source)
            } else {
                source.onended = null
            }
            source.stop(instant)
            piste.source = null
        }

        function programmerPiste(piste, position, depart) {
            couperSource(piste, depart)
            piste.position = position
            piste.depart = depart

            if (position >= piste.buffer.duration) return

            const source = contexteMixage.createBufferSource()
            source.buffer = piste.buffer
            source.connect(piste.volume)
            piste.source = source

            source.onended = () => {
                if (piste.source !== source) return

                piste.source = null
                piste.position = piste.buffer.duration
                if (toutesLesPistes.every(p => !p.source)) arreterMixage()
            }

            source.start(depart, position)
        }

        function afficherPositions() {
            const instant = contexteMixage.currentTime
            toutesLesPistes.forEach(piste => {
                if (piste.buffer) piste.onde.setTime(lirePosition(piste, instant))
            })
        }

        function suivreMixage() {
            afficherPositions()
            animationMixage = requestAnimationFrame(suivreMixage)
        }

        function lancerEnsemble() {
            const depart = contexteMixage.currentTime + 0.06
            toutesLesPistes.forEach(piste => programmerPiste(piste, piste.position, depart))
        }

        boutonPlay.addEventListener('click', async () => {
            if (boutonPlay.disabled || lectureEnCours) return

            const demande = ++demandeLecture

            try {
                await contexteMixage.resume()
                if (demande !== demandeLecture) return

                if (toutesLesPistes.every(piste => piste.position >= piste.buffer.duration)) {
                    toutesLesPistes.forEach(piste => piste.position = 0)
                }

                lancerEnsemble()
                lectureEnCours = true
                suivreMixage()
                boutonPlay.classList.add('active2')
                boutonPause.classList.remove('active2')
            } catch (error) {
                arreterMixage()
                console.error('Lecture du mixage impossible', error)
            }
        })

        function pauseMixage() {
            demandeLecture++
            if (!lectureEnCours) return

            lectureEnCours = false
            cancelAnimationFrame(animationMixage)
            const instant = contexteMixage.currentTime
            anciennesSources.forEach(source => source.stop(instant))
            anciennesSources.clear()

            toutesLesPistes.forEach(piste => {
                piste.position = lirePosition(piste, instant)
                couperSource(piste, instant)
            })

            afficherPositions()
            boutonPause.classList.add('active2')
            boutonPlay.classList.remove('active2')
        }

        function arreterMixage() {
            pauseMixage()
            toutesLesPistes.forEach(piste => piste.position = 0)
            afficherPositions()
            boutonPlay.classList.remove('active2')
            boutonPause.classList.remove('active2')
        }

        boutonPause.addEventListener('click', pauseMixage)
        boutonStop.addEventListener('click', arreterMixage)
        window.addEventListener('pagehide', pauseMixage)

        boutonRassembler.addEventListener('click', () => {
            if (boutonRassembler.disabled) return

            const instant = contexteMixage.currentTime
            const depart = lectureEnCours ? instant + 0.06 : instant
            const actives = toutesLesPistes.filter(piste => lirePosition(piste, instant) < piste.buffer.duration)
            if (!actives.length) return

            const position = Math.min(...actives.map(piste => lirePosition(piste, depart)))

            toutesLesPistes.forEach(piste => {
                const cible = Math.min(position, piste.buffer.duration)

                if (!lectureEnCours) {
                    piste.position = cible
                } else if (Math.abs(lirePosition(piste, depart) - cible) > 0.5 / contexteMixage.sampleRate) {
                    programmerPiste(piste, cible, depart)
                }
            })

            afficherPositions()
        })

        let soloTrack = null

        const muteState = { drums: false, bass: false, synthe: false, vocals: false }
        const volumes = { drums: 1, bass: 1, synthe: 1, vocals: 1 }

        function updateMix() {
            Object.keys(tracks).forEach(name => {
                const piste = document.querySelector(`#waveform-${name}`).closest('.track')
                let finalVolume = volumes[name]

                piste.classList.remove('muted', 'dimmed')
                piste.style.opacity = '1'
                piste.style.filter = 'none'

                Array.from(piste.children).forEach(element => {
                    element.style.filter = 'none'
                })

                if (soloTrack && name !== soloTrack) {
                    finalVolume = 0
                    piste.classList.add('dimmed')
                    piste.style.filter = 'blur(5px)'
                }

                if (muteState[name]) {
                    finalVolume = 0
                    piste.classList.add('muted')
                    piste.style.filter = 'none'

                    Array.from(piste.children).forEach(element => {
                        if (element.tagName !== 'BUTTON') {
                            element.style.filter = 'blur(5px)'
                        }
                    })
                }

                pistes[name].volume.gain.setTargetAtTime(finalVolume, contexteMixage.currentTime, 0.005)
            })
        }

        document.querySelectorAll('.mute-btn').forEach(btn => {
            btn.addEventListener('click', () => {

                const trackName = btn.dataset.track

                if (soloTrack === trackName) {
                    soloTrack = null
                    document.querySelector(`.solo-btn[data-track="${trackName}"]`).classList.remove('active')
                }

                muteState[trackName] = !muteState[trackName]
                btn.classList.toggle('active', muteState[trackName])

                updateMix()
            })
        })

        document.querySelectorAll('.solo-btn').forEach(btn => {
            btn.addEventListener('click', () => {

                const trackName = btn.dataset.track
                soloTrack = soloTrack === trackName ? null : trackName
                document.querySelectorAll('.solo-btn').forEach(button => button.classList.remove('active'))

                if (soloTrack) {
                    muteState[trackName] = false
                    document.querySelector(`.mute-btn[data-track="${trackName}"]`).classList.remove('active')
                    btn.classList.add('active')
                }

                updateMix()
            })
        })

        document.querySelectorAll('.volume-slider').forEach(slider => {
            slider.addEventListener('input', () => {
                const trackName = slider.dataset.track
                const volume = parseFloat(slider.value)

                volumes[trackName] = volume

                const valueLabel = slider.parentElement.querySelector('.volume-value')

                if (valueLabel) {
                    valueLabel.textContent = `${Math.round(volume * 100)}%`
                }

                updateMix()
            })
        })

        updateMix()

        ScrollTrigger.create({
            trigger: ".mixage",
            start: "top bottom",
            end: "bottom top",

            onLeave: pauseMixage,
            onLeaveBack: pauseMixage

        });

    }


    if (transitionCd && transitionCd.classList.contains("transition_cd--modif")) {

        async function terminerTransitionCd() {

            document.querySelectorAll('img[loading="lazy"]').forEach(image => {
                image.loading = "eager";
            });

            if (document.readyState !== "complete") {
                await new Promise(resolve => {
                    window.addEventListener("load", resolve, { once: true });
                });
            }

            const chargementImages = Array.from(document.images)
                .filter(image => image.currentSrc || image.getAttribute("src"))
                .map(image => image.decode());

            const resultats = await Promise.allSettled([
                document.fonts.ready,
                ...chargementImages
            ]);

            const pistesChargees = await chargementMixage;

            [...resultats, ...pistesChargees].forEach(resultat => {
                if (resultat.status === "rejected") {
                    console.log("Ressource indisponible :", resultat.reason);
                }
            });

            ScrollTrigger.refresh();

            await new Promise(resolve => {
                requestAnimationFrame(() => requestAnimationFrame(resolve));
            });

            if (!transitionCd.classList.contains("transition_cd--modif")) return;

            gsap.to(transitionCd, {
                delay: 0,
                duration: 1,
                y:"-100%",
                ease: "power2.in",
                onStart: function () {
                    lancerVagues();
                },
                onComplete: function () {
                    transitionCd.classList.remove("transition_cd--modif");
                    transitionCd.style.display = "none";
                    reactiverScrollCd();
                }
            });

        }

        await terminerTransitionCd();

    }


}
