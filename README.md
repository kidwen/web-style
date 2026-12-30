# StyleApp

<img src="https://github.com/kidwen/web-style/actions/workflows/angular.yml/badge.svg" alt="Workflow status badge" loading="lazy" height="20">

This project was generated with [Angular CLI](https://github.com/angular/angular-cli) version 8.2.2.

## Development server

Run `npm run start` for a dev server. Navigate to `http://localhost:4200/`. The app will automatically reload if you change any of the source files.

## Code scaffolding

Run `ng generate component component-name` to generate a new component. You can also use `ng generate directive|pipe|service|class|guard|interface|enum|module`.

## Build

Run `npm run build` to build the project. The build artifacts will be stored in the `dist/` directory. With angular@12 now defaults to production which saves teams some extra steps and helps to prevent accidental development builds in production!

## GitHub Pages

The `Angular CI and Pages` workflow checks pull requests targeting `dev`. Pushes to `dev` build and deploy the site to a custom domain using the official GitHub Pages Actions; no deployment branch is needed. The workflow can also be run manually on `dev`.

In repository **Settings → Pages**, set **Source** to **GitHub Actions**. If the `github-pages` environment restricts deployment branches, allow `dev` under **Settings → Environments → github-pages**.

For a custom subdomain, add a DNS CNAME record pointing to `kidwen.github.io` (without a URL scheme or path), enter the full subdomain under **Settings → Pages → Custom domain**, and enable **Enforce HTTPS** once available.

The production build uses `/` as its base href for hosting at the custom domain root. Before upload, `index.html` is copied to `404.html` so Angular can handle direct visits to application routes; these fallback responses still have HTTP status 404.

## Further help

To get more help on the Angular CLI use `ng help` or go check out the [Angular CLI README](https://github.com/angular/angular-cli/blob/master/README.md).
