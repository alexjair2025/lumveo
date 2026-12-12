import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Check,
  Glasses,
  Heart,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { products, filterProducts } from "@/features/try-on/products";
import type { Product } from "@/features/try-on/products";
import { TryOn } from "@/features/try-on/try-on";
import { apiJson } from "@/lib/catalog-api";
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "LUMVEO El Salvador · Encuentra tu próxima mirada" },
      {
        name: "description",
        content:
          "Explora monturas y pruébatelas con tu cámara o una foto. Tu nueva mirada empieza en LUMVEO El Salvador.",
      },
      { property: "og:title", content: "LUMVEO El Salvador · Tu espejo virtual" },
      {
        property: "og:description",
        content: "Descubre tu estilo y prueba monturas en tu rostro, sin salir de casa.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});
function Index() {
  const [catalog, setCatalog] = useState(products),
    [catalogError, setCatalogError] = useState("");
  const [category, setCategory] = useState("Todos"),
    [query, setQuery] = useState(""),
    [shape, setShape] = useState("Todas"),
    [filters, setFilters] = useState(false),
    [favorites, setFavorites] = useState<string[]>([]),
    [favoritesOnly, setFavoritesOnly] = useState(false),
    [selected, setSelected] = useState(products[0]),
    [sort, setSort] = useState("featured");
  const mirrorRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let active = true;
    apiJson<Product[]>("products")
      .then((items) => {
        if (active) setCatalog([...products, ...items]);
      })
      .catch((error: unknown) => {
        if (active) {
          setCatalogError(
            error instanceof Error ? error.message : "No se pudieron cargar los modelos locales.",
          );
        }
      });
    return () => {
      active = false;
    };
  }, []);
  const visible = filterProducts(category, query, shape, favoritesOnly, favorites, catalog);
  if (sort === "name") visible.sort((a, b) => a.name.localeCompare(b.name, "es"));
  function toggleFavorite(id: string) {
    setFavorites((old) => (old.includes(id) ? old.filter((x) => x !== id) : [...old, id]));
  }
  if (!selected) return null;
  return (
    <div className="optical-workspace">
      <header className="app-header">
        <div className="brand">
          <Glasses strokeWidth={1.7} />
          <span>
            LUMVEO <span>El Salvador</span>
          </span>
        </div>
        <nav className="header-nav" aria-label="Navegación principal">
          <Button
            variant="ghost"
            className={!favoritesOnly ? "nav-active" : ""}
            onClick={() => setFavoritesOnly(false)}
          >
            Colección
          </Button>
          <Button variant="ghost" onClick={() => mirrorRef.current?.focus({ preventScroll: true })}>
            Probador virtual <Sparkles className="text-primary" />
          </Button>
        </nav>
        <div className="header-tools">
          <span className="collection-label">Una nueva forma de verte</span>
          <Button
            variant="ghost"
            onClick={() => setFavoritesOnly(!favoritesOnly)}
            aria-pressed={favoritesOnly}
          >
            <Heart /> <span className="hidden sm:inline">Mis favoritos</span>
            <span className="favorite-count">{favorites.length}</span>
          </Button>
        </div>
      </header>
      <main className="workspace">
        <section className="catalog-section">
          <div className="intro">
            <span className="eyebrow">TU ESTILO, TU MIRADA</span>
            <h1>
              Encuentra tu próxima <em>mirada.</em>
            </h1>
            <p>Explora la colección. Pruébatela. Elige lo que va contigo.</p>
          </div>
          <div className="catalog-controls">
            <div className="category-row">
              <div className="category-tabs" role="group" aria-label="Tipo de lentes">
                {["Todos", "Ópticos", "De sol"].map((c) => (
                  <Button
                    key={c}
                    variant="ghost"
                    size="sm"
                    aria-pressed={category === c}
                    className={category === c ? "tab-active" : ""}
                    onClick={() => setCategory(c)}
                  >
                    {c}
                  </Button>
                ))}
              </div>
              <Button
                variant="ghost"
                size="sm"
                className="filter-toggle"
                aria-expanded={filters}
                onClick={() => setFilters(!filters)}
              >
                <SlidersHorizontal />
                Filtros
              </Button>
            </div>
            <div className="search-row">
              <label className="search-field">
                <Search />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Busca tu montura ideal"
                  aria-label="Buscar monturas"
                />
              </label>
              <select
                className="sort-select"
                aria-label="Ordenar colección"
                value={sort}
                onChange={(e) => setSort(e.target.value)}
              >
                <option value="featured">Ordenar: destacados</option>
                <option value="name">Nombre: A–Z</option>
              </select>
            </div>
            {filters && (
              <div className="filters">
                <select
                  aria-label="Forma de la montura"
                  value={shape}
                  onChange={(e) => setShape(e.target.value)}
                >
                  {["Todas", "Rectangular", "Redondo", "Cuadrado", "Cat eye", "Aviador"].map(
                    (s) => (
                      <option key={s} value={s}>
                        {s === "Todas" ? "Todas las formas" : s}
                      </option>
                    ),
                  )}
                </select>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setShape("Todas");
                    setQuery("");
                    setCategory("Todos");
                    setFavoritesOnly(false);
                  }}
                >
                  Limpiar filtros
                </Button>
              </div>
            )}
          </div>
          <div className="result-count">
            <span>
              {favoritesOnly ? "Tus favoritos · " : ""}
              {visible.length} monturas
              {favoritesOnly && (
                <Button variant="link" size="sm" onClick={() => setFavoritesOnly(false)}>
                  Ver todas
                </Button>
              )}
            </span>
            <span>
              <Glasses />
              Disponibles para prueba virtual
            </span>
          </div>
          {catalogError && (
            <p className="text-sm text-destructive" role="status">
              No se pudieron cargar los modelos guardados en XAMPP: {catalogError}
            </p>
          )}
          <div className="catalog-scroll" tabIndex={0} aria-label="Lista de monturas">
            <div className="product-grid">
              {visible.map((p) => (
                <article
                  key={p.id}
                  className={`product-card ${selected.id === p.id ? "is-selected" : ""}`}
                >
                  <div className="product-visual">
                    <img
                      src={p.image}
                      alt={`Montura ${p.name} ${p.color.toLowerCase()}`}
                      loading="eager"
                    />
                    {p.tag && (
                      <span className={`product-tag ${p.tag === "Nuevo" ? "new" : ""}`}>
                        {p.tag}
                      </span>
                    )}
                    <Button
                      variant="ghost"
                      size="icon"
                      className={`heart-button ${favorites.includes(p.id) ? "saved" : ""}`}
                      title={
                        favorites.includes(p.id) ? "Quitar de favoritos" : "Guardar en favoritos"
                      }
                      aria-label={`${favorites.includes(p.id) ? "Quitar" : "Guardar"} ${p.name} en favoritos`}
                      aria-pressed={favorites.includes(p.id)}
                      onClick={() => toggleFavorite(p.id)}
                    >
                      <Heart size={17} />
                    </Button>
                  </div>
                  <div className="product-info">
                    <div className="product-title-row">
                      <h3>{p.name}</h3>
                      <span className={`color-dot swatch-${p.swatch}`} title={p.color} />
                    </div>
                    <p>
                      {p.shape} · {p.material}
                    </p>
                    <div className="product-footer">
                      <span>{p.category}</span>
                      <Button
                        variant={selected.id === p.id ? "secondary" : "outline"}
                        className="try-button"
                        aria-label={`Probar ${p.name}`}
                        onClick={() => {
                          setSelected(p);
                        }}
                      >
                        {selected.id === p.id ? <Check /> : <Glasses />}
                        {selected.id === p.id ? "Probando" : "Probar montura"}
                        {selected.id !== p.id && <ArrowRight />}
                      </Button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
            {visible.length === 0 && (
              <div className="empty-results">
                No encontramos monturas con esta selección.
                <br />
                <Button
                  variant="link"
                  onClick={() => {
                    setCategory("Todos");
                    setQuery("");
                    setShape("Todas");
                    setFavoritesOnly(false);
                  }}
                >
                  Ver toda la colección
                </Button>
              </div>
            )}
            <p className="catalog-note">
              <Sparkles />
              Colección de muestra y modelos del catálogo local.
            </p>
          </div>
        </section>
        <div ref={mirrorRef} className="tryon-dock" tabIndex={-1} aria-label="Probador virtual">
          <TryOn product={selected} />
        </div>
      </main>
      <footer className="app-footer">
        <span className="footer-mark">LUMVEO El Salvador © 2026</span>
        <a href="/admin" className="text-sm text-muted-foreground hover:text-foreground">
          Administrar catálogo
        </a>
        <span>
          <ShieldCheck />
          Tu privacidad siempre va primero.
        </span>
        <span>Una mirada diferente. Muy tú.</span>
      </footer>
    </div>
  );
}
