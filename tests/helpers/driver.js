const http = require('http');
const fs = require('fs');
const path = require('path');
const { Builder, By, Key, until } = require('selenium-webdriver');
const chrome = require('selenium-webdriver/chrome');

const DEFAULT_PORT = 8080;
const PROJECT_ROOT = path.resolve(__dirname, '../..');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml'
};

function isServerUp(url) {
  return new Promise((resolve) => {
    const req = http.get(url, (res) => {
      res.resume();
      resolve(res.statusCode >= 200 && res.statusCode < 500);
    });
    req.on('error', () => resolve(false));
    req.setTimeout(800, () => {
      req.destroy();
      resolve(false);
    });
  });
}

function startStaticServer() {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const cleanUrl = (req.url || '/').split('?')[0];
      const relPath = cleanUrl === '/' ? 'index.html' : cleanUrl.replace(/^\/+/, '');
      const fullPath = path.resolve(PROJECT_ROOT, relPath);

      if (!fullPath.startsWith(PROJECT_ROOT)) {
        res.writeHead(403);
        res.end('Forbidden');
        return;
      }

      fs.readFile(fullPath, (err, content) => {
        if (err) {
          res.writeHead(404);
          res.end('Not found');
          return;
        }
        const ext = path.extname(fullPath).toLowerCase();
        res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
        res.end(content);
      });
    });

    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({
        server,
        url: `http://127.0.0.1:${addr.port}`
      });
    });
  });
}

async function ensureAppUrl() {
  const configuredUrl = process.env.APP_URL || `http://127.0.0.1:${DEFAULT_PORT}`;
  if (await isServerUp(configuredUrl)) {
    return { server: null, url: configuredUrl };
  }
  return startStaticServer();
}

async function createDriver() {
  const options = new chrome.Options();
  // Se ejecuta con ventana visible (sin --headless) para poder grabar el video demostrativo
  options.addArguments('--window-size=1280,900');
  options.addArguments('--disable-notifications');
  options.addArguments('--no-sandbox');

  const driver = await new Builder()
    .forBrowser('chrome')
    .setChromeOptions(options)
    .build();

  await driver.manage().setTimeouts({ implicit: 0, pageLoad: 15000, script: 10000 });
  return driver;
}

async function waitVisible(driver, locator, timeout = 10000) {
  const element = await driver.wait(until.elementLocated(locator), timeout);
  await driver.wait(until.elementIsVisible(element), timeout);
  return element;
}

async function waitHidden(driver, locator, timeout = 10000) {
  const element = await driver.wait(until.elementLocated(locator), timeout);
  await driver.wait(until.elementIsNotVisible(element), timeout);
  return element;
}

async function clearAndType(driver, locator, text) {
  const element = await waitVisible(driver, locator);
  await element.click();
  await element.sendKeys(Key.chord(Key.CONTROL, 'a'), Key.BACK_SPACE);
  if (text !== '') {
    await element.sendKeys(text);
  }
  return element;
}

async function selectByValue(driver, locator, value) {
  const selectEl = await waitVisible(driver, locator);
  if (!value) {
    await selectEl.sendKeys(Key.HOME);
    return;
  }
  const optionLocator = By.css(`option[value="${value}"]`);
  const optionEl = await selectEl.findElement(optionLocator);
  await optionEl.click();
}

async function resetApp(driver, baseUrl) {
  await driver.get(baseUrl);
  await driver.executeScript('localStorage.clear(); sessionStorage.clear();');
  await driver.navigate().refresh();
  await waitVisible(driver, By.id('login-section'));
}

async function loginAsAdmin(driver) {
  await clearAndType(driver, By.id('login-username'), 'admin');
  await clearAndType(driver, By.id('login-password'), 'Admin1234');
  const loginBtn = await waitVisible(driver, By.id('btn-login'));
  await loginBtn.click();
  await waitVisible(driver, By.id('crud-view'));
}

async function createStudent(driver, student) {
  await clearAndType(driver, By.id('nombre'), student.nombre);
  await clearAndType(driver, By.id('matricula'), student.matricula);
  await clearAndType(driver, By.id('correo'), student.correo);
  if (student.telefono !== undefined) {
    await clearAndType(driver, By.id('telefono'), student.telefono);
  }
  await selectByValue(driver, By.id('carrera'), student.carrera);

  const submitBtn = await waitVisible(driver, By.id('btn-submit'));
  await submitBtn.click();
  await waitVisible(driver, By.css('#alerts .alert-success'));
}

module.exports = {
  By,
  until,
  ensureAppUrl,
  createDriver,
  waitVisible,
  waitHidden,
  clearAndType,
  selectByValue,
  resetApp,
  loginAsAdmin,
  createStudent
};
