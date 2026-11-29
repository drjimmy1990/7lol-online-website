module.exports = {
  apps: [
    {
      name: "7lol-online-web",
      cwd: "/www/wwwroot/7lol-online-website",
      script: "node_modules/next/dist/bin/next",
      args: "start -p 3070 -H 127.0.0.1",
      instances: 1,
      exec_mode: "fork",
      autorestart: true,
      max_memory_restart: "512M",
      env: {
        NODE_ENV: "production",
        PORT: 3000,
        COOKIE_SECURE: "true",
      },
    },
  ],
};
