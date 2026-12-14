import { ArrowUpRight, Check } from "lucide-react";
import Link from "next/link";

type Service = {
  title: string;
  href: string;
  image: string;
  body: string;
  price: string;
  details: string[];
};

export default function HomeServices({ services, english = false }: { services: Service[]; english?: boolean }) {
  return (
    <section id="services" aria-labelledby="services-title">
      <div className="luxe-container">
        <div className="service-index-heading">
          <h2 className="display" id="services-title">{english ? "Cleaning services" : "Våra städtjänster"}</h2>
          <Link href={english ? "/en/services" : "/tjanster"}>
            {english ? "All services" : "Alla tjänster"} <ArrowUpRight size={17} aria-hidden="true" />
          </Link>
        </div>
        <div className="service-index grid">
          {services.map((service) => (
            <Link href={service.href} key={service.href} className="service-entry">
              <div className="service-photo">
                {/* Use the pre-sized local WebP variants without a remote image transform. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={service.image}
                  srcSet={`${service.image.replace('.webp', '-480.webp')} 480w, ${service.image.replace('.webp', '-768.webp')} 768w, ${service.image} 900w`}
                  sizes="(min-width: 1100px) 280px, (min-width: 640px) 48vw, 95vw"
                  width={900}
                  height={1125}
                  alt=""
                  loading="lazy"
                  decoding="async"
                />
              </div>
              <div className="service-entry-copy">
                <h3 className="display">{service.title} <ArrowUpRight size={20} aria-hidden="true" /></h3>
                <p>{service.body}</p>
                <ul>
                  {service.details.map((detail) => (
                    <li key={detail}><Check size={15} aria-hidden="true" />{detail}</li>
                  ))}
                </ul>
                <span>{service.price}</span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
