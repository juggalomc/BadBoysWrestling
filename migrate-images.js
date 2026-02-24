
import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';
import fetch from 'node-fetch';
import sharp from 'sharp';
import dotenv from 'dotenv';

dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('Supabase credentials missing in environment');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

const BASE_DIR = 'public/images';

async function ensureDir(dir) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

async function downloadAndConvert(url, subfolder, filename) {
  if (!url || !url.startsWith('http')) return null;
  
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Failed to fetch ${url}: ${response.statusText}`);
    const buffer = await response.arrayBuffer();
    
    const targetDir = path.join(BASE_DIR, subfolder);
    await ensureDir(targetDir);
    
    const targetPath = path.join(targetDir, `${filename}.webp`);
    
    await sharp(Buffer.from(buffer))
      .webp({ quality: 80 })
      .toFile(targetPath);
      
    console.log(`Converted: ${url} -> ${targetPath}`);
    return `/images/${subfolder}/${filename}.webp`;
  } catch (err) {
    console.error(`Error processing ${url}:`, err.message);
    return null;
  }
}

async function migrateTable(table, imageField, subfolderPrefix, idField = 'id') {
  console.log(`Migrating table: ${table}...`);
  const { data, error } = await supabase.from(table).select('*');
  if (error) {
    console.error(`Error fetching ${table}:`, error.message);
    return;
  }

  for (const item of data) {
    const url = item[imageField];
    if (url && url.includes('ibb.co')) {
      let subfolder = subfolderPrefix;
      if (table === 'events') {
        subfolder = `events/show_${item.show_number || item.id}`;
      }
      
      const newPath = await downloadAndConvert(url, subfolder, item[idField]);
      if (newPath) {
        const { error: updateError } = await supabase
          .from(table)
          .update({ [imageField]: newPath })
          .eq(idField, item[idField]);
          
        if (updateError) {
          console.error(`Error updating ${table} ${item[idField]}:`, updateError.message);
        }
      }
    }
  }
}

async function run() {
  await ensureDir(BASE_DIR);
  
  await migrateTable('roster', 'image_link', 'roster_images');
  await migrateTable('events', 'image', 'events');
  await migrateTable('matches', 'match_image', 'matches');
  await migrateTable('segments', 'segment_image', 'segments');
  await migrateTable('championships', 'image_link', 'championships');
  await migrateTable('tournaments', 'image_link', 'tournaments');
  await migrateTable('factions', 'image_link', 'factions');
  await migrateTable('tag_teams', 'image_link', 'tag_teams');
  await migrateTable('news', 'image_url', 'news');
  
  console.log('Migration complete!');
}

run();
