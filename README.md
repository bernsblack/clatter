# Clatter

A pass-and-play dice game for one phone. Plain HTML, CSS and JavaScript, with no build step.

## Leaderboard

Scores, saved players and winner selfies are kept in the browser on the device (localStorage and IndexedDB). Nothing is uploaded. Use Back up on the leaderboard to keep a copy.

## Host it on GitHub Pages

1. Push these files to the root of the `main` branch.
2. In the repository, open Settings, then Pages. Choose "Deploy from a branch", `main`, `/ (root)`, and save.
3. Open `https://<username>.github.io/<repository>/` on your phone.

Then install it: on iPhone, open it in Safari and use Share, Add to Home Screen. On Android, use Chrome's menu, Install app.

## Run it locally

    python3 -m http.server 8000

Service workers need HTTPS or localhost.
