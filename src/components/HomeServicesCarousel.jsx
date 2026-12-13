import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import "./HomeServicesCarousel.css";

const featured = { "live-art": 8, "obra-novios": 13, marcasitios: 18, "encargos-personalizados": 21 };

function ServicePhoto({ artwork }) {
  const [failure, setFailure] = useState(null);
  const failed = failure?.image === artwork?.image;
  const fallback = artwork?.fallbackImage;
  const source = failed
    ? fallback && fallback !== artwork.image && failure.source !== fallback ? fallback : null
    : artwork?.image;
  const variants = !failed && artwork?.images?.length
    ? [...new Map(artwork.images.map((image) => [image.width, image])).values()]
    : [];
  const dimensions = variants.find(({ url }) => url === source);

  return (
    <div className="home-services__photo">
      {source && (
        <img
          src={source}
          srcSet={variants.length > 1 ? variants.map(({ url, width }) => `${url} ${width}w`).join(", ") : undefined}
          sizes="(max-width: 560px) 82vw, (max-width: 900px) 43vw, (max-width: 1199px) 30vw, 350px"
          width={dimensions?.width}
          height={dimensions?.height}
          loading="lazy"
          decoding="async"
          alt=""
          onError={() => setFailure({ image: artwork.image, source })}
        />
      )}
    </div>
  );
}

function Arrow({ direction }) {
  return (
    <svg viewBox="0 0 24 24" width="21" height="21" fill="none" aria-hidden="true">
      <path d={direction < 0 ? "M20 12H4m0 0 6-6m-6 6 6 6" : "M4 12h16m0 0-6-6m6 6-6 6"} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function HomeServicesCarousel({ services, artworks }) {
  const track = useRef(null);
  const [position, setPosition] = useState({ ratio: 1, start: 0 });

  useEffect(() => {
    const element = track.current;
    function measure() {
      const { scrollLeft, scrollWidth, clientWidth } = element;
      setPosition({
        ratio: clientWidth / scrollWidth,
        start: Math.max(0, Math.min(scrollWidth - clientWidth, scrollLeft)) / scrollWidth,
      });
    }

    measure();
    const resize = new ResizeObserver(measure);
    resize.observe(element);
    element.addEventListener("scroll", measure, { passive: true });

    const reveal = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        target.classList.add("home-services__card--visible");
        reveal.unobserve(target);
      }
    }, { threshold: 0.18 });
    for (const card of element.children) reveal.observe(card);

    return () => {
      resize.disconnect();
      reveal.disconnect();
      element.removeEventListener("scroll", measure);
    };
  }, []);

  function move(direction) {
    const element = track.current;
    const { scrollLeft, scrollWidth, clientWidth } = element;
    const end = scrollWidth - clientWidth;
    const origin = element.firstElementChild.offsetLeft;
    const stops = Array.from(element.children, (card) => Math.min(end, card.offsetLeft - origin));
    const target = direction > 0
      ? stops.find((stop) => stop > scrollLeft + 2) ?? end
      : stops.findLast((stop) => stop < scrollLeft - 2) ?? 0;
    element.scrollTo({ left: target });
  }

  function handleKey(event) {
    if (event.target !== track.current || !["ArrowLeft", "ArrowRight"].includes(event.key)) return;
    event.preventDefault();
    move(event.key === "ArrowLeft" ? -1 : 1);
  }

  const canGoBack = position.start > 0.001;
  const canGoForward = position.start + position.ratio < 0.999;

  return (
    <section className="home-services" aria-labelledby="home-services-title">
      <header className="home-services__header">
        <h2 id="home-services-title">Servicios</h2>
        <div className="home-services__navigation">
          <Link className="text-link" to="/contacto">Consultar fecha</Link>
          <div className="home-services__buttons">
            <button type="button" aria-label="Servicio anterior" aria-controls="home-services-track" aria-disabled={!canGoBack} onClick={() => canGoBack && move(-1)}>
              <Arrow direction={-1} />
            </button>
            <button type="button" aria-label="Servicio siguiente" aria-controls="home-services-track" aria-disabled={!canGoForward} onClick={() => canGoForward && move(1)}>
              <Arrow direction={1} />
            </button>
          </div>
        </div>
      </header>

      <ul className="home-services__track" id="home-services-track" ref={track} tabIndex={0} aria-label="Desplazar servicios" onKeyDown={handleKey}>
        {services.map((service) => {
          const artwork = artworks.find(({ id }) => id === featured[service.id])
            ?? artworks.find((item) => item.service === service.id && item.image);
          return (
            <li className="home-services__card" key={service.id}>
              <ServicePhoto key={artwork?.id} artwork={artwork} />
              <h3>{service.title}</h3>
              <p>{service.summary}</p>
              <Link className="home-services__link" to={service.portfolioTo}>
                {service.portfolioLabel}
                <span aria-hidden="true">↗</span>
              </Link>
            </li>
          );
        })}
      </ul>

      <div className="home-services__progress" aria-hidden="true">
        <span style={{ width: `${position.ratio * 100}%`, left: `${position.start * 100}%` }} />
      </div>
    </section>
  );
}
