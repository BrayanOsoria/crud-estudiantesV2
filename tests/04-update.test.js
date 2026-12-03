const { expect } = require('chai');
const {
  By,
  ensureAppUrl,
  createDriver,
  waitVisible,
  clearAndType,
  selectByValue,
  resetApp,
  loginAsAdmin,
  createStudent
} = require('./helpers/driver');
const { captureTestScreenshot } = require('./helpers/screenshot');

describe('HU-04: Actualizar estudiante', function () {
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
    await loginAsAdmin(driver);
    await createStudent(driver, {
      nombre: 'Pedro Martínez',
      matricula: '20240020',
      correo: 'pedro@correo.com',
      telefono: '8095552020',
      carrera: 'Desarrollo de Software'
    });
  });

  afterEach(async function () {
    await captureTestScreenshot(driver, this);
  });

  after(async function () {
    if (driver) { await driver.quit(); }
    if (appServer) { appServer.close(); }
  });

  it('Camino feliz: debe cargar el estudiante en modo edición y guardar los cambios', async function () {
    await (await waitVisible(driver, By.css('#students-body button[data-action="edit"]'))).click();

    await driver.wait(async () => {
      const title = await driver.findElement(By.id('form-title')).getText();
      return title === 'Editar estudiante';
    }, 5000);

    expect(await (await waitVisible(driver, By.id('btn-submit'))).getText()).to.equal('Actualizar');
    expect(await (await waitVisible(driver, By.id('btn-cancel'))).isDisplayed()).to.be.true;

    await clearAndType(driver, By.id('nombre'), 'Pedro Martínez Jr.');
    await selectByValue(driver, By.id('carrera'), 'Inteligencia Artificial');
    await (await waitVisible(driver, By.id('btn-submit'))).click();

    await driver.wait(async () => {
      const alerts = await driver.findElements(By.css('#alerts .alert-success'));
      for (const el of alerts) {
        if ((await el.getText()).includes('actualizado correctamente')) { return true; }
      }
      return false;
    }, 5000);

    const rowText = await (await waitVisible(driver, By.css('#students-body tr'))).getText();
    expect(rowText).to.include('Pedro Martínez Jr.');
    expect(rowText).to.include('Inteligencia Artificial');
    expect(await (await waitVisible(driver, By.id('form-title'))).getText()).to.equal('Registrar estudiante');
  });

  it('Prueba negativa: debe impedir actualizar con datos inválidos y conservar los datos al cancelar', async function () {
    await (await waitVisible(driver, By.css('#students-body button[data-action="edit"]'))).click();
    await waitVisible(driver, By.id('btn-cancel'));

    await clearAndType(driver, By.id('nombre'), '');
    await clearAndType(driver, By.id('correo'), 'correo-invalido');
    await (await waitVisible(driver, By.id('btn-submit'))).click();

    const errorAlert = await waitVisible(driver, By.css('#alerts .alert-error'));
    expect(await errorAlert.getText()).to.equal('Revisa los campos marcados en rojo.');

    const nombreErr = await driver.findElement(By.css('#student-form [data-error-for="nombre"]'));
    const correoErr = await driver.findElement(By.css('#student-form [data-error-for="correo"]'));
    expect(await nombreErr.getText()).to.equal('El nombre es obligatorio.');
    expect(await correoErr.getText()).to.equal('Ingresa un correo válido (ej: nombre@dominio.com).');

    // Al cancelar edición el registro original permanece intacto
    await (await waitVisible(driver, By.id('btn-cancel'))).click();
    await driver.wait(async () => {
      const title = await driver.findElement(By.id('form-title')).getText();
      return title === 'Registrar estudiante';
    }, 5000);

    const rowText = await (await waitVisible(driver, By.css('#students-body tr'))).getText();
    expect(rowText).to.include('Pedro Martínez');
    expect(rowText).to.include('pedro@correo.com');
  });

  it('Prueba de límites: debe rechazar nombre de 2 caracteres y permitir actualizar hasta el límite de 60 caracteres', async function () {
    await (await waitVisible(driver, By.css('#students-body button[data-action="edit"]'))).click();
    await waitVisible(driver, By.id('btn-cancel'));

    // Debajo del mínimo (2 caracteres)
    await clearAndType(driver, By.id('nombre'), 'Pe');
    await (await waitVisible(driver, By.id('btn-submit'))).click();

    const minErr = await driver.findElement(By.css('#student-form [data-error-for="nombre"]'));
    expect(await minErr.getText()).to.equal('El nombre debe tener al menos 3 caracteres.');

    // Límite máximo exacto (60 caracteres)
    const maxName = 'B'.repeat(60);
    await clearAndType(driver, By.id('nombre'), maxName);
    await (await waitVisible(driver, By.id('btn-submit'))).click();

    await driver.wait(async () => {
      const nameCell = await driver.findElement(By.css('#students-body tr td:nth-child(2)')).getText();
      return nameCell === maxName;
    }, 5000);

    const updatedName = await driver.findElement(By.css('#students-body tr td:nth-child(2)')).getText();
    expect(updatedName).to.have.lengthOf(60);
  });
});
