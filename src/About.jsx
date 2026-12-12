export default function About(){
return <>
<section className={"about-section update-section"} id={"about-section"} aria-labelledby={"about-title"}>{"\n"}<div className={"update-heading"}><p className={"eyebrow"}>{"THE PERSON BEHIND THE CODE"}</p><h2 id={"about-title"}>{"About me"}</h2></div>{"\n"}<div className={"about-panel"}><img src={"assets/about-collage.webp"} width={"920"} height={"920"} alt={"Collage of Kenyang’s interests and projects"} loading={"lazy"} /><div className={"about-card"}><h3>{"Engineer, mentor, musician."}</h3><p>{"I’m a first-generation CS student at SNHU, minoring in robotics. Outside of class, I mentor students and play piano, guitar, and drums."}</p><ul className={"compact-tags"}><li>{"SNHU · Class of "}<span className={"year-readable"}>{"2027"}</span><span className={"year-display"} aria-hidden={"true"}>{"2X27"}</span></li><li>{"Manchester, NH"}</li></ul></div></div></section>
</>;
}
