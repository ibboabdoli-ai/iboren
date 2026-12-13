import Link from "next/link";
import { publicPageMetadata } from "../lib/siteMetadata";

export const metadata = publicPageMetadata("/avaonava", {
  title: "Ava o Nava Listener Club | Iboren",
  description: "The official home of Ava o Nava, a Persian-language music and listener community operated by Iboren in Sweden.",
});

const clubUrl = "https://bashgah.ibboabdoli.com/v2/club/";
const liveUrl = "https://radio.ibboabdoli.com/v2/";

export default function AvaONavaPage() {
  return (
    <main lang="en" style={{ background: "#15100e", color: "#fff4ea", minHeight: "100svh", padding: "clamp(28px, 7vw, 88px) clamp(18px, 5vw, 40px)", lineHeight: 1.65 }}>
      <div style={{ maxWidth: 760, margin: "0 auto" }}>
        <nav aria-label="Parent brand" style={{ marginBottom: "clamp(26px, 6vw, 60px)" }}>
          <Link href="/" style={{ color: "#ffbd91", textDecoration: "underline" }}>Iboren home</Link>
        </nav>
        <header style={{ borderBottom: "1px solid #6b4634", paddingBottom: 26 }}>
          <p style={{ color: "#ffbd91", fontWeight: 700, letterSpacing: ".14em", margin: "0 0 12px" }}>AVA O NAVA · LISTENER CLUB</p>
          <h1 style={{ color: "#fff4ea", fontSize: "clamp(2rem, 8vw, 4.5rem)", lineHeight: 1.05, margin: "0 0 20px" }}>Ava o Nava</h1>
          <p style={{ color: "#fff4ea", fontSize: "1.15rem", maxWidth: "55ch", margin: "0 0 14px" }}>Ava o Nava is a Persian-language music and listener community operated by Iboren in Sweden.</p>
          <p lang="fa" dir="rtl" style={{ color: "#ffdfca", textAlign: "right", marginTop: 16 }}>باشگاه آوا و نوا یک جامعهٔ فارسی‌زبان برای دوست‌داران موسیقی است و توسط ایبورن در سوئد اداره می‌شود.</p>
        </header>
        <section aria-labelledby="about-ava" style={{ padding: "28px 0", borderBottom: "1px solid #6b4634" }}>
          <h2 id="about-ava" style={{ color: "#fff4ea", marginTop: 0 }}>Music, picked together</h2>
          <p style={{ color: "#f4ded1", maxWidth: "62ch" }}>Listeners can request songs, see what is playing and what is next, and react to each other’s picks. The club is where the community takes part; the live page is where listeners can tune in when we are on air.</p>
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "12px 20px", paddingTop: 8 }}>
            <a href={clubUrl} style={{ display: "inline-block", padding: "10px 18px", background: "#ffad77", color: "#25130a", borderRadius: 12, fontWeight: 700, textDecoration: "none" }}>Open the listener club</a>
            <a href={liveUrl} style={{ color: "#ffbd91", textDecoration: "underline", padding: "10px 0" }}>Listen live</a>
          </div>
        </section>
        <section aria-labelledby="contact-ava" style={{ paddingTop: 28 }}>
          <h2 id="contact-ava" style={{ color: "#fff4ea", marginTop: 0 }}>About Iboren &amp; contact</h2>
          <p style={{ color: "#f4ded1" }}>Iboren is the operator of Ava o Nava. For club questions or brand inquiries, email <a href="mailto:hej@iboren.se" style={{ color: "#ffbd91", textDecoration: "underline", overflowWrap: "anywhere" }}>hej@iboren.se</a>.</p>
        </section>
      </div>
    </main>
  );
}
