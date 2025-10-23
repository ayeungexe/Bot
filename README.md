# Solvap

## Survey Junkie Automation Bot

This repository includes a headless browser bot that can automatically log into [Survey Junkie](https://app.surveyjunkie.com/) and attempt to complete available surveys. The automation is implemented with [Puppeteer](https://pptr.dev/) and includes advanced bot detection avoidance techniques.

## ⚠️ Important Disclaimer

**Automated survey completion may violate Survey Junkie's terms of service. Use this tool responsibly and only on accounts you own. This is for educational purposes only.**

## 🚀 Quick Start Guide

### Step 1: Install Dependencies

First, make sure all dependencies are installed:

```bash
npm install
```

### Step 2: Set Your Credentials

**⚠️ IMPORTANT:** You must have a valid Survey Junkie account with correct login credentials. The bot will verify your credentials during login and will fail with `INVALID_CREDENTIALS` error if they are incorrect.

You can provide your Survey Junkie credentials in two ways:

**Option A: Environment Variables (Recommended for Replit)**

Set these in the Replit Secrets tab:
- `SURVEYJUNKIE_EMAIL` - Your Survey Junkie email address
- `SURVEYJUNKIE_PASSWORD` - Your Survey Junkie password

**Option B: Command Line**

Pass credentials directly when running the bot (see examples below).

### Step 3: Run the Bot

**Basic Usage (with environment variables set):**

```bash
npm run surveyjunkie:bot
```

**With credentials on command line:**

```bash
SURVEYJUNKIE_EMAIL="your-email@example.com" SURVEYJUNKIE_PASSWORD="your-password" npm run surveyjunkie:bot
```

**Advanced Usage with Options:**

```bash
npm run surveyjunkie:bot -- --max-steps=30 --headless=true
```

## 🎯 Command Line Options

| Option | Description | Default | Example |
|--------|-------------|---------|---------|
| `--survey=<url>` | Direct link to a specific survey | Auto-find first available | `--survey=https://app.surveyjunkie.com/survey/123` |
| `--headless=<boolean>` | Run browser in headless mode | `true` | `--headless=false` (for debugging) |
| `--max-steps=<number>` | Maximum survey pages to attempt | `50` | `--max-steps=25` |
| `--idle-timeout=<ms>` | Network idle timeout between steps | `30000` | `--idle-timeout=45000` |

## 📋 Complete Examples

**1. Run with visible browser for debugging:**
```bash
npm run surveyjunkie:bot -- --headless=false
```

**2. Run specific survey with 20 step limit:**
```bash
npm run surveyjunkie:bot -- --survey=https://app.surveyjunkie.com/survey/xyz --max-steps=20
```

**3. Run with custom timeout:**
```bash
npm run surveyjunkie:bot -- --idle-timeout=45000 --max-steps=30
```

## 🛡️ Bot Detection Avoidance Features

This bot includes several techniques to avoid detection:

- **Stealth Mode**: Hides automation indicators (navigator.webdriver, etc.)
- **Human-like Behavior**: Random delays between actions (800-2000ms)
- **Realistic Typing**: Character-by-character input with random delays
- **Browser Fingerprinting**: Proper user agent, plugins, and language settings
- **Resource Blocking**: Blocks images/fonts to speed up while appearing natural
- **Randomized Viewport**: Slightly randomized screen dimensions
- **Smart Answer Selection**: Intelligent question answering patterns

## 🔧 How It Works

The bot follows this workflow:

1. **Launch Browser** - Starts Puppeteer with anti-detection settings
2. **Login** - Navigates to Survey Junkie and logs in with credentials
3. **Find Survey** - Locates first available survey (or uses provided URL)
4. **Answer Questions** - Intelligently fills out:
   - Radio buttons (selects random from first 3 options)
   - Checkboxes (checks 1-3 random options)
   - Dropdowns (selects random value)
   - Text inputs (provides realistic sample text)
5. **Navigate** - Clicks "Next"/"Continue" buttons
6. **Repeat** - Continues until survey complete or max steps reached
7. **Complete** - Detects completion text and finishes

## 🐛 Debugging & Common Errors

### Common Error Messages:

**`INVALID_CREDENTIALS`**
- **Cause:** Email and password combination is incorrect
- **Solution:** Double-check your Survey Junkie email and password in Replit Secrets. Log in manually at https://app.surveyjunkie.com/ to verify they work.

**`Login page closed unexpectedly`**
- **Cause:** Possible bot detection by Survey Junkie
- **Solution:** Survey Junkie may have detected automated activity. Try again later or use a different approach.

**`Navigation timeout`**
- **Cause:** Page is loading slowly or stuck
- **Solution:** Increase timeout with `--idle-timeout=60000`

### General Debugging Steps:

1. **Run with visible browser:**
   ```bash
   npm run surveyjunkie:bot -- --headless=false
   ```

2. **Verify credentials work** - Log in manually at https://app.surveyjunkie.com/

3. **Increase timeouts** - Some surveys load slowly:
   ```bash
   npm run surveyjunkie:bot -- --idle-timeout=60000
   ```

4. **Check console output** - The bot logs each step it takes

5. **Check screenshots** - If errors occur, the bot saves screenshots for debugging

## 📁 File Structure

```
server/
└── bots/
    └── surveyJunkieBot.ts    # Main bot implementation
```

## 💻 Running on Replit

1. Fork this Repl
2. Add your credentials to Secrets:
   - Key: `SURVEYJUNKIE_EMAIL` → Value: your email
   - Key: `SURVEYJUNKIE_PASSWORD` → Value: your password
3. Run in Shell:
   ```bash
   npm run surveyjunkie:bot
   ```

## ⚡ Tips for Best Results

- Start with `--headless=false` to see what the bot is doing
- Use `--max-steps=15` for shorter surveys to test
- Let the bot run completely before interrupting
- Check Survey Junkie's dashboard after completion to verify
- The bot may not work on all survey types (external redirects, etc.)

## 📝 Notes

- Images and fonts are blocked to improve speed
- The bot uses realistic random delays to mimic human behavior
- Not all surveys can be automated (some use third-party platforms)
- Success rate depends on survey complexity and question types
