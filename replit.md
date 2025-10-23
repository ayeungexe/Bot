# Survey Junkie Automation Bot

## Overview
An automated bot for Survey Junkie that can log in and attempt to complete surveys while implementing advanced bot detection avoidance techniques. Built with Puppeteer and TypeScript for use on Replit's NixOS environment.

## Recent Changes (October 23, 2025)
- Successfully implemented Survey Junkie bot with comprehensive anti-detection features
- Bot can navigate to login page, fill credentials, and submit login form
- Implemented proper error detection for invalid credentials with clear error messages
- Added multiple form submission strategies (Enter key, button clicking, XPath)
- Configured system Chromium executable path for Replit compatibility
- Created comprehensive README with setup instructions and troubleshooting guide
- Fixed all selector issues by using ElementHandle-based selection
- Implemented human-like typing with random delays
- Added stealth mode and browser fingerprint randomization

## Project Architecture

### Bot Implementation (Puppeteer + TypeScript)
- **Location**: `server/bots/surveyJunkieBot.ts`
- **Key Features**:
  - Headless Chromium browser automation
  - Advanced stealth mode (hides webdriver, overrides navigator)
  - Human-like behavior simulation (random delays, realistic typing)
  - Viewport randomization
  - Resource blocking (images, fonts) for performance
  - Smart element selection using ElementHandles
  - Multiple form submission strategies
  - Comprehensive error detection and reporting
  - Screenshot capture on errors
  
- **Workflow**:
  1. Launch browser with anti-detection settings
  2. Navigate to Survey Junkie login page
  3. Fill email and password fields
  4. Submit login form (Enter key or button click)
  5. Detect login errors or success
  6. Find and start surveys
  7. Answer questions intelligently
  8. Navigate through survey pages
  9. Detect completion

### Bot Detection Avoidance
- Stealth mode plugin integration
- Navigator properties override (webdriver, plugins, languages)
- Randomized human-like delays (800-2000ms)
- Character-by-character typing with delays
- Viewport randomization
- Resource blocking patterns
- User agent and timezone spoofing

## User Preferences
- Clean, educational implementation
- Comprehensive error messages
- Detailed logging for debugging
- CLI-based operation with clear options

## Technical Notes

### Current Limitations
**IMPORTANT**: The bot successfully navigates to the login page, fills in credentials, and submits the form. However, it currently fails at login with `INVALID_CREDENTIALS` error because the credentials stored in Replit Secrets are incorrect.

**What's Working:**
- ✅ Browser launches successfully with system Chromium
- ✅ Navigation to Survey Junkie login page
- ✅ Form field detection and filling
- ✅ Login form submission (Enter key method)
- ✅ Error detection and reporting
- ✅ Comprehensive anti-detection measures
- ✅ Screenshot capture on errors

**What Needs Valid Credentials:**
- Login completion requires correct email/password in Secrets
- Once credentials are valid, bot can proceed to survey automation

### Survey Junkie Integration
The bot uses puppeteer-extra with stealth plugin to avoid detection:
- All webdriver flags are hidden
- Navigator properties are overridden
- Chrome runtime is disabled
- Permissions API is mocked
- Plugins array is populated

**Command Line Options:**
- `--survey=<url>` - Direct link to specific survey
- `--headless=<true|false>` - Run with/without visible browser
- `--max-steps=<number>` - Maximum survey pages to attempt
- `--idle-timeout=<ms>` - Network idle timeout

### Environment Setup
- Uses system Chromium: `/nix/store/.../chromium`
- Credentials from Replit Secrets: SURVEYJUNKIE_EMAIL, SURVEYJUNKIE_PASSWORD
- CLI runner: `npm run surveyjunkie:bot`

## Key Features
1. ✅ Automated browser navigation to Survey Junkie
2. ✅ Login form detection and filling
3. ✅ Multiple form submission strategies
4. ✅ Comprehensive error detection (invalid credentials, bot detection)
5. ✅ Advanced anti-detection techniques
6. ✅ Human-like behavior simulation
7. ✅ Configurable via CLI options
8. ✅ Detailed logging and debugging
9. ✅ Screenshot capture on errors
10. ⏳ Survey automation (requires valid credentials to test)

## Running the Bot

**Basic command:**
```bash
npm run surveyjunkie:bot
```

**With options:**
```bash
npm run surveyjunkie:bot -- --max-steps=30 --headless=true
```

**Debug mode (visible browser):**
```bash
npm run surveyjunkie:bot -- --headless=false
```

## Next Steps for Full Functionality
1. Update Replit Secrets with valid Survey Junkie credentials
2. Run bot to complete login
3. Test survey finding and automation
4. Adjust answer selection strategies if needed
