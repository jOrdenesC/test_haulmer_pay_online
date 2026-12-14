// Carga el account id y la secret key desde el .env
require('dotenv').config();

const express = require('express');
const crypto = require('crypto');

if (!process.env.TUU_ACCOUNT_ID || !process.env.TUU_SECRET_KEY || !process.env.TUU_PAYMENT_URL) {
  console.error('Missing .env values');
  process.exit(1);
}

const app = express();

// Express lee el JSON del body
app.use(express.json());

// Ordena los campos x_ y pega el nombre con el valor, sin espacios
function sign(fields, secretKey) {
  const message = Object.keys(fields)
    .filter((field) => field.startsWith('x_'))
    .sort()
    .map((field) => field + fields[field])
    .join('');

  return crypto.createHmac('sha256', secretKey).update(message).digest('hex');
}

// Crea el intento de pago y devuelve lo que responde TUU
app.post('/createPayment', async (req, res) => {
  const body = req.body || {};

  // Recibe el monto, la referencia y los datos del cliente en el body
  const requiredFields = [
    'amount',
    'reference',
    'email',
    'firstName',
    'lastName',
    'phone',
    'shopName',
    'urlCallback',
    'urlCancel',
    'urlComplete',
  ];

  const missing = requiredFields.filter((field) => body[field] === undefined || body[field] === '');

  if (missing.length) {
    return res.status(400).json({ error: 'Missing fields', fields: missing });
  }

  const amount = Number(body.amount);

  if (!Number.isFinite(amount) || amount <= 0) {
    return res.status(400).json({ error: 'Amount must be a number greater than 0' });
  }

  // Traduce el body a los nombres que usa la pasarela
  const payment = {
    x_account_id: process.env.TUU_ACCOUNT_ID,
    x_amount: amount,
    x_currency: 'CLP',
    x_customer_email: String(body.email),
    x_customer_first_name: String(body.firstName),
    x_customer_last_name: String(body.lastName),
    x_customer_phone: String(body.phone),
    x_reference: String(body.reference),
    x_shop_name: String(body.shopName),
    x_url_callback: String(body.urlCallback),
    x_url_cancel: String(body.urlCancel),
    x_url_complete: String(body.urlComplete),
  };

  // Agrega la descripción solo si viene en el body
  if (body.description) {
    payment.x_description = String(body.description);
  }

  // Firma el pago antes de enviarlo. La clave queda en el servidor
  payment.x_signature = sign(payment, process.env.TUU_SECRET_KEY);
  console.log('Generated signature:', payment.x_signature);

  try {
    // Pide el link en JSON y no redirige el navegador
    const tuuResponse = await fetch(process.env.TUU_PAYMENT_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-REDIRECT': 'false',
      },
      body: JSON.stringify(payment),
    });

    const text = await tuuResponse.text();
    let data = { response: text };

    try {
      data = JSON.parse(text);
    } catch (error) {
      // Devuelve el texto tal cual si TUU no manda JSON
    }

    res.status(tuuResponse.status).json(data);
  } catch (error) {
    res.status(502).json({ error: 'Could not create the payment in TUU' });
  }
});

const port = process.env.PORT || 3000;

app.listen(port, () => {
  console.log('API ready at http://localhost:' + port);
});
