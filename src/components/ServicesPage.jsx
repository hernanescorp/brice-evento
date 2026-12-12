import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import portfolioImages from "../data/portfolio-images.json";
import "./ServicesPage.css";

const cover = { id: 12, alt: "Pintura de una pareja de novios junto a un arroyo, rodeada de vegetación" };
const photographs = {
  "live-art": { id: 8, alt: "Ilustración en acuarela de dos invitados a una boda" },
  "obra-novios": { id: 13, alt: "Pintura de una pareja de novios en un bosque" },
  marcasitios: { id: 18, alt: "Marcasitios ilustrados en acuarela sobre un plato del banquete" },
  "encargos-personalizados": { id: 21, alt: "Retrato de familia en acuarela con un paisaje al fondo" },
};

function ServiceImage({ photo, priority = false }) {
  const { image, images } = portfolioImages[photo.id];
  const { width, height } = images.find(({ url }) => url === image);

  return (
    <figure className="services-editorial__image">
      <img
        src={image}
        srcSet={images.map(({ url, width: pixels }) => `${url} ${pixels}w`).join(", ")}
        sizes="(max-width: 760px) calc(100vw - 40px), (max-width: 1320px) 48vw, 630px"
        width={width}
        height={height}
        alt={photo.alt}
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : undefined}
        decoding={priority ? undefined : "async"}
      />
    </figure>
  );
}

export default function ServicesPage({ services }) {
  const chapters = useRef(null);
  const [active, setActive] = useState(services[0].id);

  useEffect(() => {
    if (!("IntersectionObserver" in window)) return;
    const panels = [...chapters.current.children];

    const reveal = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        target.classList.add("services-editorial__chapter--visible");
        reveal.unobserve(target);
      }
    }, { threshold: 0.1 });

    const navigation = new IntersectionObserver((entries) => {
      const current = entries.find(({ isIntersecting }) => isIntersecting);
      if (current) setActive(current.target.id);
    }, { rootMargin: "-40% 0px -45% 0px" });

    for (const panel of panels) {
      reveal.observe(panel);
      navigation.observe(panel);
    }
    return () => {
      reveal.disconnect();
      navigation.disconnect();
    };
  }, []);

  return (
    <div className="services-editorial">
      <section className="services-editorial__intro" aria-labelledby="services-title">
        <div className="services-editorial__lead">
          <p className="eyebrow">Servicios</p>
          <h1 id="services-title">Cuatro formas de convertir el momento en <em>arte.</em></h1>
          <p>
            Puedes elegir Live Art para invitados, una obra pintada de los novios,
            marcasitios ilustrados o un encargo personalizado creado a medida.
          </p>
        </div>
        <ServiceImage photo={cover} priority />
      </section>

      <nav className="services-editorial__index" aria-label="Navegación por servicios">
        <ol>
          {services.map((service) => (
            <li key={service.id}>
              <Link to={`/servicios#${service.id}`} aria-current={active === service.id ? "location" : undefined}>
                <span>{service.number}</span>
                <span>{service.title}</span>
              </Link>
            </li>
          ))}
        </ol>
      </nav>

      <div className="services-editorial__chapters" ref={chapters}>
        {services.map((service) => (
          <section
            className="services-editorial__chapter"
            key={service.id}
            id={service.id}
            aria-labelledby={`service-title-${service.id}`}
          >
            <ServiceImage photo={photographs[service.id]} />
            <div className="services-editorial__copy">
              <h2 id={`service-title-${service.id}`}>{service.title}</h2>
              <p className="services-editorial__summary">{service.summary}</p>
              {service.details.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
              <div className="services-editorial__actions">
                {service.emailCta ? (
                  <a className="button button-primary" href="mailto:miriart.studio@gmail.com">Escribir email</a>
                ) : (
                  <Link className="button button-primary" to="/contacto#formulario">Pedir informacion</Link>
                )}
                <Link className="text-link" to={service.portfolioTo}>{service.portfolioLabel}</Link>
              </div>
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
