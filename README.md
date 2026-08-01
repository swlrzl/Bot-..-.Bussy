# Owner Control Discord Bot

Discord bot with:

- owner-role based lockdown
- role assignment commands
- `/say` command with attachment repost flow
- reaction roles
- welcome messages

## Setup

1. Install dependencies:

```bash
npm install
```

2. Copy `.env.example` to `.env` and fill in:

```bash
cp .env.example .env
```

3. In the Discord Developer Portal, enable:

- Server Members Intent
- Message Content Intent

4. Deploy the slash commands:

```bash
npm run deploy
```

5. Start the bot:

```bash
npm run dev
```

## Render

Render free works best if you deploy this as a `Web Service`, not a static site.

Important:

- Render's free web services can spin down after 15 minutes without inbound traffic, so free Render is not guaranteed true 24/7 for a Discord bot.
- This bot now exposes a small health endpoint for Render at `/healthz`.

### Option A: Render Blueprint

This repo includes `render.yaml`, so you can use Render's Blueprint flow.

### Option B: Manual Render settings

- Service type: `Web Service`
- Runtime: `Node`
- Build command: `npm install && npm run build`
- Start command: `node dist/deploy-commands.js && node dist/index.js`

Environment variables to add in Render:

- `DISCORD_TOKEN`
- `DISCORD_CLIENT_ID`
- `DISCORD_GUILD_ID`
- `DEFAULT_WELCOME_MESSAGE` (optional)

Health check path:

- `/healthz`

If you do not want slash commands redeployed on every restart, run `node dist/deploy-commands.js` once locally first, then use this start command instead:

```bash
node dist/index.js
```

## Commands

- `/setup-owner-role role:@ServerOwner`
- `/role give user:@user role:@role`
- `/role remove user:@user role:@role`
- `/lockdown enable`
- `/lockdown disable`
- `/say text:"hello"`
- `/say text:"announcement" collect_attachments:true`
- `/reaction-role add channel:#roles message_id:123 role:@Member emoji:✅`
- `/reaction-role remove message_id:123 emoji:✅`
- `/welcome setup channel:#welcome message:"Welcome {user} to {server}!" image_url:"https://example.com/welcome.gif"`
- `/welcome disable`

## Notes

- Lockdown works by writing channel permission overwrites so non-owner roles cannot chat, react, join voice, use slash commands, or attach files.
- The owner role should stay above the roles you want this bot to manage.
- The `/say` attachment flow waits for your next message in the same channel for 2 minutes and reposts up to 25 attachments from it.
