# Strandloom authored coverage

From the repository root with Node 24:

```sh
npm ci --ignore-scripts --no-audit --no-fund --prefix tools/coverage
npm run test:coverage
```

Tests cover 116/116 lines and 333/341 branches (97.65%) in the authored editor, view, grooming model and preview server. The grooming model has full line and branch coverage. Editor regressions use jsdom and a renderer stand-in; the PNG test checks the application download path, not pixel rendering or GPU support. Preview requests run against an actual ephemeral loopback HTTP port.

Eight remaining defensive alternatives stay in the denominator: a missing shape input (controls are created before render), two unused dialog defaults, layer-add/delete limits and missing-WebGL PNG export protected by disabled buttons, a missing renderer or camera (created before draw), and the preview server's second containment check after path filtering. The suite verifies the disabled UI states without bypassing them.
