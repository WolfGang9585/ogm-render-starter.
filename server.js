// OG MISFITS – Full Stripe/Render server in ONE file
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import Stripe from "stripe";
import bodyParser from "body-parser";

dotenv.config();

const app = express();
app.use(cors());

// ✅ Health check for Render
app.get("/healthz", (req, res) => res.status(200).send("OK"));

// ✅ Success page
app.get("/success", (req, res) => {
  res.send(`
    <html>
      <body style="font-family:Arial; text-align:center; padding:40px;">
        <h1 style="color:#39FF14">✅ Payment Successful!</h1>
        <p>Thank you for supporting OG MISFITS. Your payment has been received.</p>
        <a href="/" style="display:inline-block; margin-top:20px; padding:10px 20px; background:#39FF14; color:#000; text-decoration:none; border-radius:5px;">Return Home</a>
      </body>
    </html>
  `);
});

// ✅ Cancel page
app.get("/cancel", (req, res) => {
  res.send(`
    <html>
      <body style="font-family:Arial; text-align:center; padding:40px;">
        <h1 style="color:red">❌ Payment Canceled</h1>
        <p>Your payment was not completed. You can try again anytime.</p>
        <a href="/" style="display:inline-block; margin-top:20px; padding:10px 20px; background:#BC13FE; color:#fff; text-decoration:none; border-radius:5px;">Return Home</a>
      </body>
    </html>
  `);
});

// ✅ Stripe setup
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: "2024-06-20",
});

// ✅ Checkout session creation
app.post("/create-checkout-session", express.json(), async (req, res) => {
  try {
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      line_items: [
        {
          price: process.env.STRIPE_PRICE_ID, // defined in Render env
          quantity: 1,
        },
      ],
      mode: "payment",
      success_url: `${req.protocol}://${req.get("host")}/success`,
      cancel_url: `${req.protocol}://${req.get("host")}/cancel`,
    });
    res.json({ url: session.url });
  } catch (err) {
    console.error("❌ Error creating checkout session:", err.message);
    res.status(500).json({ error: "Checkout session failed" });
  }
});

// ✅ Webhook (raw body required)
app.post(
  "/webhook",
  bodyParser.raw({ type: "application/json" }),
  (req, res) => {
    const sig = req.headers["stripe-signature"];
    const secret = process.env.STRIPE_WEBHOOK_SECRET;

    let event;
    try {
      event = stripe.webhooks.constructEvent(req.body, sig, secret);
    } catch (err) {
      console.error("❌ Webhook verification failed:", err.message);
      return res.status(400).send(`Webhook Error: ${err.message}`);
    }

    if (event.type === "checkout.session.completed") {
      const session = event.data.object;
      console.log(
        `✅ Payment complete: ${session.amount_total / 100} ${session.currency}`
      );
    } else {
      console.log(`ℹ️ Unhandled event: ${event.type}`);
    }

    res.json({ received: true });
  }
);

// ✅ Start server
const PORT = process.env.PORT || 10000;
app.listenconsole.log("🔑 ENV CHECK:");
console.log("STRIPE_SECRET_KEY:", process.env.STRIPE_SECRET_KEY ? "✅ Loaded" : "❌ Missing");
console.log("STRIPE_PUBLISHABLE_KEY:", process.env.STRIPE_PUBLISHABLE_KEY ? "✅ Loaded" : "❌ Missing");
console.log("STRIPE_PRICE_ID:", process.env.STRIPE_PRICE_ID ? "✅ Loaded" : "❌ Missing");
console.log("STRIPE_WEBHOOK_SECRET:", process.env.STRIPE_WEBHOOK_SECRET ? "✅ Loaded" : "❌ Missing");
(PORT, () => console.log(`🚀 OG MISFITS server running on ${PORT}`));
