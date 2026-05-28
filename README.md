# Nito's Pizza - Plataforma Digital Completa
## Configurada para Railway

---

## Que incluye

| Modulo | Descripcion |
|--------|-------------|
| Landing Page | Pagina principal con promos, especialidades, info del negocio |
| Menu Digital | 52 productos, 10 categorias, carrito, pagos MercadoPago, WhatsApp |
| Reservaciones | Sistema de reservas con confirmacion |
| Admin Dashboard | CRUD productos/categorias, ordenes, estadisticas |
| POS (Punto de Venta) | Cobro, metodos de pago, notificaciones en tiempo real |
| Pagos en Linea | Integracion MercadoPago (Mexico) |
| Notificaciones Real-time | Socket.io integrado - ordenes web llegan al POS al instante |
| Footer | Copyright + Credito SynkData |

## Credenciales por Defecto

| Rol | Email | Password |
|-----|-------|----------|
| Admin | admin@nitopos.com | admin123 |
| Cajero | caja@nitopos.com | caja123 |

---

## Despliegue en Railway (Paso a Paso)

### Reglas de Oro (YA CONFIGURADAS en el codigo)

- **REGLA 1:** Nunca usar puerto fijo. Todo usa `process.env.PORT` - Railway lo asigna automaticamente.
- **REGLA 2:** Host siempre `0.0.0.0`. El servidor nunca usa localhost o 127.0.0.1.

### Paso 1: Crear cuenta en Railway

1. Ir a [railway.app](https://railway.app)
2. Crear cuenta con GitHub
3. Crear un **New Project**

### Paso 2: Desplegar desde GitHub

1. Subir este proyecto a un repositorio de GitHub
2. En Railway: **New Project > Deploy from GitHub repo**
3. Seleccionar el repositorio
4. Railway detecta automaticamente Next.js

### Paso 3: Agregar base de datos

1. En tu proyecto de Railway: **New > Database > Add PostgreSQL**
2. Railway crea automaticamente la variable `DATABASE_URL`
3. Ir a **Settings > Variables** y verificar que `DATABASE_URL` existe

### Paso 4: Configurar variables de entorno

En **Settings > Variables** del servicio web, agregar:

```
MERCADOPAGO_ACCESS_TOKEN=tu_access_token_aqui
MERCADOPAGO_PUBLIC_KEY=tu_public_key_aqui
NEXT_PUBLIC_APP_URL=https://tu-app.up.railway.app
NODE_ENV=production
```

**NO agregar PORT** - Railway lo asigna automaticamente.

### Paso 5: Cambiar Prisma a PostgreSQL

Si usas PostgreSQL (recomendado en Railway), edita `prisma/schema.prisma`:

```prisma
datasource db {
  provider = "postgresql"    // Cambiar de "sqlite" a "postgresql"
  url      = env("DATABASE_URL")
}
```

Hacer commit y push - Railway redplegara automaticamente.

### Paso 6: Verificar despliegue

1. Railway mostrara el logs del despliegue
2. Cuando veas: `[NITO'S] ✅ Servidor listo en http://0.0.0.0:XXXXX`
3. Tu app esta en: `https://tu-app.up.railway.app`

---

## Despliegue Alternativo: VPS (Ubuntu)

### 1. Instalar dependencias

```bash
sudo apt update && sudo apt upgrade -y
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs
sudo npm install -g pm2
```

### 2. Subir y configurar

```bash
cd /opt
sudo mkdir nitos-pizza && sudo chown $USER:$USER nitos-pizza
cd nitos-pizza
# Subir y descomprimir el ZIP
unzip nitos-pizza-platform.zip
npm install
```

### 3. Configurar .env

```bash
cp .env.example .env
nano .env
# Editar DATABASE_URL, MERCADOPAGO tokens, NEXT_PUBLIC_APP_URL
```

### 4. Inicializar BD y compilar

```bash
npx prisma generate
npx prisma db push
npx tsx prisma/seed.ts
npm run build
```

### 5. Ejecutar con PM2

```bash
PORT=3000 pm2 start "node server.ts" --name nitos-pizza
pm2 save
pm2 startup
```

### 6. Nginx (Reverse Proxy)

```nginx
server {
    listen 80;
    server_name tudominio.com;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

### 7. SSL

```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d tudominio.com
```

---

## Configurar MercadoPago

1. Ir a [mercadopago.com.mx/developers](https://www.mercadopago.com.mx/developers/panel)
2. Crear aplicacion
3. Copiar **Access Token** y **Public Key** de las credenciales
4. Pegar en variables de entorno:
   - `MERCADOPAGO_ACCESS_TOKEN=APP_USR-xxxx...`
   - `MERCADOPAGO_PUBLIC_KEY=APP_USR-xxxx...`

---

## Estructura del Proyecto

```
nitos-pizza/
├── server.ts               # Custom server: Next.js + Socket.io (un solo proceso)
├── railway-start.sh         # Script de inicio para Railway
├── railway.toml             # Config Railway
├── Procfile                 # Alt. config Railway
├── prisma/
│   ├── schema.prisma       # Esquema BD (SQLite o PostgreSQL)
│   └── seed.ts             # 52 productos + datos iniciales
├── src/
│   ├── app/
│   │   ├── page.tsx        # Pagina principal
│   │   ├── layout.tsx      # Layout global
│   │   └── api/            # API routes REST
│   │       ├── auth/       # Login/logout
│   │       ├── business/   # Config negocio
│   │       ├── categories/ # CRUD categorias
│   │       ├── dashboard/  # Estadisticas
│   │       ├── orders/     # CRUD ordenes + notif.
│   │       ├── products/   # CRUD productos
│   │       ├── payments/   # MercadoPago
│   │       └── internal/   # (Socket.io emit endpoint)
│   ├── components/
│   │   ├── digital-menu.tsx    # Menu digital + carrito
│   │   ├── pos-system.tsx      # Punto de Venta
│   │   ├── admin-dashboard.tsx # Panel admin
│   │   ├── landing.tsx         # Landing page
│   │   ├── reservations.tsx    # Reservaciones
│   │   └── ui/                 # shadcn/ui componentes
│   └── lib/
│       ├── api.ts          # Hooks API (TanStack Query)
│       ├── db.ts           # Prisma client
│       ├── notifications.ts # Socket.io emit helper
│       ├── store.tsx       # Estado global
│       └── providers.tsx   # React Query provider
├── public/                 # Archivos estaticos
└── package.json
```

---

## Datos del Negocio

- **Nombre:** Nito's Pizza
- **WhatsApp:** +52 1 951 461 8850
- **Facebook:** https://www.facebook.com/profile.php?id=100086304049257
- **Direccion:** Carretera Cristobal Colon km 30.1 crucero de Tlacolula, Tlacolula de Matamoros, Oaxaca, C.P. 70400
- **Colores:** Rojo #FE4F04, Crema #FFF8F0, Dorado #F5A623

---

## Soporte

Diseño y Software por [SynkData](https://synkdata.online)

© 2026 Nito's Pizza. Todos los derechos reservados. Hecho con amor en Oaxaca, Mexico.
