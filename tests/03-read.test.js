const { expect } = require('chai');
const {
  By,
  ensureAppUrl,
  createDriver,
  waitVisible,
  clearAndType,
  resetApp,
  loginAsAdmin,
  createStudent
} = require('./helpers/driver');
const { captureTestScreenshot } = require('./helpers/screenshot');

describe('HU-03: Leer, listar y buscar estudiantes', function () {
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

  it('Camino feliz: debe listar los estudiantes registrados y filtrarlos con el buscador', async function () {
    await createStudent(driver, {
      nombre: 'Carlos Gómez',
      matricula: '20240010',
      correo: 'carlos@correo.com',
      telefono: '8095550010',
      carrera: 'Redes de Información'
    });
    await createStudent(driver, {
      nombre: 'Lucía Fernández',
      matricula: '20240011',
      correo: 'lucia@correo.com',
      telefono: '8095550011',
      carrera: 'Inteligencia Artificial'
    });

    expect(await (await waitVisible(driver, By.id('count'))).getText()).to.equal('2 estudiantes');

    const initialRows = await driver.findElements(By.css('#students-body tr'));
    expect(initialRows).to.have.lengthOf(2);

    await clearAndType(driver, By.id('search'), 'Lucía');

    await driver.wait(async () => {
      const rows = await driver.findElements(By.css('#students-body tr'));
      return rows.length === 1;
    }, 5000);

    const filteredText = await (await waitVisible(driver, By.css('#students-body tr'))).getText();
    expect(filteredText).to.include('Lucía Fernández');
    expect(filteredText).to.include('2024-0011');
  });

  it('Prueba negativa: debe mostrar mensaje de sin coincidencias cuando la búsqueda no encuentra registros', async function () {
    await createStudent(driver, {
      nombre: 'Pedro Sánchez',
      matricula: '20240012',
      correo: 'pedro.s@correo.com',
      carrera: 'Ciberseguridad'
    });

    await clearAndType(driver, By.id('search'), 'InexistenteXYZ999');

    const emptyRow = await waitVisible(driver, By.css('#students-body tr.empty-row'));
    expect(await emptyRow.getText()).to.equal('Ningún estudiante coincide con la búsqueda.');
  });

  it('Prueba de límites: debe mostrar estado vacío con 0 registros, singular con 1 y filtrar con 1 carácter', async function () {
    // Límite 0 registros
    expect(await (await waitVisible(driver, By.id('count'))).getText()).to.equal('0 estudiantes');
    const emptyInitial = await waitVisible(driver, By.css('#students-body tr.empty-row'));
    expect(await emptyInitial.getText()).to.equal('Aún no hay estudiantes registrados.');

    // Límite 1 registro (etiqueta en singular)
    await createStudent(driver, {
      nombre: 'Elena Ruiz',
      matricula: '20240013',
      correo: 'elena@correo.com',
      carrera: 'Multimedia'
    });
    expect(await (await waitVisible(driver, By.id('count'))).getText()).to.equal('1 estudiante');

    // Búsqueda con longitud mínima de 1 carácter
    await clearAndType(driver, By.id('search'), 'E');
    const matchText = await (await waitVisible(driver, By.css('#students-body tr:not(.empty-row)'))).getText();
    expect(matchText).to.include('Elena Ruiz');
  });
});
