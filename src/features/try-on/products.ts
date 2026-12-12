import frame0 from "@/assets/frame-0.webp.asset.json";
import frame1 from "@/assets/frame-1.webp.asset.json";
import frame2 from "@/assets/frame-2.webp.asset.json";
import frame3 from "@/assets/frame-3.webp.asset.json";
import frame4 from "@/assets/frame-4.webp.asset.json";
import frame5 from "@/assets/frame-5.webp.asset.json";
import overlay0 from "@/assets/front-overlay-0.png.asset.json";
import overlay1 from "@/assets/front-overlay-1.png.asset.json";
import overlay2 from "@/assets/front-overlay-2.png.asset.json";
import overlay3 from "@/assets/front-overlay-3.png.asset.json";
import overlay4 from "@/assets/front-overlay-4.png.asset.json";
import overlay5 from "@/assets/front-overlay-5.png.asset.json";
export type Product = {
  id: string;
  name: string;
  category: "Ópticos" | "De sol";
  shape: string;
  material: string;
  color: string;
  swatch: string;
  image: string;
  overlay: string;
  tag?: string;
};
export const products: Product[] = [
  {
    id: "nova",
    name: "Nova",
    category: "Ópticos",
    shape: "Rectangular",
    material: "Acetato",
    color: "Negro",
    swatch: "ink",
    image: frame0.url,
    overlay: overlay0.url,
    tag: "Más elegido",
  },
  {
    id: "aura",
    name: "Aura",
    category: "Ópticos",
    shape: "Redondo",
    material: "Metal",
    color: "Dorado",
    swatch: "gold",
    image: frame1.url,
    overlay: overlay1.url,
  },
  {
    id: "luna",
    name: "Luna",
    category: "Ópticos",
    shape: "Cuadrado",
    material: "Acetato",
    color: "Champagne",
    swatch: "champagne",
    image: frame2.url,
    overlay: overlay2.url,
    tag: "Nuevo",
  },
  {
    id: "alma",
    name: "Alma",
    category: "Ópticos",
    shape: "Cat eye",
    material: "Acetato",
    color: "Carey",
    swatch: "tortoise",
    image: frame3.url,
    overlay: overlay3.url,
  },
  {
    id: "rio",
    name: "Río",
    category: "De sol",
    shape: "Rectangular",
    material: "Acetato",
    color: "Negro",
    swatch: "ink",
    image: frame4.url,
    overlay: overlay4.url,
  },
  {
    id: "solar",
    name: "Solar",
    category: "De sol",
    shape: "Aviador",
    material: "Metal",
    color: "Dorado",
    swatch: "gold",
    image: frame5.url,
    overlay: overlay5.url,
  },
];
export function filterProducts(
  category: string,
  query: string,
  shape: string,
  favoritesOnly: boolean,
  favorites: string[],
  catalog: Product[] = products,
) {
  return catalog.filter(
    (p) =>
      (category === "Todos" || p.category === category) &&
      (shape === "Todas" || p.shape === shape) &&
      (!favoritesOnly || favorites.includes(p.id)) &&
      `${p.name} ${p.material} ${p.color} ${p.shape}`
        .toLocaleLowerCase("es")
        .includes(query.toLocaleLowerCase("es")),
  );
}
