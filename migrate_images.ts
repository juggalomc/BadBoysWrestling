
import { createClient } from '@supabase/supabase-js';
import axios from 'axios';
import sharp from 'sharp';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load env vars
const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('Supabase URL or Key missing from environment variables.');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

const IMAGES_DIR = path.join(__dirname, 'public', 'images');

async function downloadAndConvert(url: string, folder: string, filename: string): Promise<string | null> {
  try {
    const response = await axios.get(url, { responseType: 'arraybuffer' });
    const buffer = Buffer.from(response.data, 'binary');
    
    const targetFolder = path.join(IMAGES_DIR, folder);
    if (!fs.existsSync(targetFolder)) {
      fs.mkdirSync(targetFolder, { recursive: true });
    }

    const webpFilename = `${filename.split('.')[0]}.webp`;
    const filePath = path.join(targetFolder, webpFilename);

    await sharp(buffer)
      .webp({ quality: 80 })
      .toFile(filePath);

    return `/images/${folder}/${webpFilename}`;
  } catch (error) {
    console.error(`Failed to process ${url}:`, error);
    return null;
  }
}

async function migrate() {
  console.log('Starting migration...');

  // 1. Roster
  const { data: roster } = await supabase.from('roster').select('id, name, image_url');
  if (roster) {
    for (const item of roster) {
      if (item.image_url && item.image_url.includes('ibb.co')) {
        console.log(`Migrating roster image for ${item.name}...`);
        const newUrl = await downloadAndConvert(item.image_url, 'roster_images', `roster_${item.id}`);
        if (newUrl) {
          await supabase.from('roster').update({ image_url: newUrl }).eq('id', item.id);
        }
      }
    }
  }

  // 2. Events
  const { data: events } = await supabase.from('events').select('id, title, poster_url, show_number');
  if (events) {
    for (const item of events) {
      if (item.poster_url && item.poster_url.includes('ibb.co')) {
        console.log(`Migrating event poster for ${item.title}...`);
        const folder = `events/show${item.show_number || item.id}`;
        const newUrl = await downloadAndConvert(item.poster_url, folder, `poster_${item.id}`);
        if (newUrl) {
          await supabase.from('events').update({ poster_url: newUrl }).eq('id', item.id);
        }
      }
    }
  }

  // 3. Factions
  const { data: factions } = await supabase.from('factions').select('id, name, image_url');
  if (factions) {
    for (const item of factions) {
      if (item.image_url && item.image_url.includes('ibb.co')) {
        console.log(`Migrating faction image for ${item.name}...`);
        const newUrl = await downloadAndConvert(item.image_url, 'factions', `faction_${item.id}`);
        if (newUrl) {
          await supabase.from('factions').update({ image_url: newUrl }).eq('id', item.id);
        }
      }
    }
  }

  // 4. Tag Teams
  const { data: tagTeams } = await supabase.from('tag_teams').select('id, name, image_url');
  if (tagTeams) {
    for (const item of tagTeams) {
      if (item.image_url && item.image_url.includes('ibb.co')) {
        console.log(`Migrating tag team image for ${item.name}...`);
        const newUrl = await downloadAndConvert(item.image_url, 'tag_teams', `team_${item.id}`);
        if (newUrl) {
          await supabase.from('tag_teams').update({ image_url: newUrl }).eq('id', item.id);
        }
      }
    }
  }

  // 5. Championships
  const { data: championships } = await supabase.from('championships').select('id, name, image_url');
  if (championships) {
    for (const item of championships) {
      if (item.image_url && item.image_url.includes('ibb.co')) {
        console.log(`Migrating championship image for ${item.name}...`);
        const newUrl = await downloadAndConvert(item.image_url, 'championships', `champ_${item.id}`);
        if (newUrl) {
          await supabase.from('championships').update({ image_url: newUrl }).eq('id', item.id);
        }
      }
    }
  }

  // 6. Settings (Logo)
  const { data: settings } = await supabase.from('settings').select('id, logo_url').eq('id', 'global').single();
  if (settings && settings.logo_url && settings.logo_url.includes('ibb.co')) {
    console.log(`Migrating global logo...`);
    const newUrl = await downloadAndConvert(settings.logo_url, 'settings', 'logo');
    if (newUrl) {
      await supabase.from('settings').update({ logo_url: newUrl }).eq('id', 'global');
    }
  }

  console.log('Migration complete!');
}

migrate().catch(console.error);
