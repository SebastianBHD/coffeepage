# Lacorso

Tienda online de un tostador de café ficticio de Montevideo. Cada café lleva el nombre de un barrio y su propia bandera geométrica. Rediseño completo de una práctica de 2024.

Es una demostración: no cobra ni guarda datos personales.

```bash
npm install
npm run dev
```

## Qué tiene

- Catálogo con filtros, ficha con dirección propia (`?cafe=palermo`), carrito que se recuerda, suscripción y compra simulada.
- Bolsas modeladas en Three.js, con etiquetas dibujadas en canvas (`src/bag.ts`, `src/label.ts`).
- La cinta rosa se dibuja con el scroll (`src/motion.tsx`).

Las imágenes de `public/bolsas` salen de `estudio.html`, que solo se usa en desarrollo.

## Créditos

Fotos:

- `cerezas` y `secado`: StockSnap, licencia CC0 ([1](https://stocksnap.io/photo/red-coffee-O97MUX3RBS), [2](https://stocksnap.io/photo/coffee-bean-418RUBKWQR)).
- `local`, `tueste` y `taza`: Unsplash, licencia Unsplash.

Las texturas de papel se generan con `node scripts/texturas.mjs`.

Tipografía: Archivo, licencia OFL.
