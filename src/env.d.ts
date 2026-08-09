type Runtime = import('@astrojs/cloudflare').Runtime<{
  DATABASE_URL: string;
  ADMIN_PASSWORD: string;
}>;

declare namespace App {
  interface Locals extends Runtime {}
}
