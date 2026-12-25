"use strict";
/* Signature SYNESIS : le logo s'assemble une fois par visite (1,3 s), puis le fichier officiel reste seul.
   Le logo officiel est dans la page dès le départ : sans JavaScript ou avec « moins de mouvement », il est simplement affiché. */
(() => {
  const cadre = document.querySelector("[data-assemblage]");
  if (!cadre || !Element.prototype.animate || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  try { if (sessionStorage.getItem("synesis-assemble")) return; } catch { return; }
  const officiel = cadre.querySelector("img"), base = cadre.dataset.assemblage, entree = "cubic-bezier(.16,1,.3,1)";
  // [calque, départ, durée, délai] : les structures s'emboîtent, le rouge verrouille, les barres cyan relient
  const plan = [
    ["haut", { transform: "translate(-16%,-13%)", opacity: 0 }, 620, 0],
    ["bas", { transform: "translate(16%,13%)", opacity: 0 }, 620, 0],
    ["rouge", { transform: "translate(9%,-7%)", opacity: 0 }, 360, 480],
    ["barres", { clipPath: "inset(0 0 100% 0)", transform: "translateY(-7%)" }, 520, 760]];
  const calques = plan.map(([nom]) => { const i = new Image(); i.className = "calque"; i.alt = ""; i.src = `${base}assemblage-${nom}.webp`; return i; });
  Promise.race([Promise.all(calques.map((i) => i.decode())), new Promise((_, non) => setTimeout(non, 1200))]).then(() => {
    if (cadre.offsetParent === null) return;
    try { sessionStorage.setItem("synesis-assemble", "1"); } catch { /* navigation privée */ }
    cadre.append(...calques); officiel.style.opacity = "0";
    const fins = calques.map((i, k) => { const [nom, depart, duration, delay] = plan[k];
      const fin = nom === "barres" ? { clipPath: "inset(0 0 0% 0)", transform: "none" } : { transform: "none", opacity: 1 };
      return i.animate([depart, fin], { duration, delay, easing: entree, fill: "both" }).finished; });
    return Promise.all(fins);
  }).catch(() => {}).finally(() => { officiel.style.opacity = ""; calques.forEach((i) => i.remove()); });
})();
