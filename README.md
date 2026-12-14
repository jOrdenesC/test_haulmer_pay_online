# TUU Pay Online

API en Express que crea un intento de pago en [TUU](https://developers.tuu.cl/docs/payment-intent). No guarda nada en base de datos.

El account id y la secret key se leen del `.env`. La firma se calcula en el servidor y no sale en la respuesta.

## Requisitos

- Node.js 18 o superior

## Configuración

```bash
npm install
cp .env.example .env
```

Completa `.env`:

| Variable | Uso |
| --- | --- |
| `TUU_ACCOUNT_ID` | Account id del comercio |
| `TUU_SECRET_KEY` | Secret key. No la subas al repositorio |
| `TUU_PAYMENT_URL` | URL de TUU |
| `PORT` | Puerto local. Por defecto `3000` |

Producción:

```text
https://core.payment.haulmer.com/api/v1/payment
```

Integración:

```text
https://frontend-api.payment.haulmer.dev/v1/payment
```

## Arranque

```bash
npm start
```

La API queda en `http://localhost:3000`.

## Crear un pago

`POST /createPayment`

```json
{
  "amount": 19990,
  "reference": "VENTA-001",
  "email": "mia@ejemplo.cl",
  "firstName": "Mia",
  "lastName": "Piamonte",
  "phone": "+56912345678",
  "description": "Pack de prueba",
  "shopName": "Mi tienda",
  "urlCallback": "https://tu-dominio.cl/pago/aviso",
  "urlCancel": "https://tu-dominio.cl/pago/cancelado",
  "urlComplete": "https://tu-dominio.cl/pago/exito"
}
```

`description` es opcional. `amount` va en CLP, sin separador de miles. `reference` tiene que ser distinta en cada pago.

La respuesta es la que devuelve TUU. En la consola aparece `Generated signature`.

Si falta un campo, responde `400` con la lista en `fields`.
