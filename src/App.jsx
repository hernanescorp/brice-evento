import { useEffect, useState } from "react";
import { BrowserRouter, Link, Route, Routes, useLocation } from "react-router-dom";
import "./App.css";

import Header from "./components/Header";
import Hero from "./components/Hero";
import HomeServicesCarousel from "./components/HomeServicesCarousel";
import ArtworkGrid from "./components/ArtworkGrid";
import ServicesPage from "./components/ServicesPage";
import Footer from "./components/Footer";
import CookieConsent from "./components/CookieConsent";
import { artworks } from "./data/artworks";
import portfolioImages from "./data/portfolio-images.json";
import { encodePortfolioImage } from "./data/portfolio-upload";
import { trackContactSuccess } from "./data/analytics";

const services = [
  {
    number: "01",
    id: "live-art",
    title: "Live Art",
    summary:
      "Ilustraciones hechas en directo para que cada persona se lleve un detalle unico del evento.",
    details: [
      "El Live Art, o Arte en Vivo, es un servicio de ilustracion en directo que consiste en realizar acuarelas rapidas y con poco detalle de los invitados de tu boda o evento, captando su esencia con pocas pinceladas empleando alrededor de cinco minutos por persona.",
      "Habla con Miriam para contarle cuando y donde sera tu evento, y la cantidad de invitados que asistiran, para que pueda recomendarte el tiempo de servicio mas adecuado para ti.",
    ],
    portfolioLabel: "Ver ejemplo de Live Art",
    portfolioTo: "/obras#live-art",
  },
  {
    number: "02",
    id: "obra-novios",
    title: "Una obra pintada de los novios",
    summary:
      "Una pintura original de la pareja, realizada en directo como recuerdo central de la boda.",
    details: [
      "Una opcion ideal si eres amigo/a o familiar de los novios y quieres sorprenderlos con un regalo unico que inmortalice una escena de su dia tan especial.",
      "Miriam realiza fotografias de los novios durante la ceremonia para pintar despues una obra con acrilico sobre lienzo, inmortalizando ese instante de amor y felicidad que podran atesorar como un recuerdo.",
      "Contacta con Miriam para acordar el tamaño ideal.",
    ],
    portfolioLabel: "Ver ejemplo de lienzo",
    portfolioTo: "/obras#obra-novios",
  },
  {
    number: "03",
    id: "marcasitios",
    title: "Marcasitios",
    summary:
      "Ilustraciones realizadas previamente para indicar el sitio de los invitados en el banquete.",
    details: [
      "Las ilustraciones en acuarela son unas piezas originales para decorar las mesas del banquete de tu boda y que los invitados encuentren su sitio, pudiendo llevarse su ilustracion como recuerdo de ese dia.",
      "El estilo de estas acuarelas es sencillo, reflejando la esencia de cada persona en pequenas laminas con poco detalle.",
      "Si quieres tus marcasitios, cuentale a Miriam cuantos invitados quieres ilustrar y tambien la fecha y el lugar de la boda, y ella podra asesorarte.",
    ],
    portfolioLabel: "Ver ejemplo de marcasitios",
    portfolioTo: "/obras#marcasitios",
  },
  {
    number: "04",
    id: "encargos-personalizados",
    title: "Encargos personalizados",
    summary: "Una ilustracion o pintura a tu medida.",
    details: [
      "Ponte en contacto con Miriam para explicarle que idea tienes y que ella pueda asesorarte.",
    ],
    portfolioLabel: "Ver portfolio general",
    portfolioTo: "/obras#encargos-personalizados",
    emailCta: true,
  },
];

const routeMeta = {
  "/": {
    title: "Miriart Studio | Ilustradora de bodas y eventos en Bizkaia",
    description:
      "Live Art, acuarela en directo, lienzos de novios, marcasitios y encargos personalizados para bodas y eventos desde Bizkaia.",
  },
  "/servicios": {
    title: "Servicios | Miriart Studio",
    description:
      "Servicios artisticos para bodas y eventos: Live Art, lienzos de novios, marcasitios y encargos personalizados.",
  },
  "/encargos": {
    title: "Servicios | Miriart Studio",
    description:
      "Encargos personalizados, acuarelas y pintura a medida para bodas, celebraciones y eventos.",
  },
  "/obras": {
    title: "Portfolio | Miriart Studio",
    description:
      "Galeria de obras de Miriart Studio: bodas pintadas, Live Art, marcasitios y encargos personalizados.",
  },
  "/sobre-mi": {
    title: "Sobre mi | Miriart Studio",
    description:
      "Conoce a Miriam, artista detras de Miriart Studio, ilustradora de bodas y eventos con estudio en Bizkaia.",
  },
  "/contacto": {
    title: "Contacto | Miriart Studio",
    description:
      "Contacta con Miriart Studio para consultar disponibilidad, contar tu idea o pedir informacion para tu boda o evento.",
  },
  "/aviso-legal": {
    title: "Aviso legal | Miriart Studio",
    description: "Informacion legal de la web de Miriart Studio.",
  },
  "/privacidad": {
    title: "Politica de privacidad | Miriart Studio",
    description:
      "Informacion sobre el tratamiento de datos personales en la web de Miriart Studio.",
  },
  "/cookies": {
    title: "Politica de cookies | Miriart Studio",
    description: "Informacion sobre el uso de cookies en la web de Miriart Studio.",
  },
};

function ServiceCards() {
  return (
    <div className="event-services">
      {services.map((service) => (
        <details className="service-card" key={service.number}>
          <summary>
            <span>{service.number}</span>
            <h3>{service.title}</h3>
            <p>{service.summary}</p>
          </summary>

          <div className="service-details">
            {service.details.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}

            <div className="service-actions">
              {service.emailCta ? (
                <a className="button button-primary" href="mailto:miriart.studio@gmail.com">
                  Escribir email
                </a>
              ) : (
                <Link className="button button-primary" to="/contacto#formulario">
                  Pedir informacion
                </Link>
              )}

              <Link className="text-link" to={service.portfolioTo}>
                {service.portfolioLabel}
              </Link>
            </div>
          </div>
        </details>
      ))}
    </div>
  );
}

function ScrollToHash() {
  const { hash, pathname } = useLocation();

  useEffect(() => {
    if (!hash) {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    window.requestAnimationFrame(() => {
      const reducedMotion = pathname === "/servicios" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      document.querySelector(hash)?.scrollIntoView({ behavior: reducedMotion ? "instant" : "smooth" });
    });
  }, [hash, pathname]);

  return null;
}

function SeoMeta() {
  const { pathname } = useLocation();

  useEffect(() => {
    const meta = routeMeta[pathname] || routeMeta["/"];
    document.title = meta.title;

    document
      .querySelector('meta[name="description"]')
      ?.setAttribute("content", meta.description);
    document
      .querySelector('meta[property="og:title"]')
      ?.setAttribute("content", meta.title);
    document
      .querySelector('meta[property="og:description"]')
      ?.setAttribute("content", meta.description);
  }, [pathname]);

  return null;
}

function HomePage() {
  const { catalog } = usePortfolio();

  return (
    <>
      <Hero />

      <HomeServicesCarousel services={services} artworks={catalog} />

      <section className="location-band">
        <p className="eyebrow">Bizkaia y desplazamientos</p>
        <h2>Ilustradora de bodas y eventos con sede en Bizkaia.</h2>
        <p>
          Miriart Studio tiene su punto de partida en Bizkaia y trabaja en
          celebraciones en Bilbao, el Pais Vasco y otros lugares de España. Si
          tu boda se celebra fuera de Bizkaia, Miriam puede desplazarse para
          acompañarte alli donde tenga lugar vuestro dia.
        </p>
      </section>

      <section className="cta-band">
        <div>
          <p className="eyebrow">Reservas</p>
          <h2>Si ya tienes fecha, lo importante es comprobar disponibilidad.</h2>
        </div>

        <Link className="button button-primary" to="/contacto">
          Escribir a Miriam
        </Link>
      </section>
    </>
  );
}

let portfolioRequest;

function fetchPortfolio() {
  if (!portfolioRequest) {
    portfolioRequest = fetch("/api/portfolio")
      .then(async (response) => {
        if (!response.ok) throw new Error("No se pudo cargar el portfolio.");
        const { items } = await response.json();
        if (!Array.isArray(items)) throw new Error("Catálogo no válido.");
        return items;
      })
      .finally(() => { portfolioRequest = undefined; });
  }
  return portfolioRequest;
}

function usePortfolio() {
  const [updates, setUpdates] = useState([]);
  const [loadError, setLoadError] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const items = await fetchPortfolio();
        if (active) setUpdates(items);
      } catch {
        if (active) setLoadError(true);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, []);

  const byId = new Map(updates.map((item) => [item.id, item]));
  const catalog = artworks.filter((item) => !byId.get(String(item.id))?.hidden).map((item) => {
    const optimized = portfolioImages[item.id];
    const update = byId.get(String(item.id));
    return {
      ...item,
      image: update?.image ?? optimized?.image ?? item.image,
      images: update ? update.images : optimized?.images,
      fallbackImage: update ? optimized?.image ?? item.image : item.image,
    };
  });
  for (const item of updates) {
    if (item.hidden || !item.service) continue;
    catalog.push({
      ...item,
      slug: `obra-${item.id}`,
      category: services.find((service) => service.id === item.service)?.title,
      status: "",
    });
  }

  function applyUpdate(item) {
    setUpdates((current) => [...current.filter((entry) => entry.id !== item.id), item]);
  }

  return { catalog, loading, loadError, applyUpdate };
}

function WorksPage() {
  const { catalog } = usePortfolio();
  const { hash } = useLocation();
  const priorityService = services.find((service) => `#${service.id}` === hash)?.id ?? services[0].id;
  return (
    <section className="page-section">
      <div className="page-header">
        <p className="eyebrow">Portfolio</p>
        <h1>Portfolio</h1>
        <p>
          Descubre las obras de Live Art, pinturas de novios, marcasitios
          y encargos personalizados.
        </p>
      </div>

      <nav className="portfolio-navigation" aria-label="Servicios del portfolio">
        {services.map((service) => (
          <Link className="text-link" key={service.id} to={`/obras#${service.id}`}>
            {service.title}
          </Link>
        ))}
      </nav>

      {services.map((service) => {
        const serviceArtworks = catalog.filter((artwork) => artwork.service === service.id);

        return (
          <section className="portfolio-service" id={service.id} key={service.id} aria-labelledby={`${service.id}-title`}>
            <div className="section-heading">
              <div>
                <h2 id={`${service.id}-title`}>{service.title}</h2>
                <p>{service.summary}</p>
              </div>
            </div>
            {serviceArtworks.length > 0 ? (
              <ArtworkGrid artworks={serviceArtworks} prioritizeFirst={service.id === priorityService} />
            ) : (
              <Link className="text-link" to="/contacto#formulario">
                Consultar sobre {service.title.toLowerCase()}
              </Link>
            )}
          </section>
        );
      })}
    </section>
  );
}

function AboutPage() {
  return (
    <section className="page-section about-page">
      <div className="about-photo">
        <img src="/images/miriam-hero.jpg" alt="Miriam junto a varias obras" />
      </div>

      <div className="about-copy">
        <p className="eyebrow">Sobre mi</p>
        <h1>Miriam, artista detras de Miriart Studio</h1>

        <p>
          El arte siempre ha formado parte de la vida de Miriam desde su
          infancia, convirtiendose con el tiempo en una forma de expresion y en
          parte de su identidad. No hay dia que su familia no la recuerde, en
          todas sus excursiones, llevando consigo un bloc de dibujo y unos
          lapices para pasarse dibujando las horas muertas.
        </p>

        <p>
          Se graduo en Bellas Artes en 2016 y, desde entonces, ha seguido
          desarrollando su estilo y explorando nuevas formas de crear,
          conectando especialmente con el retrato y la figura.
        </p>

        <p>
          Su estudio esta ubicado en Bizkaia, aunque esta disponible para bodas
          y eventos en el Pais Vasco y en otros puntos de España.
        </p>
      </div>
    </section>
  );
}

function CommissionsPage() {
  return (
    <section className="page-section">
      <div className="page-header">
        <p className="eyebrow">Servicios</p>
        <h1>Cuatro formas de convertir el momento en arte.</h1>
        <p>
          Puedes elegir Live Art para invitados, una obra pintada de los novios,
          marcasitios ilustrados o un encargo personalizado creado a medida.
        </p>
      </div>

      <ServiceCards />
    </section>
  );
}

function ContactPage() {
  const [formStatus, setFormStatus] = useState("idle");
  const [formMessage, setFormMessage] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();

    const form = event.currentTarget;
    const formData = new FormData(form);
    const payload = {
      nombre: String(formData.get("nombre") || "").trim(),
      email: String(formData.get("email") || "").trim(),
      tipoEvento: String(formData.get("tipoEvento") || "").trim(),
      fechaEvento: String(formData.get("fechaEvento") || "").trim(),
      ciudadEvento: String(formData.get("ciudadEvento") || "").trim(),
      servicio: String(formData.get("servicio") || "").trim(),
      mensaje: String(formData.get("mensaje") || "").trim(),
      privacyAccepted: formData.get("privacyAccepted") === "on",
      privacyAcceptedAt: new Date().toISOString(),
    };

    setFormStatus("sending");
    setFormMessage("Enviando consulta...");

    try {
      const response = await fetch("/api/contacto", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const result = await response.json().catch(() => null);

      if (!response.ok || result?.ok === false) {
        throw new Error(result?.error || "No se pudo enviar la consulta.");
      }

      form.reset();
      setFormStatus("success");
      setFormMessage("Consulta enviada correctamente. Te contactaremos pronto.");
      if (result?.ok === true) trackContactSuccess();
    } catch {
      setFormStatus("error");
      setFormMessage("No se pudo enviar la consulta. Intentalo de nuevo o escribe por email.");
    }
  }

  return (
    <section className="page-section contact-page">
      <div>
        <p className="eyebrow">Contacto</p>
        <h1>Hablemos de tu evento.</h1>

        <p>
          Envia los detalles principales de la celebracion y Miriam podra
          preparar una propuesta adaptada a la fecha, el lugar y el tipo de
          experiencia que tienes en mente.
        </p>

        <p>
          El estudio esta en Bizkaia, con disponibilidad para desplazamientos a
          bodas y eventos en Bilbao, el Pais Vasco y el resto de España.
        </p>
      </div>

      <form id="formulario" className="contact-form" onSubmit={handleSubmit}>
        <label>
          Nombre
          <input name="nombre" type="text" placeholder="Tu nombre" required />
        </label>

        <label>
          Correo electronico
          <input name="email" type="email" placeholder="nombre@correo.com" required />
        </label>

        <label>
          Tipo de evento
          <select name="tipoEvento" defaultValue="" required>
            <option value="" disabled>
              Selecciona una opcion
            </option>
            <option>Boda</option>
            <option>Celebracion privada</option>
            <option>Evento de marca</option>
            <option>Otro evento</option>
          </select>
        </label>

        <label>
          Fecha
          <input name="fechaEvento" type="date" required />
        </label>

        <label>
          Ciudad
          <input name="ciudadEvento" type="text" placeholder="Ej. Bilbao" required />
        </label>

        <label>
          Servicio
          <select name="servicio" defaultValue="">
            <option value="">Todavia no lo tengo claro</option>
            <option>Live Art</option>
            <option>Una obra pintada de los novios</option>
            <option>Marcasitios</option>
            <option>Encargos personalizados</option>
          </select>
        </label>

        <label>
          Mensaje
          <textarea name="mensaje" rows="6" placeholder="Cuentanos que te gustaria pintar..." />
        </label>

        <div className="contact-privacy">
          <p>
            <strong>Información básica sobre protección de datos.</strong> Miriam
            Blázquez Montero (Miriart Studio) tratará tus datos para responder a tu
            consulta y preparar una propuesta, sobre la base de las medidas
            precontractuales solicitadas o del interés legítimo en atender tu
            comunicación. Podrás ejercer tus derechos escribiendo a
            {" "}<a href="mailto:miriart.studio@gmail.com">miriart.studio@gmail.com</a>.
            Consulta los destinatarios y el resto de la información en la
            {" "}<Link to="/privacidad" target="_blank" rel="noopener">política de privacidad</Link>.
          </p>
          <label className="contact-privacy-check">
            <input name="privacyAccepted" type="checkbox" required />
            <span>He leído la información sobre protección de datos.</span>
          </label>
        </div>

        <button className="button button-primary" type="submit" disabled={formStatus === "sending"}>
          {formStatus === "sending" ? "Enviando..." : "Enviar consulta"}
        </button>

        {formMessage ? <small className={`form-status ${formStatus}`}>{formMessage}</small> : null}
      </form>
    </section>
  );
}

function ReplaceArtworkImage({ artwork, disabled, publish, remove, message }) {
  const [preview, setPreview] = useState("");

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  return (
    <form className="artwork-replacement" onSubmit={(event) => publish(event, String(artwork.id))}>
      <input
        type="file"
        name="image"
        accept="image/jpeg,image/png,image/webp"
        aria-label={`Elegir nueva imagen para ${artwork.title}`}
        onChange={(event) => {
          const file = event.target.files?.[0];
          setPreview(file ? URL.createObjectURL(file) : "");
        }}
        required
      />
      {preview && <img src={preview} alt="Vista previa de la sustitución" />}
      <button className="button button-secondary" disabled={disabled}>Sustituir imagen</button>
      <button className="button button-secondary" type="button" disabled={disabled} onClick={() => remove(artwork)}>
        Retirar del portfolio
      </button>
      {message && <small role="status">{message}</small>}
    </form>
  );
}

function AdminPage() {
  const [sessionToken, setSessionToken] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [activeArtwork, setActiveArtwork] = useState();
  const { catalog, loading, loadError, applyUpdate } = usePortfolio();

  async function handleLogin(event) {
    event.preventDefault();
    setMessage("Comprobando acceso...");
    try {
      const response = await fetch("/api/portfoliologin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const result = await response.json().catch(() => null);
      if (response.ok && result?.token) {
        setPassword("");
        setSessionToken(result.token);
        setMessage("");
        return;
      }
      setMessage(result?.error || `El servicio de acceso devolvió un error HTTP ${response.status}.`);
    } catch {
      setMessage("No se pudo conectar con el servicio de acceso.");
    }
  }

  async function publish(event, id) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    const file = fields.get("image");
    setActiveArtwork(id);
    if (!file?.size || file.size > 20 * 1024 * 1024) {
      setMessage("Selecciona una imagen de hasta 20 MB.");
      return;
    }

    setSaving(true);
    setMessage("Preparando imagen…");
    try {
      const image = await encodePortfolioImage(file);
      setMessage("Publicando…");
      const response = await fetch("/api/portfolio", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Portfolio-Session": sessionToken },
        body: JSON.stringify({
          id,
          title: fields.get("title"),
          service: fields.get("service"),
          image,
        }),
      });
      const result = await response.json().catch(() => null);
      if (response.status === 401) setSessionToken("");
      if (!response.ok || !result?.item) {
        const requestId = response.headers.get("x-ms-middleware-request-id");
        const reference = requestId ? ` Referencia de Azure: ${requestId}.` : "";
        throw new Error(result?.error || `No se pudo publicar la imagen (HTTP ${response.status}).${reference}`);
      }
      applyUpdate(result.item);
      form.reset();
      setMessage("Imagen publicada en el portfolio.");
    } catch (error) {
      setMessage(error instanceof SyntaxError ? "No se pudo publicar la imagen." : error.message || "No se pudo publicar la imagen.");
    } finally {
      setSaving(false);
    }
  }

  async function remove(artwork) {
    if (!window.confirm(`¿Retirar «${artwork.title}» del portfolio público?`)) return;
    const id = String(artwork.id);
    setActiveArtwork(id);
    setSaving(true);
    setMessage("Retirando obra…");
    try {
      const response = await fetch("/api/portfolio", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Portfolio-Session": sessionToken },
        body: JSON.stringify({ action: "hide", id }),
      });
      const result = await response.json().catch(() => null);
      if (response.status === 401) setSessionToken("");
      if (!response.ok || !result?.item?.hidden) {
        throw new Error(result?.error || `No se pudo retirar la obra (HTTP ${response.status}).`);
      }
      applyUpdate(result.item);
      setActiveArtwork(undefined);
      setMessage(`«${artwork.title}» se ha retirado del portfolio.`);
    } catch (error) {
      setMessage(error.message || "No se pudo retirar la obra.");
    } finally {
      setSaving(false);
    }
  }

  if (!sessionToken) {
    return (
      <section className="page-section admin-page">
        <div className="page-header"><p className="eyebrow">Panel privado</p><h1>Editar portfolio</h1></div>
        <form className="contact-form admin-login" onSubmit={handleLogin}>
          <label>Contraseña<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} required /></label>
          <button className="button button-primary" type="submit">Entrar</button>
          {message ? <small className="form-status error">{message}</small> : null}
        </form>
      </section>
    );
  }

  return (
    <section className="page-section admin-page">
      <div className="page-header"><p className="eyebrow">Panel privado</p><h1>Editar portfolio</h1></div>
      <p role="status">{(activeArtwork === undefined && message) || (loading ? "Cargando obras…" : loadError ? "No se pudieron cargar las obras publicadas. Recarga la página para volver a intentar." : "")}</p>
      <form className="contact-form" onSubmit={(event) => publish(event)}>
        <h2>Añadir obra</h2>
        <label>Título<input name="title" maxLength={120} required /></label>
        <label>Servicio
          <select name="service" required defaultValue="">
            <option value="" disabled>Selecciona un servicio</option>
            {services.map((service) => <option key={service.id} value={service.id}>{service.title}</option>)}
          </select>
        </label>
        <label>Imagen (JPG, PNG o WebP, hasta 20 MB)
          <input type="file" name="image" accept="image/jpeg,image/png,image/webp" required />
        </label>
        <button className="button button-primary" disabled={saving || loading || loadError}>Publicar obra</button>
      </form>
      {services.map((service) => {
        const serviceArtworks = catalog.filter((artwork) => artwork.service === service.id);

        if (!serviceArtworks.length) return null;

        return (
          <section className="portfolio-service" key={service.id}>
            <div className="section-heading">
              <h2>{service.title}</h2>
            </div>
            <ArtworkGrid
              artworks={serviceArtworks}
              renderActions={(artwork) => (
                <ReplaceArtworkImage
                  key={artwork.image}
                  artwork={artwork}
                  disabled={saving || loading || loadError}
                  publish={publish}
                  remove={remove}
                  message={activeArtwork === String(artwork.id) ? message : ""}
                />
              )}
            />
          </section>
        );
      })}
    </section>
  );
}

function LegalPage({ title }) {
  return (
    <section className="page-section legal-page">
      <p className="eyebrow">Información legal</p>
      <h1>{title}</h1>
      <div className="legal-content">
        <p>En cumplimiento del artículo 10 de la Ley 34/2002, de servicios de
          la sociedad de la información y de comercio electrónico (LSSI-CE),
          se facilita la siguiente información sobre la titular de esta web.</p>

        <h2>Datos de la titular</h2>
        <p>
          <strong>Titular:</strong> Miriam Blázquez Montero<br />
          <strong>Nombre comercial:</strong> Miriart Studio<br />
          <strong>NIF:</strong> 22758299Y<br />
          <strong>Domicilio:</strong> Pozokoetxe, 48970 Basauri (Bizkaia), España<br />
          <strong>Correo electrónico:</strong> <a href="mailto:miriart.studio@gmail.com">miriart.studio@gmail.com</a><br />
          <strong>Sitio web:</strong> <a href="https://miriartstudio.com">miriartstudio.com</a><br />
          <strong>Actividad:</strong> servicios de pintura e ilustración artística para bodas, eventos y encargos personalizados<br />
          <strong>IAE:</strong> 286100<br />
          <strong>CNAE:</strong> 9012
        </p>

        <h2>Objeto del sitio web</h2>
        <p>La web presenta los servicios y obras de Miriart Studio y permite
          solicitar información, presupuestos y disponibilidad. Las condiciones,
          precios, impuestos y demás detalles de cada servicio se comunicarán
          antes de formalizar el encargo correspondiente.</p>

        <h2>Condiciones de uso</h2>
        <p>El acceso a la web implica el compromiso de utilizar sus contenidos
          de forma lícita y respetar los derechos de la titular y de terceros.
          El usuario deberá abstenerse de realizar acciones que dañen la web,
          interfieran con su funcionamiento o vulneren derechos de otras personas.</p>

        <h2>Propiedad intelectual e industrial</h2>
        <p>Las obras, ilustraciones, fotografías, textos y elementos gráficos
          están protegidos por la legislación aplicable y pertenecen a sus
          respectivos titulares. Su reproducción, distribución, transformación
          o comunicación pública requiere autorización cuando corresponda,
          salvo los usos permitidos por ley.</p>

        <h2>Disponibilidad y enlaces externos</h2>
        <p>Miriart Studio procura mantener actualizada la información y
          disponible la web. Los enlaces a sitios externos se ofrecen con
          fines informativos y dichos sitios se rigen por sus propias condiciones.
          Lo anterior se entiende sin perjuicio de las responsabilidades
          legalmente exigibles y los derechos de los consumidores.</p>

        <h2>Protección de datos y cookies</h2>
        <p>La información sobre el tratamiento de datos personales está en la
          {" "}<Link to="/privacidad">política de privacidad</Link> y la relativa al
          almacenamiento en el navegador en la{" "}<Link to="/cookies">política de cookies</Link>.</p>

        <h2>Legislación aplicable</h2>
        <p>Resultará aplicable la legislación española, sin perjuicio de las
          normas imperativas de protección de los consumidores que correspondan.
          Las controversias se resolverán ante los órganos competentes según
          la legislación aplicable.</p>

        <h2>Actualización</h2>
        <p>17 de diciembre de 2026.</p>
      </div>
    </section>
  );
}

function PrivacyPage() {
  return (
    <section className="page-section legal-page">
      <p className="eyebrow">Información legal</p>
      <h1>Política de privacidad</h1>

      <div className="legal-content">
        <p>
          En Miriart Studio tratamos los datos personales para atender las
          consultas, solicitudes de presupuesto y comunicaciones relacionadas
          con los servicios artísticos de la web, así como para su funcionamiento
          y seguridad y, con el consentimiento del visitante, para medir su uso.
        </p>

        <h2>Responsable del tratamiento</h2>
        <p>
          Responsable: Miriam Blázquez Montero (Miriart Studio).
          <br />
          NIF: 22758299Y.
          <br />
          Email de contacto:{" "}
          <a href="mailto:miriart.studio@gmail.com">miriart.studio@gmail.com</a>.
          <br />
          Domicilio: Pozokoetxe, 48970 Basauri (Bizkaia), España.
        </p>

        <h2>Datos que se recogen</h2>
        <p>
          A través del formulario de contacto se pueden recoger nombre, correo
          electrónico, tipo de evento, fecha, ciudad, servicio solicitado,
          contenido del mensaje y constancia de la lectura de la información
          de privacidad. También se pueden tratar los datos que el usuario
          facilite voluntariamente por email. Las solicitudes al alojamiento
          y a las tipografías externas pueden incluir datos técnicos de
          conexión, como la dirección IP. Si autorizas Google Analytics, se
          recogen identificadores de medición, datos aproximados de ubicación,
          información del dispositivo y navegador, páginas consultadas,
          procedencia e interacciones. El evento de consulta enviada registra
          que se completó el envío sin incluir los campos del formulario.
        </p>

        <h2>Finalidad</h2>
        <p>
          Los datos se usan para responder consultas, gestionar solicitudes de
          información, preparar propuestas o presupuestos y mantener la
          comunicación necesaria sobre encargos, bodas o eventos. Los datos
          técnicos sirven para mostrar y proteger el sitio web. Las estadísticas
          permiten conocer el uso de la web y mejorar la experiencia de navegación.
        </p>

        <h2>Base legal</h2>
        <p>
          Para solicitudes relacionadas con la contratación, la base jurídica
          son las medidas precontractuales solicitadas por el interesado o la
          ejecución del contrato (artículo 6.1.b del RGPD). Para otras consultas,
          el interés legítimo en responder a las comunicaciones recibidas
          (artículo 6.1.f). Cuando proceda, se tratarán datos para cumplir
          obligaciones legales (artículo 6.1.c). El funcionamiento y la
          seguridad del sitio se basan en el interés legítimo de la titular en
          mantener una web accesible y segura (artículo 6.1.f). La medición
          mediante Google Analytics se basa en el consentimiento (artículo 6.1.a),
          que puede retirarse en cualquier momento.
          Los campos obligatorios del formulario son necesarios para gestionar
          la solicitud. Si no se facilitan, puede resultar imposible atenderla.
        </p>

        <h2>Conservación</h2>
        <p>
          Los datos se conservarán durante el tiempo necesario para atender la
          consulta y, si se contrata un servicio, durante los plazos legales
          aplicables a obligaciones administrativas, fiscales o contractuales.
          Los datos de medición se conservan conforme a la configuración de
          retención de Google Analytics. La preferencia de cookies se conserva
          durante un máximo de doce meses en el navegador.
        </p>

        <h2>Destinatarios</h2>
        <p>
          Para prestar el servicio se utilizan Microsoft Azure (alojamiento,
          almacenamiento y envío de correos), Google (correo del estudio,
          tipografías y, con consentimiento, Google Analytics) y servicios de administración técnica que
          reciben las consultas para su gestión. Los datos se comunicarán
          a autoridades cuando exista una obligación legal. Puedes consultar la
          {" "}<a href="https://policies.google.com/privacy?hl=es">política de privacidad de Google</a>
          {" "}y cómo Google{" "}<a href="https://policies.google.com/technologies/partner-sites?hl=es">utiliza los datos de sitios que usan sus servicios</a>.
        </p>

        <h2>Transferencias internacionales</h2>
        <p>El uso de proveedores tecnológicos puede implicar el tratamiento de
          datos fuera del Espacio Económico Europeo. Cuando proceda, las
          transferencias deberán estar amparadas por una decisión de adecuación
          o garantías previstas en el RGPD. Puedes solicitar información sobre
          las garantías aplicables o una copia de ellas en el correo de contacto.</p>

        <h2>Decisiones automatizadas</h2>
        <p>La web no utiliza los datos de las consultas para elaborar perfiles ni
          adoptar decisiones automatizadas con efectos jurídicos sobre los usuarios.</p>

        <h2>Derechos</h2>
        <p>
          El usuario puede solicitar el acceso, rectificación, supresión,
          oposición, limitación del tratamiento y portabilidad de sus datos
          escribiendo a{" "}
          <a href="mailto:miriart.studio@gmail.com">miriart.studio@gmail.com</a>.
          También puede presentar una reclamación ante la{" "}
          <a href="https://www.aepd.es/">Agencia Española de Protección de Datos</a>.
          Puedes retirar tu consentimiento a la medición desde «Configurar cookies»
          en el pie de página, sin afectar a los tratamientos previos.
        </p>

        <h2>Seguridad</h2>
        <p>
          Se aplicarán medidas técnicas y organizativas razonables para proteger
          los datos personales frente a accesos no autorizados, pérdida,
          alteración o divulgación indebida.
        </p>

        <h2>Actualizaciones</h2>
        <p>
          Esta política puede actualizarse para adaptarse a cambios legales,
          técnicos o de funcionamiento de la web. Última actualización:
          18 de diciembre de 2026.
        </p>
      </div>
    </section>
  );
}

function CookiesPage() {
  return (
    <section className="page-section legal-page">
      <p className="eyebrow">Información legal</p>
      <h1>Política de cookies</h1>

      <div className="legal-content">
        <p>
          Miriam Blázquez Montero, titular de Miriart Studio, informa sobre el
          uso de cookies y tecnologías similares en miriartstudio.com.
          Utilizamos Google Analytics 4 para medir el uso de la web cuando
          el visitante lo autoriza.
        </p>

        <h2>Qué son las cookies</h2>
        <p>
          Las cookies son pequeños archivos que una página web puede guardar en
          el navegador para recordar información técnica, mantener preferencias
          o medir el uso de la web. Existen también otros mecanismos de
          almacenamiento que pueden servir para finalidades similares.
        </p>

        <h2>Almacenamiento y servicios técnicos</h2>
        <p>
          La aplicación guarda la preferencia de cookies en el almacenamiento
          local del navegador durante un máximo de doce meses, con el identificador
          miriart-cookie-consent-v1. Su finalidad es recordar la elección.
          El panel privado mantiene su sesión de acceso en la memoria de la
          página, con una validez máxima de una hora. La infraestructura de
          alojamiento puede utilizar mecanismos técnicos de seguridad y
          funcionamiento del servicio.
        </p>

        <h2>Consentimiento</h2>
        <p>
          De acuerdo con el artículo 22.2 de la LSSI-CE, los mecanismos
          estrictamente necesarios para prestar el servicio solicitado
          están exceptuados del requisito de consentimiento. La medición se
          activa únicamente tras una elección afirmativa. Puedes rechazarla,
          aceptarla o elegir tus preferencias desde el aviso inicial y
          cambiarlas después desde «Configurar cookies» en el pie de página.
        </p>

        <h2>Cookies de analítica</h2>
        <p>
          Google Analytics utiliza cookies de medición instaladas en el dominio
          de esta web, gestionadas mediante el servicio de Google. Se ha
          configurado una duración máxima de doce meses para estas cookies.
        </p>
        <ul>
          <li><strong>_ga</strong> — distingue visitantes mediante un identificador.</li>
          <li><strong>_ga_1FZWVCH353</strong> — conserva información sobre la sesión de medición.</li>
        </ul>
        <p>La medición permite obtener estadísticas de visitas y actividad.
          Las funciones publicitarias y de personalización de anuncios están
          desactivadas en la etiqueta de esta web. No se utilizan Meta Pixel
          ni TikTok Pixel. Consulta la documentación de
          {" "}<a href="https://support.google.com/analytics/answer/11397207?hl=es">cookies de Google Analytics</a>.</p>

        <h2>Servicios de terceros</h2>
        <p>La web usa Google Fonts para cargar las tipografías mediante
          solicitudes a servidores de Google. Los enlaces a Instagram y TikTok
          abren páginas externas que se rigen por sus propias políticas de cookies
          y privacidad. Para más información sobre datos personales, consulta
          nuestra{" "}<Link to="/privacidad">política de privacidad</Link>.</p>

        <h2>Gestión desde el navegador</h2>
        <p>
          Puedes bloquear, eliminar o limitar las cookies desde la
          configuración de privacidad de tu navegador. También puedes revocar
          la autorización desde «Configurar cookies», lo que desactiva la medición
          y elimina las cookies de Analytics accesibles desde esta web. La desactivación de
          mecanismos técnicos necesarios puede afectar a algunas funcionalidades.
        </p>

        <h2>Cambios en la política</h2>
        <p>
          Esta política puede actualizarse si cambian las herramientas técnicas
          o se incorporan servicios de medición, publicidad o contenidos de terceros.
          Última actualización: 18 de diciembre de 2026.
        </p>

        <h2>Contacto</h2>
        <p>
          Para cualquier duda sobre esta política puedes escribir a{" "}
          <a href="mailto:miriart.studio@gmail.com">miriart.studio@gmail.com</a>.
        </p>
      </div>
    </section>
  );
}

function App() {
  const [cookieSettingsOpen, setCookieSettingsOpen] = useState(false);

  return (
    <BrowserRouter>
      <ScrollToHash />
      <SeoMeta />
      <Header />

      <main>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/obras" element={<WorksPage />} />
          <Route path="/sobre-mi" element={<AboutPage />} />
          <Route path="/servicios" element={<ServicesPage services={services} />} />
          <Route path="/encargos" element={<CommissionsPage />} />
          <Route path="/contacto" element={<ContactPage />} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="/aviso-legal" element={<LegalPage title="Aviso legal" />} />
          <Route path="/privacidad" element={<PrivacyPage />} />
          <Route path="/cookies" element={<CookiesPage />} />
        </Routes>
      </main>

      <Footer onCookieSettings={() => setCookieSettingsOpen(true)} />
      <CookieConsent settingsOpen={cookieSettingsOpen} setSettingsOpen={setCookieSettingsOpen} />
    </BrowserRouter>
  );
}

export default App;
