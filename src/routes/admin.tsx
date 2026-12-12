import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ArrowLeft, Glasses, Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Product } from "@/features/try-on/products";
import { apiJson } from "@/lib/catalog-api";

export const Route = createFileRoute("/admin")({
  head: () => ({ meta: [{ title: "Administrar catálogo · LUMVEO" }] }),
  component: Admin,
});

type AdminSession = {
  authenticated: boolean;
  needsSetup: boolean;
  username?: string;
  csrfToken?: string;
};

type ProductForm = {
  name: string;
  category: "Ópticos" | "De sol";
  shape: string;
  material: string;
  color: string;
  swatch: string;
  tag: string;
};

const emptyForm: ProductForm = {
  name: "",
  category: "Ópticos",
  shape: "",
  material: "",
  color: "",
  swatch: "ink",
  tag: "",
};

function Admin() {
  const [mode, setMode] = useState<"loading" | "setup" | "login" | "ready" | "error">("loading");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [csrfToken, setCsrfToken] = useState("");
  const [products, setProducts] = useState<Product[]>([]);
  const [editing, setEditing] = useState<Product | null>(null);
  const [form, setForm] = useState<ProductForm>(emptyForm);
  const [image, setImage] = useState<File | null>(null);
  const [overlay, setOverlay] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  async function loadProducts(token: string) {
    const items = await apiJson<Product[]>("admin-products", {
      headers: { "X-CSRF-Token": token },
    });
    setProducts(items);
  }

  useEffect(() => {
    let active = true;
    apiJson<AdminSession>("session")
      .then(async (session) => {
        if (!active) return;
        if (session.authenticated && session.csrfToken) {
          setCsrfToken(session.csrfToken);
          await loadProducts(session.csrfToken);
          if (active) setMode("ready");
        } else {
          setMode(session.needsSetup ? "setup" : "login");
        }
      })
      .catch((reason: unknown) => {
        if (active) {
          setError(reason instanceof Error ? reason.message : "No se pudo conectar con XAMPP.");
          setMode("error");
        }
      });
    return () => {
      active = false;
    };
  }, []);

  async function authenticate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const session = await apiJson<AdminSession>(mode === "setup" ? "setup" : "login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      if (!session.csrfToken) throw new Error("No se pudo iniciar una sesión segura.");
      setCsrfToken(session.csrfToken);
      setPassword("");
      await loadProducts(session.csrfToken);
      setMode("ready");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "No se pudo iniciar sesión.");
    } finally {
      setBusy(false);
    }
  }

  function startEditing(product: Product) {
    setEditing(product);
    setForm({
      name: product.name,
      category: product.category,
      shape: product.shape,
      material: product.material,
      color: product.color,
      swatch: product.swatch,
      tag: product.tag || "",
    });
    setImage(null);
    setOverlay(null);
    setError("");
    setNotice("");
  }

  function resetForm() {
    setEditing(null);
    setForm(emptyForm);
    setImage(null);
    setOverlay(null);
    setError("");
    setNotice("");
  }

  async function saveProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    const data = new FormData();
    Object.entries(form).forEach(([key, value]) => data.set(key, value));
    if (editing) data.set("id", editing.id.replace("db-", ""));
    if (image) data.set("image", image);
    if (overlay) data.set("overlay", overlay);
    try {
      await apiJson("save-product", {
        method: "POST",
        headers: { "X-CSRF-Token": csrfToken },
        body: data,
      });
      await loadProducts(csrfToken);
      resetForm();
      setNotice(editing ? "Modelo actualizado." : "Modelo agregado al catálogo.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "No se pudo guardar el modelo.");
    } finally {
      setBusy(false);
    }
  }

  async function deleteProduct(product: Product) {
    if (!window.confirm(`¿Eliminar el modelo “${product.name}”?`)) return;
    setError("");
    setNotice("");
    try {
      await apiJson("delete-product", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-Token": csrfToken,
        },
        body: JSON.stringify({ id: product.id.replace("db-", "") }),
      });
      setProducts((current) => current.filter((item) => item.id !== product.id));
      if (editing?.id === product.id) resetForm();
      setNotice("Modelo eliminado.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "No se pudo eliminar el modelo.");
    }
  }

  async function logout() {
    setError("");
    try {
      await apiJson("logout", {
        method: "POST",
        headers: { "X-CSRF-Token": csrfToken },
      });
      setProducts([]);
      setCsrfToken("");
      setMode("login");
      setNotice("Sesión cerrada.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "No se pudo cerrar la sesión.");
    }
  }

  return (
    <main className="min-h-screen bg-background px-4 py-8 text-foreground sm:px-8">
      <div className="mx-auto max-w-6xl">
        <a
          href="/"
          className="mb-8 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft size={16} /> Volver al catálogo
        </a>
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="mb-2 flex items-center gap-2 text-sm font-medium uppercase tracking-wide text-primary">
              <Glasses size={18} /> LUMVEO
            </p>
            <h1 className="text-3xl font-semibold">Administrar catálogo</h1>
            <p className="mt-2 text-muted-foreground">
              Agrega y edita los modelos guardados en tu base local de XAMPP.
            </p>
          </div>
          {mode === "ready" && (
            <Button variant="outline" onClick={logout}>
              Cerrar sesión
            </Button>
          )}
        </header>

        {error && (
          <p
            className="mb-5 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
            role="alert"
          >
            {error}
          </p>
        )}
        {notice && (
          <p
            className="mb-5 rounded-md border border-primary/30 bg-primary/10 p-3 text-sm"
            role="status"
          >
            {notice}
          </p>
        )}

        {mode === "loading" && <p role="status">Conectando con la base de datos local…</p>}
        {(mode === "login" || mode === "setup") && (
          <form
            onSubmit={authenticate}
            className="max-w-md space-y-4 rounded-xl border bg-card p-6 shadow-sm"
          >
            <div>
              <h2 className="text-xl font-semibold">
                {mode === "setup" ? "Crear cuenta administradora" : "Iniciar sesión"}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {mode === "setup"
                  ? "Crea la primera cuenta. Usa una contraseña de al menos 12 caracteres."
                  : "Solo la cuenta administradora puede modificar el catálogo."}
              </p>
            </div>
            <label className="block space-y-1 text-sm">
              <span>Usuario</span>
              <input
                className="w-full rounded-md border bg-background px-3 py-2"
                autoComplete="username"
                minLength={3}
                maxLength={32}
                required
                value={username}
                onChange={(event) => setUsername(event.target.value)}
              />
            </label>
            <label className="block space-y-1 text-sm">
              <span>Contraseña</span>
              <input
                className="w-full rounded-md border bg-background px-3 py-2"
                type="password"
                autoComplete={mode === "setup" ? "new-password" : "current-password"}
                minLength={mode === "setup" ? 12 : 1}
                maxLength={72}
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </label>
            <Button type="submit" disabled={busy}>
              {busy ? "Un momento…" : mode === "setup" ? "Crear cuenta" : "Entrar"}
            </Button>
          </form>
        )}

        {mode === "ready" && (
          <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
            <form
              onSubmit={saveProduct}
              className="space-y-4 rounded-xl border bg-card p-6 shadow-sm"
            >
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-xl font-semibold">
                  {editing ? "Editar modelo" : "Agregar modelo"}
                </h2>
                {editing && (
                  <Button type="button" variant="ghost" size="sm" onClick={resetForm}>
                    <Plus size={16} /> Nuevo
                  </Button>
                )}
              </div>
              <label className="block space-y-1 text-sm">
                <span>Nombre</span>
                <input
                  className="w-full rounded-md border bg-background px-3 py-2"
                  maxLength={100}
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="space-y-1 text-sm">
                  <span className="block">Tipo</span>
                  <select
                    className="w-full rounded-md border bg-background px-3 py-2"
                    value={form.category}
                    onChange={(e) =>
                      setForm({ ...form, category: e.target.value as ProductForm["category"] })
                    }
                  >
                    <option>Ópticos</option>
                    <option>De sol</option>
                  </select>
                </label>
                <label className="space-y-1 text-sm">
                  <span className="block">Forma</span>
                  <input
                    className="w-full rounded-md border bg-background px-3 py-2"
                    maxLength={60}
                    required
                    value={form.shape}
                    onChange={(e) => setForm({ ...form, shape: e.target.value })}
                    placeholder="Aviador, redondo…"
                  />
                </label>
                <label className="space-y-1 text-sm">
                  <span className="block">Material</span>
                  <input
                    className="w-full rounded-md border bg-background px-3 py-2"
                    maxLength={60}
                    required
                    value={form.material}
                    onChange={(e) => setForm({ ...form, material: e.target.value })}
                    placeholder="Acetato, metal…"
                  />
                </label>
                <label className="space-y-1 text-sm">
                  <span className="block">Color</span>
                  <input
                    className="w-full rounded-md border bg-background px-3 py-2"
                    maxLength={60}
                    required
                    value={form.color}
                    onChange={(e) => setForm({ ...form, color: e.target.value })}
                    placeholder="Negro, dorado…"
                  />
                </label>
              </div>
              <label className="block space-y-1 text-sm">
                <span>Color de muestra</span>
                <select
                  className="w-full rounded-md border bg-background px-3 py-2"
                  value={form.swatch}
                  onChange={(e) => setForm({ ...form, swatch: e.target.value })}
                >
                  <option value="ink">Negro</option>
                  <option value="gold">Dorado</option>
                  <option value="champagne">Champagne</option>
                  <option value="tortoise">Carey</option>
                </select>
              </label>
              <label className="block space-y-1 text-sm">
                <span>Etiqueta (opcional)</span>
                <input
                  className="w-full rounded-md border bg-background px-3 py-2"
                  maxLength={40}
                  value={form.tag}
                  onChange={(e) => setForm({ ...form, tag: e.target.value })}
                  placeholder="Nuevo, Más elegido…"
                />
              </label>
              <label className="block space-y-1 text-sm">
                <span>Foto para el catálogo {editing ? "(opcional si no cambia)" : ""}</span>
                <input
                  className="w-full text-sm file:mr-3 file:rounded-md file:border-0 file:bg-secondary file:px-3 file:py-2"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  required={!editing}
                  onChange={(e) => setImage(e.target.files?.[0] || null)}
                />
              </label>
              <label className="block space-y-1 text-sm">
                <span>
                  Imagen frontal transparente para el probador virtual{" "}
                  {editing ? "(opcional si no cambia)" : ""}
                </span>
                <input
                  className="w-full text-sm file:mr-3 file:rounded-md file:border-0 file:bg-secondary file:px-3 file:py-2"
                  type="file"
                  accept="image/png,image/webp"
                  required={!editing}
                  onChange={(e) => setOverlay(e.target.files?.[0] || null)}
                />
                <span className="block text-xs text-muted-foreground">
                  PNG o WebP con fondo transparente y la montura de frente.
                </span>
              </label>
              <Button type="submit" disabled={busy}>
                {busy ? "Guardando…" : editing ? "Guardar cambios" : "Agregar al catálogo"}
              </Button>
            </form>

            <section>
              <h2 className="mb-4 text-xl font-semibold">Modelos guardados ({products.length})</h2>
              {products.length === 0 ? (
                <p className="rounded-xl border bg-card p-6 text-muted-foreground">
                  Aún no has agregado modelos a la base de datos local.
                </p>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  {products.map((product) => (
                    <article key={product.id} className="overflow-hidden rounded-xl border bg-card">
                      <img
                        src={product.image}
                        alt={product.name}
                        className="h-40 w-full object-contain p-3"
                      />
                      <div className="space-y-3 p-4">
                        <div>
                          <h3 className="font-semibold">{product.name}</h3>
                          <p className="text-sm text-muted-foreground">
                            {product.category} · {product.shape} · {product.color}
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <Button variant="outline" size="sm" onClick={() => startEditing(product)}>
                            <Pencil size={15} /> Editar
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => void deleteProduct(product)}
                          >
                            <Trash2 size={15} /> Eliminar
                          </Button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </main>
  );
}
