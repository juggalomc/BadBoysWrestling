
import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import multer from 'multer';
import axios from 'axios';
import dotenv from 'dotenv';
import Stripe from 'stripe';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

const upload = multer({ storage: multer.memoryStorage() });

async function startServer() {
  console.log('Starting server initialization...');
  console.log('Current directory:', __dirname);
  console.log('Node version:', process.version);
  console.log('Environment:', process.env.NODE_ENV);

  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ extended: true, limit: '50mb' }));

  app.get('/api/health', (req, res) => {
    console.log('Health check requested');
    res.json({ status: 'ok', time: new Date().toISOString(), env: process.env.NODE_ENV || 'development' });
  });

  const imagesDir = path.join(__dirname, 'public', 'images');
  console.log('Images directory:', imagesDir);
  const subfolders = ['roster_images', 'events', 'factions', 'tag_teams', 'championships', 'settings', 'uploads'];

  try {
    if (!fs.existsSync(imagesDir)) {
      fs.mkdirSync(imagesDir, { recursive: true });
    }
    subfolders.forEach(folder => {
      const folderPath = path.join(imagesDir, folder);
      if (!fs.existsSync(folderPath)) {
        fs.mkdirSync(folderPath, { recursive: true });
      }
    });
  } catch (err) {
    console.error('Error creating image directories:', err);
  }

  app.post('/api/upload-local', upload.single('image'), async (req, res) => {
    try {
      if (!req.file) return res.status(400).json({ error: 'No image provided' });
      const { folder = 'uploads', name } = req.body;
      const targetFolder = path.join(imagesDir, folder);
      
      if (!fs.existsSync(targetFolder)) {
        fs.mkdirSync(targetFolder, { recursive: true });
      }

      const fileName = `${name || Date.now()}_${Math.round(Math.random() * 1E9)}.webp`;
      const filePath = path.join(targetFolder, fileName);
      
      const { default: sharp } = await import('sharp');
      await sharp(req.file.buffer)
        .webp({ quality: 80 })
        .toFile(filePath);

      res.json({ url: `/images/${folder}/${fileName}` });
    } catch (error: any) {
      console.error('Upload error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/migrate-images', async (req, res) => {
    const { supabaseUrl, supabaseKey } = req.body;
    const url = supabaseUrl || process.env.VITE_SUPABASE_URL;
    const key = supabaseKey || process.env.VITE_SUPABASE_ANON_KEY;
    
    if (!url || !key) return res.status(400).json({ error: 'Supabase URL and Key are required.' });
    
    const { createClient } = await import('@supabase/supabase-js');
    const supabase = createClient(url, key);
    const results: string[] = [];
    const { default: sharp } = await import('sharp');

    async function downloadAndConvert(imgUrl: string, folder: string, filename: string): Promise<string | null> {
      try {
        const response = await axios.get(imgUrl, { responseType: 'arraybuffer' });
        const buffer = Buffer.from(response.data, 'binary');
        const targetFolder = path.join(imagesDir, folder);
        
        if (!fs.existsSync(targetFolder)) fs.mkdirSync(targetFolder, { recursive: true });
        
        const webpFilename = `${filename.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.webp`;
        const filePath = path.join(targetFolder, webpFilename);
        
        await sharp(buffer).webp({ quality: 80 }).toFile(filePath);
        return `/images/${folder}/${webpFilename}`;
      } catch (e) {
        console.error(`Failed to migrate image ${imgUrl}:`, e);
        return null;
      }
    }

    try {
      const { data: roster } = await supabase.from('roster').select('id, name, image_url');
      if (roster) {
        for (const item of roster) {
          if (item.image_url?.includes('ibb.co')) {
            const newUrl = await downloadAndConvert(item.image_url, 'roster_images', `roster_${item.id}`);
            if (newUrl) {
              await supabase.from('roster').update({ image_url: newUrl }).eq('id', item.id);
              results.push(`Migrated roster: ${item.name}`);
            }
          }
        }
      }
      res.json({ success: true, migrated: results });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.use('/images', express.static(path.join(__dirname, 'public', 'images')));

  app.get('/api/admin/export-images', async (req, res) => {
    try {
      const { default: AdmZip } = await import('adm-zip');
      const zip = new AdmZip();
      
      if (fs.existsSync(imagesDir)) {
        zip.addLocalFolder(imagesDir);
        const buffer = zip.toBuffer();
        
        res.set('Content-Type', 'application/zip');
        res.set('Content-Disposition', 'attachment; filename=bbw_images_export.zip');
        res.send(buffer);
      } else {
        res.status(404).json({ error: 'Images directory not found' });
      }
    } catch (error: any) {
      console.error('Export error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // --- Newsletter & Payments ---
  
  app.post('/api/newsletter/subscribe', async (req, res) => {
    const { email } = req.body;
    if (!email) return res.status(400).json({ error: 'Email is required' });
    
    try {
      const { createClient } = await import('@supabase/supabase-js');
      const supabase = createClient(process.env.VITE_SUPABASE_URL!, process.env.VITE_SUPABASE_ANON_KEY!);
      const { error } = await supabase.from('newsletter_subscribers').upsert({ email, is_active: true }, { onConflict: 'email' });
      if (error) throw error;
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/payments/create-stripe-session', async (req, res) => {
    const { type, eventId, userId, userEmail } = req.body;
    const stripeKey = process.env.STRIPE_SECRET_KEY;
    
    if (!stripeKey) return res.status(500).json({ error: 'Stripe is not configured' });
    
    const stripe = new Stripe(stripeKey);
    
    try {
      const session = await stripe.checkout.sessions.create({
        payment_method_types: ['card'],
        line_items: [{
          price_data: {
            currency: 'usd',
            product_data: {
              name: type === 'ppv' ? `PPV Access: ${eventId}` : 'Yearly Subscription',
              description: type === 'ppv' ? 'One-time access to this special event' : 'Unlimited access to all PPVs for one year',
            },
            unit_amount: type === 'ppv' ? 100 : 999, // $1.00 or $9.99
          },
          quantity: 1,
        }],
        mode: 'payment',
        success_url: `${req.headers.origin}/payment-success?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${req.headers.origin}/payment-cancel`,
        customer_email: userEmail,
        metadata: {
          type,
          eventId: eventId || '',
          userId
        }
      });
      
      res.json({ id: session.id, url: session.url });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/payments/stripe-webhook', express.raw({ type: 'application/json' }), async (req, res) => {
    const sig = req.headers['stripe-signature'];
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
    
    if (!sig || !webhookSecret) return res.status(400).send('Webhook Error');
    
    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);
    let event;

    try {
      event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);
    } catch (err: any) {
      return res.status(400).send(`Webhook Error: ${err.message}`);
    }

    if (event.type === 'checkout.session.completed') {
      const session = event.data.object as Stripe.Checkout.Session;
      const { type, eventId, userId } = session.metadata || {};
      
      const { createClient } = await import('@supabase/supabase-js');
      const supabase = createClient(process.env.VITE_SUPABASE_URL!, process.env.VITE_SUPABASE_ANON_KEY!);
      
      if (type === 'ppv' && eventId && userId) {
        await supabase.from('ppv_access').insert({
          id: crypto.randomUUID(),
          user_id: userId,
          event_id: eventId,
          purchased_at: new Date().toISOString()
        });
      } else if (type === 'subscription' && userId) {
        const endDate = new Date();
        endDate.setFullYear(endDate.getFullYear() + 1);
        await supabase.from('profiles').update({
          subscription_status: 'active',
          subscription_end_date: endDate.toISOString()
        }).eq('id', userId);
      }
    }

    res.json({ received: true });
  });

  if (process.env.NODE_ENV !== 'production') {
    try {
      console.log('Attaching Vite middleware...');
      const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: 'spa',
      });
      app.use(vite.middlewares);
    } catch (e) {
      console.error('Failed to load Vite middleware:', e);
    }
  } else {
    app.use(express.static(path.join(__dirname, 'dist')));
    app.get('*', (req, res) => {
      res.sendFile(path.join(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`>>> SERVER LISTENING ON http://0.0.0.0:${PORT}`);
  });
}

startServer();
