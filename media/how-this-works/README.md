# Studio walkthrough

A 32-second silent, captioned motion explainer for the studio.
The scene artwork matches the website palette and uses the original typing-to-thinking companion sprite.
The artwork uses a graphite canvas, vermilion accents, and warm neutral paper.
The character image keeps its original colors and identity.
The first scene types, pauses, rests its chin, and reveals the thought with the idea pose.
The thought points down to the existing daily note section, rather than opening a popup.
The optional photo is explicitly an illustration, and the Instinct connection is explicitly planned.
The dated note is the real December 3, 2026 entry.

## Render

Install the exact dependencies in this directory with `npm install`.
The current workstation reuses an existing matching Remotion install through an ignored `node_modules` symlink as a convenience.
That symlink is not needed on another machine.
The isolated project copies only its own small `public` directory into the render bundle.
The render browser may need permission to download on its first run.
Generating the poster also requires FFmpeg on the command path.

```sh
npm run render
npm run poster
```

Native player captions live at `public/media/how-this-works.vtt`.
The player also includes a text transcript.
