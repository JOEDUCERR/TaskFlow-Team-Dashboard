# TaskFlow — Team Task Tracker

A self-hosted, zero-cost task management & time tracking app for your startup.
Runs on your laptop; accessible by the whole team worldwide via a free Cloudflare tunnel.

---

## 🚀 First-Time Setup (Kali Linux)

### 1. Install Node.js (if not already)
```bash
sudo apt update && sudo apt install -y nodejs npm
```

### 2. Install dependencies
```bash
cd taskflow
npm install
```

### 3. Make the start script executable
```bash
chmod +x start.sh
```

---

## Every Day — Starting the App

```bash
./start.sh
```

This does **two things at once**:
1. Starts the local server at `http://localhost:3000`
2. Opens a **free Cloudflare tunnel** — you'll see a line like:

```
2024-xx-xx INF | Your quick Tunnel has been created! Visit it at (it may take some time to be reachable):
https://random-words-here.trycloudflare.com
```

**Share that URL with your team.** It changes every time you restart, so just paste it in your group chat each morning.

---

## 🌐 Accessing the App

| Who        | URL                                        |
|------------|--------------------------------------------|
| You (local)| http://localhost:3000                      |
| Team       | https://xxxx.trycloudflare.com (from terminal) |

or

http://13.20.60.129:3000

The tunnel URL is valid as long as your laptop is on and `start.sh` is running.

---

## 📁 Project Structure

```
taskflow/
├── server.js          ← Express API server
├── start.sh           ← One-command startup (server + tunnel)
├── db/
│   └── data.json      ← All your data (tasks, members, time logs)
├── public/
│   └── index.html     ← Full single-page frontend
└── package.json
```

---

## 💾 Data

All data is stored in `db/data.json` — plain JSON, human-readable, easy to back up:

```bash
# Back up your data
cp db/data.json db/data.backup-$(date +%Y%m%d).json
```

---

## 🔒 Optional: Make the tunnel URL permanent (still free)

1. Create a free Cloudflare account at https://cloudflare.com
2. Install cloudflared: `sudo apt install cloudflared`
3. Run: `cloudflared tunnel login`
4. Follow the guide at: https://developers.cloudflare.com/cloudflare-one/connections/connect-apps/

This gives you a **fixed URL** (e.g. `taskflow.yourdomain.com`) — still free, no paid plan needed if you already have a domain.

---

## 🛑 Stopping

Press `Ctrl+C` in the terminal running `start.sh`. Both the server and tunnel stop cleanly.

---

## API Endpoints (for integrations / automation)

| Method | Path                    | Description           |
|--------|-------------------------|-----------------------|
| GET    | /api/members            | List all members      |
| POST   | /api/members            | Add a member          |
| PUT    | /api/members/:id        | Edit a member         |
| DELETE | /api/members/:id        | Remove a member       |
| GET    | /api/tasks              | List all tasks        |
| POST   | /api/tasks              | Create a task         |
| PUT    | /api/tasks/:id          | Update a task         |
| DELETE | /api/tasks/:id          | Delete a task         |
| GET    | /api/timelogs           | List time logs        |
| POST   | /api/timelogs           | Add a time log        |
| DELETE | /api/timelogs/:id       | Delete a log          |
| GET    | /api/analytics          | Hours per member/task |
# TaskFlow-Team-Dashboard
