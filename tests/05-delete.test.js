const { expect } = require('chai');
const {
  By,
  ensureAppUrl,
  createDriver,
  waitVisible,
  waitHidden,
  resetApp,
  loginAsAdmin,
  createStudent
} = require('./helpers/driver');
const { captureTestScreenshot } = require('./helpers/screenshot');

describe('HU-05: Eliminar estudiante', function () {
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
  });

  afterEach(async function () {
    await captureTestScreenshot(driver, this);
  });

  after(async function () {
    if (driver) { await driver.quit(); }
    if (appServer) { appServer.close(); }
  });

  it('Camino feliz: debe confirmar la eliminación y remover al estudiante de la tabla', async function () {
    await createStudent(driver, {
      nombre: 'Ana Torres',
      matricula: '20240030',
      correo: 'ana.t@correo.com',
      carrera: 'Desarrollo de Software'
    });
    await createStudent(driver, {
      nombre: 'Luis Díaz',
      matricula: '20240031',
      correo: 'luis.d@correo.com',
      carrera: 'Ciberseguridad'
    });

    const firstDeleteBtn = await waitVisible(driver, By.css('#students-body tr:nth-child(1) button[data-action="delete"]'));
    await firstDeleteBtn.click();

    await waitVisible(driver, By.id('confirm-dialog'));
    const confirmText = await (await waitVisible(driver, By.id('confirm-text'))).getText();
    expect(confirmText).to.include('Ana Torres');

    await (await waitVisible(driver, By.id('confirm-accept'))).click();
    await waitHidden(driver, By.id('confirm-dialog'));

    await driver.wait(async () => {
      const countText = await driver.findElement(By.id('count')).getText();
      return countText === '1 estudiante';
    }, 5000);

    const remainingText = await (await waitVisible(driver, By.css('#students-body tr'))).getText();
    expect(remainingText).to.include('Luis Díaz');
    expect(remainingText).to.not.include('Ana Torres');
  });

  it('Prueba negativa: debe cancelar la eliminación y conservar el registro cuando se presiona Cancelar', async function () {
    await createStudent(driver, {
      nombre: 'Sofía Vargas',
      matricula: '20240032',
      correo: 'sofia@correo.com',
      carrera: 'Redes de Información'
    });

    await (await waitVisible(driver, By.css('#students-body button[data-action="delete"]'))).click();
    await waitVisible(driver, By.id('confirm-dialog'));

    await (await waitVisible(driver, By.id('confirm-cancel'))).click();
    await waitHidden(driver, By.id('confirm-dialog'));

    expect(await (await waitVisible(driver, By.id('count'))).getText()).to.equal('1 estudiante');
    const rowText = await (await waitVisible(driver, By.css('#students-body tr'))).getText();
    expect(rowText).to.include('Sofía Vargas');
  });

  it('Prueba de límites: al eliminar el último estudiante la tabla debe volver al estado vacío (0 estudiantes)', async function () {
    await createStudent(driver, {
      nombre: 'Último Registro',
      matricula: '20240033',
      correo: 'ultimo@correo.com',
      carrera: 'Multimedia'
    });

    expect(await (await waitVisible(driver, By.id('count'))).getText()).to.equal('1 estudiante');

    await (await waitVisible(driver, By.css('#students-body button[data-action="delete"]'))).click();
    await waitVisible(driver, By.id('confirm-dialog'));
    await (await waitVisible(driver, By.id('confirm-accept'))).click();
    await waitHidden(driver, By.id('confirm-dialog'));

    const emptyRow = await waitVisible(driver, By.css('#students-body tr.empty-row'));
    expect(await emptyRow.getText()).to.equal('Aún no hay estudiantes registrados.');
    expect(await (await waitVisible(driver, By.id('count'))).getText()).to.equal('0 estudiantes');
  });
});
