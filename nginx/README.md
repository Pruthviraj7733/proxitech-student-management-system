# Nginx gateway and static servers

Nginx 1.27 Alpine uses gateway.conf mounted by proxitech-nginx and site.conf copied by frontend/Dockerfile into each static image. Browser requests enter HTTP_PORT (9091), then port 80. The gateway forwards / to proxitech-website, strips /admin/ and /portal/ for their web servers and preserves /api/ and /health for proxitech-api:8080. site.conf serves assets and falls back to index.html.

After [environment setup](../docs/INSTALLATION.md), from the root run `bash ops/stack.sh reuse pull proxitech-nginx` and follow [deployment](../docs/DEPLOYMENT.md). Verify with `bash ops/stack.sh reuse exec -T proxitech-nginx nginx -t` and `python3 ops/routes.py`. Check [upstream diagnostics](../docs/TROUBLESHOOTING.md) on 502. Recreate the gateway after DNS or mount changes. Rebuild the three web images after site.conf changes.

There is no built-in TLS. Restrict access to an SSH tunnel or HTTPS terminator. Keep the upload cap, rate limiter and API path rules synchronized with backend endpoints. Do not enable logging of request bodies or cookies.
