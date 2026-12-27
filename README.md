# DateSense

[DateSense](https://beingmartinbmc.github.io/DateSense/) helps you read a dating conversation and decide what to say next. Upload screenshots or paste a transcript to get an AI assessment of interest, effort, momentum and ghosting risk. Scores are estimates.

- Browse, paste or drop up to 10 PNG, JPEG or WebP screenshots, up to 10 MB each. The browser resizes and converts them to JPEG one at a time.
- Paste up to 16,000 characters of text. Label speakers as `You:` and `Them:`.
- Read the verdict, confidence, signals, possible transactional behavior, next move and date ideas. Try eight reply tones and copy a suggestion.
- Open **Try sample chat** for a fictional example with prewritten replies. This works without a gateway key and uses no analysis quota.

## Privacy

Remove identifying details first. **Analyze chat** sends only the selected input mode through the AI gateway to OpenAI. The analysis requests all eight reply tones together. Switching tones uses the replies already in the report. DateSense keeps the latest report, including these suggestions, in the current tab’s session storage. Use **Clear this report** to remove it. Screenshot previews last in memory until replacement, clearing or reload. A daily usage counter uses local storage.

A share link contains the displayed archetype and verdict, scores, stage and momentum. It is readable by anyone with the link. Review the wording before sharing. Older links may already contain extra fields.

## Development

Use Node 22.12+ in the Node 22 series and npm. Run `npm ci` and `npm start`, then open [localhost:4200](http://localhost:4200/).

The Angular app uses standalone components, signals, native controls and a locally served [DM Sans font](public/fonts/OFL.txt). The report and prompt load on demand. Local builds default to an empty gateway key. Live analysis needs a configured gateway and client key. Never commit a key. A client-side key is visible in the browser and the gateway must enforce its own authorization and usage limits.

## Verification and deployment

- Run `npm test -- --watch=false` for the Vitest suite.
- Run `npm run build -- --base-href /DateSense/` for the GitHub Pages build. Output goes to `dist/DateSense/browser/`.
- [The workflow](.github/workflows/deploy.yml) injects the client key during CI and deploys pushes to `main`. Hash routes support direct links on Pages.
- [The link preview template](scripts/og-image.html) includes the command to regenerate `public/og-image.png`.
