# Plan

## Who it is for, and what it must do
An engineer or recruiter who arrives from a resume link. In the first ten seconds they should know the
name, the kind of engineer, and where the code is. If they stay, they should *understand* one system
well enough to ask about it in an interview. It must load fast and work on a phone.

## What I learned from other portfolios
I studied eight open-source portfolios before starting. Two shaped this one most: Naresh Khatri's
[3D keyboard](https://github.com/Naresh-Khatri/3d-portfolio), where one object stays on screen and carries the whole
page, and [ITom's drawn rooms](https://github.com/ITomPoland/portfolio-itom), a world held together by a single drawing
style. No code or artwork was taken from either.

What I kept: one persistent thing, one style, geometry made in code, all content in one file.
What I left out: loading screens, contact forms, skill percentages, testimonials, and any decoration that could sit on
anyone's site.

## The idea: a small city where every building is one of the systems, running
My work has no screenshots: gateways, indexes, order books. So each system becomes a building
whose *mechanism* is the real mechanism. Trains routed to the platform that already holds their cargo
is KV-cache-aware routing. Nobody needs the term to see why it is faster.

The city arrives whole. Scrolling takes it apart, one building at a time, from dawn to night, and it
comes back together, lit, at the end.

| Building | System | What the visitor does | Why it earns its place |
|---|---|---|---|
| Telephone exchange | Sprinklr IVR | Answer 1, 2, or don't | The only production work; goes first |
| Railway junction | PrefixGate | Switch the routing rule | Shows the cache hit rate change |
| Three terraces | vecdex | Drop a flag, watch the search | Shows why an index beats a scan |
| Harbour | orderflow | Guess the next price move | They discover the signal, then the fees |
| Library, 582 books | nyaya | Ask one of three real questions | Shows citing and refusing |
| 32-storey tower | Activation steering | Light the floors three ways | One floor per model layer |
| Warehouses | Network file system and course work | Take a server down | Shows failover |
| Kites over the park, and the sea | - | - | I'm from Surat. The only decoration |

## Look
- Colour: the sky is the palette. Dawn pink, mango, morning blue, lilac, sea green, gold, coral dusk,
  blue hour, night. The page background *is* the sky, so text always sits on flat colour.
- Type: Anek (Ek Type, Mumbai), one variable family with Latin and Devanagari drawn together.
- No cards, no glow, no gradients on text, no section numbers.

## Build
three.js and TypeScript, bundled with Vite. No React: the page is a document plus one canvas. No
models, textures or video: all geometry is code, merged per building. The camera measures each building
and fits it to the free space on the screen, so nothing is framed by hand. Text is HTML, readable before and
without the canvas. Reduced motion, keyboard and phones are designed in, not patched on.
