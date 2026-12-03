const { expect } = require('chai');
const {
  By,
  until,
  ensureAppUrl,
  createDriver,
  waitVisible,
  waitHidden,
  clearAndType,
  resetApp
} = require('./helpers/driver');
const { captureTestScreenshot } = require('./helpers/screenshot');

describe('HU-01: Inicio de sesión (Login)', function () {
  let driver;
  let appServer;
  let baseUrl;

  before(async function () {
    const app = await ensureAppUrl();
    appServer = app.server;
    baseUrl = app.url;
    driver = await createDriver();
  });

  beforeEach(async function () {
    await resetApp(driver, baseUrl);
  });

  afterEach(async function () {
    await captureTestScreenshot(driver, this);
  });

  after(async function () {
    if (driver) { await driver.quit(); }
    if (appServer) { appServer.close(); }
  });

  it('Camino feliz: debe iniciar sesión con credenciales válidas, mostrar el CRUD y permitir cerrar sesión', async function () {
    const loginSection = await waitVisible(driver, By.id('login-section'));
    expect(await loginSection.isDisplayed()).to.be.true;

    const crudHidden = await driver.findElement(By.id('crud-view'));
    expect(await crudHidden.isDisplayed()).to.be.false;

    await clearAndType(driver, By.id('login-username'), 'admin');
    await clearAndType(driver, By.id('login-password'), 'Admin1234');
    await (await waitVisible(driver, By.id('btn-login'))).click();

    const crudView = await waitVisible(driver, By.id('crud-view'));
    expect(await crudView.isDisplayed()).to.be.true;

    await waitHidden(driver, By.id('login-section'));

    const sessionUser = await waitVisible(driver, By.id('session-user'));
    expect(await sessionUser.getText()).to.include('admin');

    const welcomeAlert = await waitVisible(driver, By.css('#alerts .alert-info'));
    expect(await welcomeAlert.getText()).to.include('Sesión iniciada correctamente');

    // Cerrar sesión debe volver a mostrar el login y ocultar el CRUD
    await (await waitVisible(driver, By.id('btn-logout'))).click();
    await waitVisible(driver, By.id('login-section'));
    await waitHidden(driver, By.id('crud-view'));
  });

  it('Prueba negativa: debe rechazar campos vacíos y credenciales incorrectas mostrando error visible', async function () {
    // 1. Intento con campos vacíos
    await (await waitVisible(driver, By.id('btn-login'))).click();

    const alertEl = await waitVisible(driver, By.id('login-alert'));
    expect(await alertEl.getText()).to.include('corrige los campos');

    const userError = await driver.findElement(By.css('#login-form [data-error-for="username"]'));
    const passError = await driver.findElement(By.css('#login-form [data-error-for="password"]'));
    expect(await userError.getText()).to.equal('El usuario es obligatorio.');
    expect(await passError.getText()).to.equal('La contraseña es obligatoria.');

    // 2. Intento con credenciales inválidas
    await clearAndType(driver, By.id('login-username'), 'admin');
    await clearAndType(driver, By.id('login-password'), 'ClaveIncorrecta99');
    await (await waitVisible(driver, By.id('btn-login'))).click();

    const authAlert = await waitVisible(driver, By.id('login-alert'));
    expect(await authAlert.getText()).to.include('Credenciales incorrectas');

    const crudView = await driver.findElement(By.id('crud-view'));
    expect(await crudView.isDisplayed()).to.be.false;
  });

  it('Prueba de límites: debe validar longitudes mínimas (3/6) y máximas (20/32) en usuario y contraseña', async function () {
    // Debajo del mínimo: usuario de 2 caracteres y contraseña de 5 caracteres
    await clearAndType(driver, By.id('login-username'), 'ad');
    await clearAndType(driver, By.id('login-password'), '12345');
    await (await waitVisible(driver, By.id('btn-login'))).click();

    await waitVisible(driver, By.id('login-alert'));
    const minUserErr = await driver.findElement(By.css('#login-form [data-error-for="username"]'));
    const minPassErr = await driver.findElement(By.css('#login-form [data-error-for="password"]'));
    expect(await minUserErr.getText()).to.equal('El usuario debe tener al menos 3 caracteres.');
    expect(await minPassErr.getText()).to.equal('La contraseña debe tener al menos 6 caracteres.');

    // Encima del máximo: usuario de 21 caracteres y contraseña de 33 caracteres
    await clearAndType(driver, By.id('login-username'), 'u'.repeat(21));
    await clearAndType(driver, By.id('login-password'), 'p'.repeat(33));
    await (await waitVisible(driver, By.id('btn-login'))).click();

    await driver.wait(async () => {
      const msg = await driver.findElement(By.css('#login-form [data-error-for="username"]')).getText();
      return msg.includes('20 caracteres');
    }, 5000);

    const maxUserErr = await driver.findElement(By.css('#login-form [data-error-for="username"]'));
    const maxPassErr = await driver.findElement(By.css('#login-form [data-error-for="password"]'));
    expect(await maxUserErr.getText()).to.equal('El usuario no puede superar los 20 caracteres.');
    expect(await maxPassErr.getText()).to.equal('La contraseña no puede superar los 32 caracteres.');
  });
});
