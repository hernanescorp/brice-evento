import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";

function Hero() {
  const media = useRef(null);
  const [posterLoaded, setPosterLoaded] = useState(false);
  const [loadVideo, setLoadVideo] = useState(false);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!posterLoaded) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const reducedData = window.matchMedia("(prefers-reduced-data: reduce)");
    let visible = false;
    function update() {
      const allowed = visible && !reducedMotion.matches && !reducedData.matches && !navigator.connection?.saveData;
      setLoadVideo(allowed);
      if (!allowed) setPlaying(false);
    }

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    });
    observer.observe(media.current);
    reducedMotion.addEventListener("change", update);
    reducedData.addEventListener("change", update);
    return () => {
      observer.disconnect();
      reducedMotion.removeEventListener("change", update);
      reducedData.removeEventListener("change", update);
    };
  }, [posterLoaded]);

  return (
    <section className="hero">
      <div className="hero-content">
        <p className="eyebrow">Pintura en directo para bodas y eventos</p>

        <h1>Miriart Studio</h1>

        <p className="hero-description">
          Miriam transforma tu celebracion en un recuerdo especial. Personas,
          emociones y pequeños detalles cobran vida en obras unicas, creadas
          con una mirada sensible, colorida y muy personal.
        </p>

        <div className="hero-actions">
          <Link className="button button-primary" to="/contacto">
            Consultar disponibilidad
          </Link>

          <Link className="text-link" to="/servicios">
            Ver servicios
          </Link>
        </div>
      </div>

      <div className="hero-feature">
        <div className="featured-artwork hero-media" ref={media}>
          <img
            src="/images/hero-live-painting.webp"
            alt="Miriam pintando una obra en directo"
            width={800}
            height={1422}
            fetchPriority="high"
            onLoad={() => setPosterLoaded(true)}
            onError={() => setPosterLoaded(true)}
          />
          {loadVideo && (
            <video
              className={playing ? "is-playing" : undefined}
              src="/videos/hero-live-painting.mp4"
              autoPlay
              muted
              loop
              playsInline
              preload="none"
              aria-hidden="true"
              onPlaying={() => setPlaying(true)}
              onError={() => setPlaying(false)}
            />
          )}
        </div>

        <div className="featured-caption">
          <span>Live painting</span>
          <strong>Un recuerdo para los invitados</strong>
          <small>Bodas, fiestas privadas y celebraciones especiales</small>
        </div>
      </div>
    </section>
  );
}

export default Hero;
