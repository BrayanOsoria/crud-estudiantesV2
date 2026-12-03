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

describe('HU-02: Crear estudiante', function () {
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

  it('Camino feliz: debe registrar un estudiante con datos válidos y mostrarlo en la tabla', async function () {
    await createStudent(driver, {
      nombre: 'María Pérez',
      matricula: '20240001',
      correo: 'maria@correo.com',
      telefono: '8095551234',
      carrera: 'Desarrollo de Software'
    });

    const successAlert = await waitVisible(driver, By.css('#alerts .alert-success'));
    expect(await successAlert.getText()).to.include('Estudiante "María Pérez" registrado correctamente.');

    const countBadge = await waitVisible(driver, By.id('count'));
    expect(await countBadge.getText()).to.equal('1 estudiante');

    const rowText = await (await waitVisible(driver, By.css('#students-body tr'))).getText();
    expect(rowText).to.include('María Pérez');
    expect(rowText).to.include('2024-0001');
    expect(rowText).to.include('maria@correo.com');
    expect(rowText).to.include('809-555-1234');
    expect(rowText).to.include('Desarrollo de Software');
  });

  it('Prueba negativa: debe impedir crear estudiante con campos vacíos o correo inválido', async function () {
    // 1. Envío de formulario vacío
    await (await waitVisible(driver, By.id('btn-submit'))).click();

    const errorAlert = await waitVisible(driver, By.css('#alerts .alert-error'));
    expect(await errorAlert.getText()).to.equal('Revisa los campos marcados en rojo.');

    const nombreErr = await driver.findElement(By.css('#student-form [data-error-for="nombre"]'));
    const matErr = await driver.findElement(By.css('#student-form [data-error-for="matricula"]'));
    const correoErr = await driver.findElement(By.css('#student-form [data-error-for="correo"]'));
    const carreraErr = await driver.findElement(By.css('#student-form [data-error-for="carrera"]'));

    expect(await nombreErr.getText()).to.equal('El nombre es obligatorio.');
    expect(await matErr.getText()).to.equal('La matrícula es obligatoria.');
    expect(await correoErr.getText()).to.equal('El correo es obligatorio.');
    expect(await carreraErr.getText()).to.equal('Selecciona una carrera.');

    // 2. Correo con formato inválido
    await clearAndType(driver, By.id('nombre'), 'Juan López');
    await clearAndType(driver, By.id('matricula'), '20240002');
    await clearAndType(driver, By.id('correo'), 'correo-sin-arroba');
    await selectByValue(driver, By.id('carrera'), 'Ciberseguridad');
    await (await waitVisible(driver, By.id('btn-submit'))).click();

    const invalidEmailErr = await driver.findElement(By.css('#student-form [data-error-for="correo"]'));
    expect(await invalidEmailErr.getText()).to.equal('Ingresa un correo válido (ej: nombre@dominio.com).');
    expect(await (await waitVisible(driver, By.id('count'))).getText()).to.equal('0 estudiantes');
  });

  it('Prueba de límites: debe rechazar nombre de 2 caracteres y aceptar límites exactos de 3 y 60 caracteres', async function () {
    // Límite inferior inválido (2 caracteres)
    await clearAndType(driver, By.id('nombre'), 'Ab');
    await clearAndType(driver, By.id('matricula'), '20240003');
    await clearAndType(driver, By.id('correo'), 'ab@correo.com');
    await selectByValue(driver, By.id('carrera'), 'Multimedia');
    await (await waitVisible(driver, By.id('btn-submit'))).click();

    const minErr = await driver.findElement(By.css('#student-form [data-error-for="nombre"]'));
    expect(await minErr.getText()).to.equal('El nombre debe tener al menos 3 caracteres.');
    expect(await (await waitVisible(driver, By.id('count'))).getText()).to.equal('0 estudiantes');

    // Límite mínimo exacto válido (3 caracteres)
    await clearAndType(driver, By.id('nombre'), 'Ana');
    await (await waitVisible(driver, By.id('btn-submit'))).click();
    await waitVisible(driver, By.css('#alerts .alert-success'));
    expect(await (await waitVisible(driver, By.id('count'))).getText()).to.equal('1 estudiante');

    // Límite máximo exacto válido (60 caracteres)
    const maxName = 'A'.repeat(60);
    await createStudent(driver, {
      nombre: maxName,
      matricula: '20240004',
      correo: 'maximo60@correo.com',
      carrera: 'Redes de Información'
    });

    expect(await (await waitVisible(driver, By.id('count'))).getText()).to.equal('2 estudiantes');
    const secondRowName = await driver.findElement(By.css('#students-body tr:nth-child(2) td:nth-child(2)')).getText();
    expect(secondRowName).to.equal(maxName);
    expect(secondRowName).to.have.lengthOf(60);
  });
});
