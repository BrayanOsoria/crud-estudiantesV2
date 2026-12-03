const fs = require('fs');
const path = require('path');
const addContext = require('mochawesome/addContext');

const SCREENSHOTS_DIR = path.resolve(__dirname, '../../screenshots');

function sanitizeFileName(name) {
  return String(name || 'captura')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .toLowerCase()
    .slice(0, 80);
}

async function captureTestScreenshot(driver, mochaContext) {
  if (!driver) { return null; }

  fs.mkdirSync(SCREENSHOTS_DIR, { recursive: true });

  const testTitle = mochaContext && mochaContext.currentTest
    ? mochaContext.currentTest.title
    : 'prueba';
  const state = mochaContext && mochaContext.currentTest && mochaContext.currentTest.state
    ? mochaContext.currentTest.state
    : 'executed';
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const fileName = `${sanitizeFileName(testTitle)}_${state}_${timestamp}.png`;
  const filePath = path.join(SCREENSHOTS_DIR, fileName);

  const imageBase64 = await driver.takeScreenshot();
  fs.writeFileSync(filePath, imageBase64, 'base64');

  if (mochaContext) {
    addContext(mochaContext, {
      title: `Captura (${state}): ${testTitle}`,
      value: `../screenshots/${fileName}`
    });
  }

  return filePath;
}

module.exports = {
  SCREENSHOTS_DIR,
  captureTestScreenshot
};
