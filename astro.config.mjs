// @ts-check
import { defineConfig, envField } from 'astro/config';
import wix from "@wix/astro";
import wixPages from "@wix/astro-pages";

import react from "@astrojs/react";
import tailwindcss from "@tailwindcss/vite";
import wixHostingAdapter from "@wix/astro-wix-hosting-adapter";

// https://astro.build/config
export default defineConfig({
  vite: { plugins: [tailwindcss()] },
  integrations: [wix(), wixPages(), react()],
  security: { checkOrigin: false },
  adapter: wixHostingAdapter(),

  image: {
    domains: ["static.wixstatic.com"],
  },

  output: "server",

  // Public PostHog project values (not secrets): inlined into the browser snippet. Set with
  // `wix env set`, pulled into .env.local with `wix env pull`.
  env: {
    schema: {
      PUBLIC_POSTHOG_PROJECT_TOKEN: envField.string({ context: "client", access: "public", optional: true }),
      PUBLIC_POSTHOG_HOST: envField.string({ context: "client", access: "public", default: "https://us.i.posthog.com" }),
    },
  },
});