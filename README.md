# Yourname — monochrome developer portfolio

A free, responsive portfolio with a live ASCII sculpture, animated typography, an interactive terminal, and three small project demos. Everything runs in the browser with HTML, CSS, and JavaScript. No build step, API keys, or external fonts.

[Live demo](https://port-example.vercel.app/) · [Download ZIP](https://github.com/ig-gopalofficial/yourname-portfolio/archive/refs/heads/main.zip) · [Fork on GitHub](https://github.com/ig-gopalofficial/yourname-portfolio/fork) · [Deploy with Vercel](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fig-gopalofficial%2Fyourname-portfolio)

![Yourname portfolio showing the monochrome ASCII sculpture](public/art/preview.jpg)

## Make it yours

1. Fork the repository or download and unzip it.
2. Open `public/index.html` in a text editor. Replace **Yourname**, **hello@example.com**, and the two GitHub URLs with your own details. Update the role, availability, bio, skills, and page description.
3. Edit the three links with `class="project"`. Replacing each `href` with your own URL automatically switches the card from a built-in demo to a normal link. Edit the cover, project title, description, and action text too.
4. Change the Y mark in `public/favicon.svg` and the matching `symbol` in `public/index.html`. Replace `public/art/preview.jpg` with your own 1200 × 630 social image. Set `og:image` to its full public URL once deployed.

The terminal reads your email, skills, and GitHub URL from the page. The clock shows the visitor’s local time.

## Preview and publish

Open `public/index.html` directly for a quick preview. To run the full Canvas renderer on a local server, run this command from the repository root.

```sh
python3 -m http.server 3000 --directory public
```

Open [localhost:3000](http://localhost:3000). To deploy from your own GitHub account, [import your fork on Vercel](https://vercel.com/new). Use **Other** as the framework preset and keep the repository root as the project root. The included `vercel.json` sets the output directory to `public` and adds security headers. For a different static host, publish the contents of `public/`.

## Things to try

- Use the **Motion** toggle in the header to pause or play animations. The site remembers your choice on this device.
- The sculpture cycles through three renderings. Move a pointer over the sculpture to reveal the stone. The arrows cycle through ASCII, halftone, and marble. When an arrow has focus, use the left and right keys.
- Open the terminal with **Ctrl K** or **⌘ K**. Type `help`, try `stack`, or use the up and down arrows to revisit commands. **Esc** closes it. Commands run only predefined page actions.
- Open **Layer Stack** to spread the panels, **Orbit** to change the rings, or **Knight Moves** to explore legal knight moves.

## Motion and performance

`motion.css` and `motion.js` handle entrances, scroll reveals, hover effects, and click feedback. The site starts with the operating system’s reduced motion setting. Turn Motion on to opt in. Update the rotating role descriptions in the `data-roles` attribute in `public/index.html`. Separate roles with a vertical bar. On devices reporting four or fewer logical processors, up to 4 GB of memory, or Data Saver, the lightweight mode groups animations and uses 640 px artwork. Offline previews also use the small prints.

`art.js` generates the full ASCII print in short batches. The canvas redraws during transitions and pointer interactions. Project cards take turns showing animated previews while they are on screen. To change the subject, replace `marble.webp` and both 640 px prints in `public/art/` together. The three included examples live in `demos.js`.

## License

The [MIT License](LICENSE) lets you modify, share, and use the template commercially. Keep the license notice with copies of the software. You can remove the visible repository link from your portfolio.

Geist and Geist Mono are bundled under their own SIL Open Font License files in [public/fonts](public/fonts). The original marble image and project illustrations were AI-generated for this design.
