// Turns content.ts into HTML at build time, so the whole page is readable before any script runs.
import { me, night, paper, questions, stops } from "./content";

const link = (l: { label: string; href: string }) => `<a href="${l.href}">${l.label}</a>`;
const play: Record<string, string> = {
  sprinklr: `<div class="row"><button data-act="1">1: Confirm</button><button data-act="2">2: Dispute</button><button data-act="0" class="quiet">Don’t answer</button></div>`,
  prefixgate: `<div class="row" role="group" aria-label="Routing rule"><button data-act="cache" aria-pressed="true">Follow the cargo</button><button data-act="turns" aria-pressed="false">Take turns</button></div>`,
  vecdex: `<div class="row"><button data-act="drop">Move the flag</button></div>`,
  orderflow: `<div class="row"><button data-act="up">Up</button><button data-act="down">Down</button></div>`,
  nyaya: `<div class="col" role="group" aria-label="Questions">${questions.map((q, i) => `<button data-act="${i}" class="ask">${q.q}</button>`).join("")}</div>`,
  steering: `<div class="row" role="group" aria-label="How hard to push"><button data-act="off" aria-pressed="false">No push</button><button data-act="all" aria-pressed="false">Every floor</button><button data-act="gated" aria-pressed="true">Around floor 16</button></div>`,
  works: `<div class="row" role="group" aria-label="File servers">${[1, 2, 3].map((n) => `<button data-act="${n - 1}" aria-pressed="true">Server ${n}</button>`).join("")}</div>`,
};
const first: Record<string, string> = {
  sprinklr: "Placing the call…", prefixgate: "Watching the first trains…", vecdex: "Looking…", orderflow: "Which side runs out first?",
  nyaya: "Pick a question.", steering: "", works: "",
};

export function page() {
  return `
<header class="bar">
  <a class="home" href="#top">${me.name}</a>
  <nav aria-label="Projects">${stops.map((s) => `<a href="#${s.id}">${s.nav}</a>`).join("")}<a href="#paper">On paper</a></nav>
</header>
<main>
  <div class="city">
    <div class="stage" id="stage" aria-hidden="true">${stops.map((s) => `<a class="tag" data-label="${s.id}" href="#${s.id}" tabindex="-1">${s.nav}</a>`).join("")}</div>
    <section id="top" class="stop hero" tabindex="-1"><div class="panel">
      <h1><span>${me.name.replace(" ", "<br>")}</span></h1>
      <p class="native"><span lang="hi">${me.native}</span> ${me.meaning}</p>
      <p class="lead">${me.what}</p>
      <p class="links">${me.links.map(link).join("")}<a href="mailto:${me.email}">Email</a></p>
      <p class="hint">${me.city}</p>
    </div></section>
    ${stops.map((s) => `
    <section id="${s.id}" class="stop" tabindex="-1" aria-label="${s.name ?? s.nav}"><div class="panel">
      <h2>${s.name ?? s.nav}</h2>
      <p class="strap">${s.title}</p>
      <p class="lead">${s.lead}</p>
      <div class="play" data-play="${s.id}">${play[s.id]}<p class="out">${first[s.id]}</p>${s.note ? `<p class="note">${s.note}</p>` : ""}</div>
      ${s.body.map((b) => `<p>${b}</p>`).join("")}
      <p class="tech">${s.tech}</p>
      ${s.code ? `<p class="links"><a href="${s.code}">Code on GitHub</a></p>` : ""}
    </div></section>`).join("")}
    <section id="night" class="stop" tabindex="-1"><div class="panel">
      <h2>${night.title}</h2><p class="lead">${night.text}</p>
      <p class="links list">${stops.map((s) => `<a href="#${s.id}">${s.nav}</a>`).join("")}</p>
    </div></section>
  </div>
  <section id="paper" class="paper" tabindex="-1">
    <h2>${paper.title}</h2>
    <div class="jobs">${paper.jobs.map((j) => `<article><p class="when">${j.when}</p><div><h3>${j.what}</h3><p class="role">${j.role}</p><p>${j.text}</p></div></article>`).join("")}</div>
    <div class="lists">
      <div><h3>Exams and contests</h3><dl>${paper.record.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join("")}</dl></div>
      <div><h3>What I work with</h3><dl>${paper.skills.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join("")}</dl></div>
    </div>
    <footer><a class="mail" href="mailto:${me.email}">${me.email}</a><p class="links">${me.links.map(link).join("")}<a href="https://github.com/Tathya1/itzzzme">How this site is built</a></p></footer>
  </section>
</main>`;
}
