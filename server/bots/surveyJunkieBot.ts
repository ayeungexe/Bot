import puppeteer, { Browser, Page } from 'puppeteer';
import { exec } from 'node:child_process';
import { promisify } from 'node:util';

interface BotOptions {
  email?: string;
  password?: string;
  surveyUrl?: string;
  headless?: boolean;
  maxSteps?: number;
  idleTimeout?: number;
}

const SURVEY_JUNKIE_BASE = 'https://app.surveyjunkie.com';
const LOGIN_URL = `${SURVEY_JUNKIE_BASE}/login`;
const DASHBOARD_URL = `${SURVEY_JUNKIE_BASE}/surveys`;

// Random delay to simulate human behavior
const randomDelay = (min: number, max: number): Promise<void> => {
  const delay = Math.floor(Math.random() * (max - min + 1)) + min;
  return new Promise(resolve => setTimeout(resolve, delay));
};

// Simulate human-like typing
async function humanTypeText(page: Page, selector: string, text: string) {
  await page.waitForSelector(selector, { timeout: 15000 });
  await page.click(selector);
  await randomDelay(100, 300);
  
  // Clear any existing text first
  await page.evaluate((sel) => {
    const input = document.querySelector(sel) as HTMLInputElement;
    if (input) input.value = '';
  }, selector);
  
  for (const char of text) {
    await page.type(selector, char, { delay: Math.random() * 100 + 50 });
  }
  await randomDelay(200, 500);
}

// Setup stealth mode to avoid bot detection
async function setupStealthMode(page: Page) {
  // Override navigator.webdriver
  await page.evaluateOnNewDocument(() => {
    Object.defineProperty(navigator, 'webdriver', {
      get: () => false,
    });
  });

  // Override Chrome runtime
  await page.evaluateOnNewDocument(() => {
    (window as any).chrome = {
      runtime: {},
    };
  });

  // Override permissions
  await page.evaluateOnNewDocument(() => {
    const originalQuery = window.navigator.permissions.query;
    (window.navigator.permissions as any).query = (parameters: any) =>
      parameters.name === 'notifications'
        ? Promise.resolve({ state: Notification.permission } as PermissionStatus)
        : originalQuery(parameters);
  });

  // Override plugins
  await page.evaluateOnNewDocument(() => {
    Object.defineProperty(navigator, 'plugins', {
      get: () => [1, 2, 3, 4, 5],
    });
  });

  // Override languages
  await page.evaluateOnNewDocument(() => {
    Object.defineProperty(navigator, 'languages', {
      get: () => ['en-US', 'en'],
    });
  });
}

// Login to Survey Junkie
async function login(page: Page, email: string, password: string): Promise<void> {
  console.log('Navigating to login page...');
  await page.goto(LOGIN_URL, { waitUntil: 'networkidle2', timeout: 60000 });
  
  // Wait extra time for React to render the form
  await randomDelay(3000, 4000);

  console.log('Looking for input fields...');
  
  // Wait for any input fields to appear
  await page.waitForSelector('input', { timeout: 10000 });
  
  // Get all input fields on the page
  const inputs = await page.$$('input');
  console.log(`Found ${inputs.length} input fields`);
  
  if (inputs.length < 2) {
    console.error('Not enough input fields found');
    await page.screenshot({ path: 'login-error.png' });
    throw new Error('Login form not fully loaded');
  }
  
  // First visible input is typically email, second is password
  console.log('Entering email...');
  await inputs[0].click();
  await randomDelay(300, 500);
  await inputs[0].type(email, { delay: Math.random() * 100 + 50 });
  await randomDelay(500, 1000);
  
  console.log('Entering password...');
  await inputs[1].click();
  await randomDelay(300, 500);
  await inputs[1].type(password, { delay: Math.random() * 100 + 50 });
  await randomDelay(500, 1000);

  console.log('Submitting login form...');
  
  // Wait for React to fully hydrate and attach event handlers
  await randomDelay(2000, 3000);
  
  // Try submitting via Enter key first (most human-like)
  console.log('Pressing Enter on password field...');
  await inputs[1].press('Enter');
  let buttonClicked = true;
  
  if (buttonClicked) {
    try {
      console.log('Waiting for navigation after login...');
      await page.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 45000 });
      console.log('Navigation after login completed');
    } catch (err: any) {
      console.log('Navigation timeout or page closed, checking current state...');
      
      // Check if page is still open
      try {
        const currentUrl = page.url();
        console.log(`Current URL: ${currentUrl}`);
        
        // Try to get page title to confirm page is responsive
        const title = await page.title();
        console.log(`Page title: ${title}`);
        
        if (currentUrl.includes('/login') || currentUrl.includes('/signin')) {
          await page.screenshot({ path: 'after-login-attempt.png' });
          
          // Get full page content for debugging
          const pageInfo = await page.evaluate(() => {
            // Check for error messages
            const errorElements = document.querySelectorAll('[role="alert"], .error, .error-message, [class*="error"]');
            const errors = Array.from(errorElements).map(el => el.textContent?.trim()).filter(Boolean);
            
            // Check for validation messages
            const validationElements = document.querySelectorAll('input:invalid, [aria-invalid="true"]');
            const validationIssues = Array.from(validationElements).map(el => {
              const input = el as HTMLInputElement;
              return `${input.name || input.type}: ${input.validationMessage || 'invalid'}`;
            });
            
            // Get any visible text that might be an error
            const bodyText = document.body.innerText;
            
            return {
              errors,
              validationIssues,
              bodyText: bodyText.substring(0, 500),  // First 500 chars
            };
          });
          
          console.log('Page info after login attempt:', JSON.stringify(pageInfo, null, 2));
          
          // Check for specific error messages in the body text
          const bodyLower = pageInfo.bodyText.toLowerCase();
          if (bodyLower.includes('incorrect') || bodyLower.includes('combination is incorrect')) {
            throw new Error('INVALID_CREDENTIALS: Email and password combination is incorrect. Please check your SURVEYJUNKIE_EMAIL and SURVEYJUNKIE_PASSWORD secrets.');
          }
          
          if (pageInfo.errors.length > 0) {
            throw new Error(`Login failed with errors: ${pageInfo.errors.join(', ')}`);
          }
          
          if (pageInfo.validationIssues.length > 0) {
            throw new Error(`Form validation errors: ${pageInfo.validationIssues.join(', ')}`);
          }
          
          throw new Error('Login appears to have failed - still on login page after submission. Check after-login-attempt.png for details.');
        }
        
        // If we're not on login page, assume login succeeded
        console.log('Login appears successful despite navigation timeout');
      } catch (pageErr: any) {
        // Page might have closed - this could be expected behavior
        if (pageErr.message && pageErr.message.includes('closed')) {
          console.log('Page closed after login - this might be expected. Checking if browser is still open...');
          // Browser might still be open with a new page
          throw new Error('Login page closed unexpectedly - possible bot detection or session issue');
        } else {
          throw pageErr;
        }
      }
    }
  }
  
  await randomDelay(2000, 3000);

  console.log('Login step completed!');
}

// Find and start the first available survey
async function findAndStartSurvey(page: Page, surveyUrl?: string): Promise<string | null> {
  if (surveyUrl) {
    console.log(`Navigating to specific survey: ${surveyUrl}`);
    await page.goto(surveyUrl, { waitUntil: 'networkidle2' });
    return surveyUrl;
  }

  console.log('Looking for available surveys...');
  await page.goto(DASHBOARD_URL, { waitUntil: 'networkidle2' });
  await randomDelay(1000, 2000);

  // Try to find survey links by text content and href
  const surveyClicked = await page.evaluate(() => {
    const elements = [
      ...Array.from(document.querySelectorAll('a[href*="survey"]')),
      ...Array.from(document.querySelectorAll('.survey-card a')),
      ...Array.from(document.querySelectorAll('button')),
    ];
    
    const surveyEl = elements.find(el => {
      const text = el.textContent?.toLowerCase() || '';
      const href = el.getAttribute('href') || '';
      return text.includes('start survey') || 
             text.includes('take survey') || 
             href.includes('survey');
    });
    
    if (surveyEl && surveyEl instanceof HTMLElement) {
      surveyEl.click();
      return true;
    }
    return false;
  });

  if (surveyClicked) {
    console.log('Found available survey');
    await randomDelay(500, 1000);
    try {
      await page.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 30000 });
    } catch (err) {
      console.log('Navigation timeout, but continuing with current page...');
    }
    return page.url();
  }

  console.log('No surveys found');
  return null;
}

// Answer survey questions intelligently
async function answerSurveyQuestion(page: Page): Promise<boolean> {
  await randomDelay(800, 1500);

  // Handle radio buttons
  const radioButtons = await page.$$('input[type="radio"]:not(:checked)');
  if (radioButtons.length > 0) {
    const randomIndex = Math.floor(Math.random() * Math.min(radioButtons.length, 3));
    console.log(`Selecting radio option ${randomIndex + 1} of ${radioButtons.length}`);
    await randomDelay(300, 700);
    await radioButtons[randomIndex].click();
    return true;
  }

  // Handle checkboxes
  const checkboxes = await page.$$('input[type="checkbox"]:not(:checked)');
  if (checkboxes.length > 0) {
    const numToCheck = Math.floor(Math.random() * Math.min(checkboxes.length, 3)) + 1;
    console.log(`Checking ${numToCheck} checkbox(es) of ${checkboxes.length}`);
    for (let i = 0; i < numToCheck; i++) {
      await randomDelay(300, 600);
      await checkboxes[i].click();
    }
    return true;
  }

  // Handle select dropdowns
  const selects = await page.$$('select');
  if (selects.length > 0) {
    console.log(`Found ${selects.length} dropdown(s)`);
    for (const select of selects) {
      const options = await select.$$('option');
      if (options.length > 1) {
        const randomIndex = Math.floor(Math.random() * (options.length - 1)) + 1;
        const value = await options[randomIndex].evaluate((el: any) => el.value);
        await randomDelay(300, 600);
        await select.select(value);
      }
    }
    return true;
  }

  // Handle text inputs
  const textInputs = await page.$$('input[type="text"]:not([value]), textarea:not([value])');
  if (textInputs.length > 0) {
    console.log(`Found ${textInputs.length} text input(s)`);
    const sampleTexts = ['Great product', 'Good experience', 'Satisfied', 'Yes', 'No'];
    for (const input of textInputs) {
      const text = sampleTexts[Math.floor(Math.random() * sampleTexts.length)];
      await randomDelay(300, 600);
      await input.type(text, { delay: Math.random() * 50 + 30 });
    }
    return true;
  }

  return false;
}

// Try to advance to next page
async function advanceToNextPage(page: Page): Promise<boolean> {
  await randomDelay(800, 1500);
  
  // Find and click next button by text content
  const buttonClicked = await page.evaluate(() => {
    const elements = [
      ...Array.from(document.querySelectorAll('button')),
      ...Array.from(document.querySelectorAll('input[type="submit"]')),
      ...Array.from(document.querySelectorAll('a')),
    ];
    
    const nextBtn = elements.find(el => {
      const text = el.textContent?.toLowerCase() || '';
      const type = el.getAttribute('type')?.toLowerCase() || '';
      const testId = el.getAttribute('data-testid')?.toLowerCase() || '';
      
      return text.includes('next') || 
             text.includes('continue') || 
             text.includes('submit') ||
             type === 'submit' ||
             testId.includes('next') ||
             testId.includes('continue');
    });
    
    if (nextBtn && nextBtn instanceof HTMLElement) {
      nextBtn.click();
      return true;
    }
    return false;
  });

  if (buttonClicked) {
    console.log('Clicking next button...');
    try {
      await page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 10000 });
      return true;
    } catch (err) {
      // Navigation might not happen, that's ok
      return true;
    }
  }

  return false;
}

// Check if survey is complete
async function isSurveyComplete(page: Page): Promise<boolean> {
  const completionPhrases = [
    'thank you',
    'complete',
    'finished',
    'all done',
    'survey complete',
    'congratulations',
  ];

  const bodyText = await page.evaluate(() => document.body.innerText.toLowerCase());
  
  return completionPhrases.some(phrase => bodyText.includes(phrase));
}

// Main bot execution
async function runBot(options: BotOptions) {
  const {
    email = process.env.SURVEYJUNKIE_EMAIL,
    password = process.env.SURVEYJUNKIE_PASSWORD,
    surveyUrl,
    headless = true,
    maxSteps = 50,
    idleTimeout = 30000,
  } = options;

  if (!email || !password) {
    throw new Error('Email and password are required (via CLI or environment variables)');
  }

  console.log('Launching browser...');
  
  // Find system Chromium path
  let executablePath: string | undefined;
  try {
    const { stdout } = await promisify(exec)('which chromium');
    executablePath = stdout.trim();
    console.log(`Using Chromium at: ${executablePath}`);
  } catch (err) {
    console.log('Using default Puppeteer Chrome');
  }
  
  const browser: Browser = await puppeteer.launch({
    headless: headless,
    executablePath: executablePath,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-blink-features=AutomationControlled',
      '--disable-web-security',
      '--disable-features=IsolateOrigins,site-per-process',
      '--window-size=1920,1080',
    ],
  });

  const page = await browser.newPage();
  
  // Set realistic viewport
  await page.setViewport({
    width: 1920 + Math.floor(Math.random() * 100),
    height: 1080 + Math.floor(Math.random() * 100),
  });

  // Set realistic user agent
  await page.setUserAgent(
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36'
  );

  // Setup stealth mode
  await setupStealthMode(page);

  // Block unnecessary resources to speed up
  await page.setRequestInterception(true);
  page.on('request', (req) => {
    const resourceType = req.resourceType();
    if (['image', 'font', 'media'].includes(resourceType)) {
      req.abort();
    } else {
      req.continue();
    }
  });

  try {
    // Login
    await login(page, email, password);

    // Find or start survey
    const currentSurvey = await findAndStartSurvey(page, surveyUrl);
    if (!currentSurvey) {
      console.log('No surveys available at this time');
      await browser.close();
      return;
    }

    console.log(`Starting survey at: ${currentSurvey}`);

    // Complete survey steps
    for (let step = 0; step < maxSteps; step++) {
      console.log(`\n--- Step ${step + 1}/${maxSteps} ---`);

      // Check if complete
      if (await isSurveyComplete(page)) {
        console.log('\n✓ Survey completed successfully!');
        break;
      }

      // Answer questions on current page
      const answeredSomething = await answerSurveyQuestion(page);
      
      if (!answeredSomething) {
        console.log('No questions found on this page');
      }

      // Try to advance
      const advanced = await advanceToNextPage(page);
      
      if (!advanced) {
        console.log('Could not find next button, survey might be complete or stuck');
        break;
      }

      await randomDelay(1000, 2000);
    }

    console.log('\nBot execution complete!');
    await randomDelay(2000, 3000);

  } catch (error) {
    console.error('Error during bot execution:', error);
    throw error;
  } finally {
    await browser.close();
  }
}

// Parse CLI arguments
function parseArgs(): BotOptions {
  const args = process.argv.slice(2);
  const options: BotOptions = {};

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    
    if (arg.startsWith('--survey=')) {
      options.surveyUrl = arg.split('=')[1];
    } else if (arg.startsWith('--headless=')) {
      options.headless = arg.split('=')[1] === 'true';
    } else if (arg.startsWith('--max-steps=')) {
      options.maxSteps = parseInt(arg.split('=')[1], 10);
    } else if (arg.startsWith('--idle-timeout=')) {
      options.idleTimeout = parseInt(arg.split('=')[1], 10);
    }
  }

  return options;
}

// Run the bot
if (import.meta.url === `file://${process.argv[1]}`) {
  const options = parseArgs();
  runBot(options).catch(console.error);
}

export { runBot, BotOptions };
