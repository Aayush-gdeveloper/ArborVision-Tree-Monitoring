# Contributing

Thanks for helping improve ArborVision. Keep changes focused and describe user-visible behavior, data handling, and any setup changes in your pull request.

## Before opening a pull request

1. Open an issue for substantial changes so the expected behavior can be discussed.
2. Preserve the existing React/Vite dashboard behavior unless the change specifically updates it.
3. Never add API credentials, personal records, real GPS traces, databases, uploaded media, model weights, or generated analysis results.
4. Update documentation when routes, setup, data storage, risk logic, or model requirements change.
5. Check third-party licenses when adding dependencies or redistributing models/assets.

## Local checks

```bash
npm ci
npm run lint
npm run build
```

For backend edits, run a local API smoke check with a separate test dataset and model that you are authorized to use. Do not include real or private data in pull requests.

## Pull request notes

Include the purpose, key changes, verification performed, and any screenshots for UI changes. State clearly when a change affects storage paths, external services, data retention, or risk-score behavior.

