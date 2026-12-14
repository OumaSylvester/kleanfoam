########################################
#  FRONTEND (React)
########################################
server {
    server_name kleanfoam.com www.kleanfoam.com;

     # Block hidden files
    location ~ /\.(?!well-known) {
        deny all;
        access_log off;
        log_not_found off;
    }

    location / {
        limit_req zone=one burst=20 nodelay;
        root /var/www/dev-kobe-frontend/build;
        try_files $uri $uri/ /index.html;
    }

    listen 443 ssl; # managed by Certbot
   

}

########################################
# Backend (Django - port 8000)
########################################
server {
    server_name api.kleanfoam.com;

     # Block hidden files
    location ~ /\.(?!well-known) {
        deny all;
        access_log off;
        log_not_found off;
    }


    location /ws/ {
        proxy_pass http://localhost:8000;
        proxy_http_version 1.1;

        # Forward WebSocket upgrade headers
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";

        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;

        # Keep alive settings for long-lived WS connections
        proxy_read_timeout 86400s;
        proxy_send_timeout 86400s;
        proxy_buffering off;
    }
 location / {
        limit_req zone=one burst=20 nodelay;
        proxy_pass http://localhost:8000;
        #proxy_pass http://dev-admin:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header Connection "";
    }

    location /files/ {
        alias /root/kleanfoam-backend/files/;

        access_log off;
        autoindex off;

         # Optional: force browser download
        #add_header Content-Disposition 'attachment';

          # Optional: allow large files
         client_max_body_size 100M;
    }



    listen 443 ssl; # managed by Certbot

}
