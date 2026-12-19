export default function About(){
return <>
<section className={"about-section update-section"} id={"about-section"} aria-labelledby={"about-title"}>{"\n"}<div className={"update-heading"}><p className={"eyebrow"}>{"THE MAN BEHIND THE CODE"}</p><h2 id={"about-title"}>{"About me"}</h2></div>{"\n"}<div className={"about-panel"}><div className="about-photo-stage" data-hero-tilt><img className="about-photo-card" src={"assets/about-collage.webp"} width={"920"} height={"920"} alt={"Collage of Kenyang’s interests and projects"} loading={"lazy"} /></div><div className={"about-card"}><h3>{"Engineer, mentor, musician."}</h3><p>{"I’m a first-generation CS student at SNHU, minoring in robotics. Outside of class, I mentor students and play piano, guitar, and drums."}</p>
<div style={{ margin: ".95rem 0 1.05rem", display: "flex", flexWrap: "wrap", gap: "12px" }}>
  <a className="portfolio-btn" href="https://kenyang-bookshelf.kenyanglual.chatgpt.site/" style={{ gap: ".55rem", border: "2px solid var(--comic-ink, #171219)", borderRadius: "10px", boxShadow: "2px 3px 0 var(--comic-ink, #171219)", textDecoration: "none" }}>
    <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 7C9 4 5 4 2.5 5v14c3-1 6.5-1 9.5 2 3-3 6.5-3 9.5-2V5C19 4 15 4 12 7Zm0 0v14" />
    </svg>
    My Bookshelf
  </a>
  <a className="portfolio-btn" href="https://kenyang-watchlist.kenyanglual.chatgpt.site/" target="_blank" rel="noopener noreferrer" style={{ gap: ".55rem", border: "2px solid var(--comic-ink, #171219)", borderRadius: "10px", boxShadow: "2px 3px 0 var(--comic-ink, #171219)", textDecoration: "none" }}>
    <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m10 9 5 3-5 3Z" />
    </svg>
    My Watchlist
  </a>
</div>
<ul className={"compact-tags"}><li>{"SNHU · Class of "}<span className={"year-readable"}>{"2027"}</span><span className={"year-display"} aria-hidden={"true"}>{"2X27"}</span></li><li>{"Manchester, NH"}</li></ul></div></div></section>
</>;
}
