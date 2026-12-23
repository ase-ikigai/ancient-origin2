---
name: apple-like-animation
description: How everything on The Ancient Origins site moves, in the manner of Apple's software - smooth, glass-like, natural motion with one shared set of curves and springs. Use this skill whenever you add or change anything a person sees or touches on this site (a page, menu, drawer, card, button, picture, notification, loading state or scene), and whenever the user says something feels cheap, abrupt, jumpy, laggy, plain or "pops up", or asks for something smooth, premium, polished, glassy or Apple-like, even if they never say the word animation.
---

# Apple-like animation

The owner's complaint this answers: "the feel of the app feels too cheap: when a category is clicked, it just transfers to the next thing, when the home page loads, it just pops up like a ghost." Nothing should appear, vanish or change place without showing where it came from or went.

## Why Apple's motion feels right

From the owner's notes. They describe how it feels and give no engineering method, or measurements beyond the refresh rates, so the numbers further down are this site's own choices.

1. **Attention to detail.** Polish comes from the small movements met every day: opening, scrolling, switching. Refine those before adding anything showy.
2. **Made for the device.** Apple designs the hardware and software together. We can't, so animate only what every device does cheaply.
3. **Fluid at 60 as well as 120.** Pro iPhones run at 120 Hz and regular ones at 60, and both feel fluid. A movement must look right at 60 frames a second.
4. **Easing like the real world.** Things start, speed up, and slow down as they stop. Nothing moves at a constant speed.
5. **Consistent everywhere.** The same action moves the same way on every page, so people can predict it.
6. **Part of the experience, not decoration.** Motion should make the site feel effortless. If it makes someone wait, it is working against that.

## The values

Use these, and don't invent new ones: consistency is most of the effect. They live in `frontend/src/lib/motion.js` for framer-motion and at the end of `frontend/src/index.css`.

| What moves | Use |
| --- | --- |
| Answers a press, or arrives on screen | `GLIDE` / `var(--ao-glide)`, 0.35 to 0.8 s |
| May be interrupted (menus, tabs, boxes) | `SPRING`, no bounce |
| A small thing that lands (parcel, badge, jewel) | `LAND`, a little bounce |
| Starts and ends on screen, or dissolves | `var(--ao-ease)`, slow-fast-slow |
| Pressed | scale to 0.965 in 0.12 s, then glides back |
| Leaving | about half as long as arriving |

Bounce is for small, light things. A page or a drawer that bounces feels like a toy.

## What is already there

Look here first; most needs are met without new code.

- **Going to another page:** `GlideRouter` dissolves one page into the next and holds the header still. Nothing to do for a new page.
- **A page arriving:** the direct children of a page's `.boutique` rise into place. Put `.ao-arrive` with a `key` on any part whose contents are swapped.
- **Scrolled to:** wrap it in `<Reveal i={n}>`, where `i` is its place in the row.
- **Photographs:** `<Photo>` develops once loaded. Product photographs never zoom: that is the owner's rule, and a test holds it.
- **A photograph growing into the next page:** `carry(img)` on press, and `data-piece` with the name `PIECE` on the other page.
- **Glass:** `data-glass` lets light follow the mouse across a surface; `data-glass="lean"` also tilts it. The element needs its own `position`. Buttons have this already.
- **Glass bars and panels:** `.ao-sheen` for a bar, and `.ao-surface` inside it for a panel.

## Making a new movement

1. Say where the thing comes from. A menu grows from its button (`transform-origin`), a drawer slides from its edge, a photograph grows from its card. If there is no answer, a plain fade is right.
2. Animate `transform` and `opacity` only. Changing width, top or blur on every frame makes phones stutter. An accordion's height is the one exception in use here.
3. Never hold anyone up. The page answers a press at once, and content can be used while it settles. A full-screen scene such as Prema's delivery must be skippable by a press and by Escape.
4. Stagger by about 0.05 s and stop counting after 8, so a long list isn't slow.
5. Follow the mouse through CSS variables, not React state, so that nothing re-renders while it moves.
6. Honour "reduce motion". Show the finished state straight away: `useReducedMotion()` in React, or the media query at the end of `index.css`.
7. Say it in a test: what it shows at the end, that it can be skipped, and that it is still with less motion.

## Traps met on this site

- A `transform` on a parent makes `position: fixed` inside it follow the parent. Parts holding something fixed only fade.
- An element with a `view-transition-name`, or a parent with its own `backdrop-filter`, stops glass inside it from blurring the page. Name things only during the change (`data-gliding`), and put a bar's glass on its `::before`.
- Two elements with the same `view-transition-name` cancel the whole dissolve.
- `animation-fill-mode: both` leaves a transform behind after it ends. Use `backwards`.
- Tailwind can't tell whether an arbitrary `ease-[cubic-bezier(...)]` is for a transition or an animation, and drops it. Use `.ao-glides`.

## Before calling it done

Watch it as well as reading it: take several frames through the movement, on a wide screen and at 390 px, in a light and a dark theme, and once with reduced motion. Ask whether it would still be pleasant the hundredth time. If not, make it shorter or smaller.
