import subprocess

config = """server {
    server_name voteraction.thefreelance.in 34.131.27.80;

    # Unlimited body size for large Electoral Roll ZIP files
    client_max_body_size 0;
    client_body_timeout 3600s;

    # Direct fast static downloads with byte-range resume support for APK and EXE
    location /apps/ {
        alias /var/www/voteraction/public/apps/;
        sendfile on;
        tcp_nopush on;
        tcp_nodelay on;
        keepalive_timeout 65;
        expires 7d;
        add_header Cache-Control "public, no-transform";
    }

    # High performance direct service worker & manifest
    location = /sw.js {
        alias /home/hello/voteraction/public/sw.js;
        add_header Content-Type "application/javascript; charset=utf-8";
        add_header Cache-Control "no-cache, no-store, must-revalidate";
        add_header Service-Worker-Allowed "/";
    }

    location = /manifest.json {
        alias /home/hello/voteraction/public/manifest.json;
        add_header Content-Type "application/json; charset=utf-8";
        add_header Cache-Control "public, max-age=86400";
    }

    location / {
        proxy_pass http://127.0.0.1:3005;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;

        # Streaming support for large uploads & long OCR tasks
        proxy_request_buffering off;
        proxy_read_timeout 3600s;
        proxy_connect_timeout 3600s;
        proxy_send_timeout 3600s;
    }

    listen 443 ssl; # managed by Certbot
    ssl_certificate /etc/letsencrypt/live/voteraction.thefreelance.in/fullchain.pem; # managed by Certbot
    ssl_certificate_key /etc/letsencrypt/live/voteraction.thefreelance.in/privkey.pem; # managed by Certbot
    include /etc/letsencrypt/options-ssl-nginx.conf; # managed by Certbot
    ssl_dhparam /etc/letsencrypt/ssl-dhparams.pem; # managed by Certbot
}

server {
    if ($host = voteraction.thefreelance.in) {
        return 301 https://$host$request_uri;
    } # managed by Certbot

    listen 80;
    server_name voteraction.thefreelance.in 34.131.27.80;
    return 404; # managed by Certbot
}
"""

with open("/tmp/nginx_voteraction", "w") as f:
    f.write(config)

subprocess.run(["sudo", "cp", "/tmp/nginx_voteraction", "/etc/nginx/sites-available/voteraction"], check=True)
subprocess.run(["sudo", "/usr/sbin/nginx", "-t"], check=True)
subprocess.run(["sudo", "systemctl", "reload", "nginx"], check=True)
print("NGINX RELOADED SUCCESSFULLY")
