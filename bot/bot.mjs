import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DATA_FILE = path.join(ROOT, 'data', 'tasks.json');
const ENV_FILE = path.join(__dirname, '.env');

function loadEnv() {
  if (!fs.existsSync(ENV_FILE)) return;
  const content = fs.readFileSync(ENV_FILE, 'utf8');
  for (const line of content.split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (!m) continue;
    let val = m[2];
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[m[1]]) process.env[m[1]] = val;
  }
}

loadEnv();

const TOKEN = process.env.TG_BOT_TOKEN;
if (!TOKEN) {
  console.error('TG_BOT_TOKEN is not set. Create bot/.env (see bot/.env.example).');
  process.exit(1);
}

const API = `https://api.telegram.org/bot${TOKEN}`;
const ALLOWED_USER_ID = process.env.TG_ALLOWED_USER_ID ? String(process.env.TG_ALLOWED_USER_ID) : '';

function readTasks() {
  try {
    const data = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    const tasks = Array.isArray(data) ? data : data.tasks;
    return Array.isArray(tasks) ? tasks : [];
  } catch {
    return [];
  }
}

function writeTasks(tasks) {
  fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
  fs.writeFileSync(DATA_FILE, JSON.stringify({ tasks }, null, 2) + '\n', 'utf8');
}

function slug(s) {
  return String(s)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9а-яё_-]+/gi, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40) || 'task';
}

function makeId(text) {
  return `tg-${Date.now()}-${Math.random().toString(16).slice(2, 8)}-${slug(text)}`;
}

function git(cmd) {
  return execSync(cmd, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
}

function commitAndPush(text) {
  git('git add data/tasks.json');
  // check if there is something to commit
  try {
    const status = git('git status --porcelain -- data/tasks.json');
    if (!status) return false;
  } catch {
    // fallthrough
  }
  const msg = `Add task from Telegram: ${text.slice(0, 50)}`;
  git(`git commit -m ${JSON.stringify(msg)}`);
  git('git push');
  return true;
}

async function api(method, body) {
  const res = await fetch(`${API}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body || {}),
  });
  const json = await res.json();
  if (!json.ok) throw new Error(`${method} failed: ${JSON.stringify(json)}`);
  return json.result;
}

async function sendMessage(chatId, text) {
  return api('sendMessage', { chat_id: chatId, text });
}

async function handleMessage(msg) {
  const chatId = msg.chat?.id;
  const fromId = String(msg.from?.id || '');
  const text = (msg.text || '').trim();
  if (!chatId || !text) return;

  if (ALLOWED_USER_ID && fromId !== ALLOWED_USER_ID) {
    await sendMessage(chatId, 'Нет доступа.');
    console.log(`Ignored message from unauthorized user ${fromId}`);
    return;
  }

  if (text === '/start') {
    await sendMessage(chatId, 'Привет! Напиши задачу одним сообщением — и я добавлю её в раздел "Задачи" на сайте.');
    return;
  }
  if (text === '/id') {
    await sendMessage(chatId, `Ваш user id: ${fromId}`);
    return;
  }
  if (text.startsWith('/')) {
    await sendMessage(chatId, 'Просто отправь текст задачи — и я добавлю её в "Задачи".');
    return;
  }

  const tasks = readTasks();
  const task = {
    id: makeId(text),
    text,
    done: false,
    createdAt: new Date().toISOString(),
    source: 'telegram',
  };

  // avoid accidental duplicate of last task
  const last = tasks[tasks.length - 1];
  if (last && String(last.text || '').trim() === text) {
    await sendMessage(chatId, 'Эта задача уже есть последней в списке, не дублирую.');
    return;
  }

  tasks.push(task);
  writeTasks(tasks);

  try {
    const pushed = commitAndPush(text);
    if (pushed) {
      await sendMessage(chatId, `✅ Задача добавлена: ${text}`);
      console.log(`Added and pushed: ${text}`);
    } else {
      await sendMessage(chatId, `✅ Задача сохранена локально: ${text} (нечего пушить)`);
      console.log(`Saved locally (no diff): ${text}`);
    }
  } catch (err) {
    // rollback file to avoid desync
    const rolled = readTasks().filter((t) => t.id !== task.id);
    writeTasks(rolled);
    console.error('Git/push failed:', err.message);
    await sendMessage(chatId, `⚠️ Не удалось отправить задачу в GitHub: ${err.message}`);
  }
}

async function poll() {
  console.log('Telegram task bot started. Waiting for messages...');
  console.log(`Data file: ${DATA_FILE}`);
  let offset = 0;
  // drop pending updates on first start to avoid replaying old messages
  try {
    const updates = await api('getUpdates', { timeout: 0, offset: -1 });
    if (Array.isArray(updates) && updates.length) {
      offset = updates[updates.length - 1].update_id + 1;
      console.log(`Skipped pending updates, starting from offset ${offset}`);
    }
  } catch (e) {
    console.warn('Could not clear pending updates:', e.message);
  }

  while (true) {
    try {
      const updates = await api('getUpdates', { timeout: 30, offset, allowed_updates: ['message'] });
      for (const upd of updates) {
        offset = upd.update_id + 1;
        if (upd.message) {
          await handleMessage(upd.message);
        }
      }
    } catch (err) {
      console.error('Polling error:', err.message);
      await new Promise((r) => setTimeout(r, 3000));
    }
  }
}

poll();
