(function () {
  'use strict';

  var SESSION_KEY = 'crud_estudiantes_session';
  var VALID_CREDENTIALS = {
    username: 'admin',
    password: 'Admin1234'
  };
  var LIMITS = {
    usernameMin: 3,
    usernameMax: 20,
    passwordMin: 6,
    passwordMax: 32
  };

  var loginSection = document.getElementById('login-section');
  var loginForm = document.getElementById('login-form');
  var loginAlert = document.getElementById('login-alert');
  var crudView = document.getElementById('crud-view');
  var sessionBar = document.getElementById('session-bar');
  var sessionUser = document.getElementById('session-user');
  var btnLogout = document.getElementById('btn-logout');

  if (!loginSection || !loginForm || !crudView) { return; }

  function showLoginAlert(message) {
    if (!loginAlert) { return; }
    loginAlert.textContent = message;
    loginAlert.classList.remove('hidden');
  }

  function hideLoginAlert() {
    if (!loginAlert) { return; }
    loginAlert.textContent = '';
    loginAlert.classList.add('hidden');
  }

  function validateLogin(username, password) {
    var errors = {};

    if (!username) {
      errors.username = 'El usuario es obligatorio.';
    } else if (username.length < LIMITS.usernameMin) {
      errors.username = 'El usuario debe tener al menos ' + LIMITS.usernameMin + ' caracteres.';
    } else if (username.length > LIMITS.usernameMax) {
      errors.username = 'El usuario no puede superar los ' + LIMITS.usernameMax + ' caracteres.';
    }

    if (!password) {
      errors.password = 'La contraseña es obligatoria.';
    } else if (password.length < LIMITS.passwordMin) {
      errors.password = 'La contraseña debe tener al menos ' + LIMITS.passwordMin + ' caracteres.';
    } else if (password.length > LIMITS.passwordMax) {
      errors.password = 'La contraseña no puede superar los ' + LIMITS.passwordMax + ' caracteres.';
    }

    return errors;
  }

  function resetCrudState() {
    var studentForm = document.getElementById('student-form');
    var studentId = document.getElementById('student-id');
    var formTitle = document.getElementById('form-title');
    var btnSubmit = document.getElementById('btn-submit');
    var btnCancel = document.getElementById('btn-cancel');
    var alerts = document.getElementById('alerts');
    var search = document.getElementById('search');

    if (studentForm) {
      studentForm.reset();
      studentForm.dataset.mode = 'create';
      App.clearFieldErrors(studentForm);
    }
    if (studentId) { studentId.value = ''; }
    if (formTitle) { formTitle.textContent = 'Registrar estudiante'; }
    if (btnSubmit) { btnSubmit.textContent = 'Guardar'; }
    if (btnCancel) { btnCancel.classList.add('hidden'); }
    if (alerts) { alerts.innerHTML = ''; }
    if (search) { search.value = ''; }
    document.dispatchEvent(new CustomEvent('students:changed'));
  }

  function showCrud(username) {
    loginSection.classList.add('hidden');
    crudView.classList.remove('hidden');
    if (sessionBar) { sessionBar.classList.remove('hidden'); }
    if (sessionUser) { sessionUser.textContent = 'Usuario: ' + username; }
    document.dispatchEvent(new CustomEvent('students:changed'));
  }

  function showLogin() {
    crudView.classList.add('hidden');
    if (sessionBar) { sessionBar.classList.add('hidden'); }
    if (sessionUser) { sessionUser.textContent = ''; }
    loginSection.classList.remove('hidden');
    loginForm.reset();
    App.clearFieldErrors(loginForm);
    hideLoginAlert();
    if (loginForm.elements.username) { loginForm.elements.username.focus(); }
  }

  loginForm.addEventListener('submit', function (event) {
    event.preventDefault();
    hideLoginAlert();

    var username = loginForm.elements.username.value.trim();
    var password = loginForm.elements.password.value;
    var errors = validateLogin(username, password);

    if (Object.keys(errors).length > 0) {
      App.showFieldErrors(loginForm, errors);
      showLoginAlert('Por favor corrige los campos marcados en rojo.');
      return;
    }

    App.clearFieldErrors(loginForm);

    if (username !== VALID_CREDENTIALS.username || password !== VALID_CREDENTIALS.password) {
      showLoginAlert('Credenciales incorrectas. Verifica tu usuario y contraseña.');
      loginForm.elements.password.value = '';
      loginForm.elements.username.focus();
      return;
    }

    try {
      sessionStorage.setItem(SESSION_KEY, username);
    } catch (error) {
      console.warn('No se pudo guardar la sesión en sessionStorage.', error);
    }

    loginForm.reset();
    showCrud(username);
    App.showMessage('Bienvenido, ' + username + '. Sesión iniciada correctamente.', 'info');
  });

  if (btnLogout) {
    btnLogout.addEventListener('click', function () {
      try {
        sessionStorage.removeItem(SESSION_KEY);
      } catch (error) {
        console.warn('No se pudo limpiar la sesión.', error);
      }
      resetCrudState();
      showLogin();
    });
  }

  try {
    var savedUser = sessionStorage.getItem(SESSION_KEY);
    if (savedUser === VALID_CREDENTIALS.username) {
      showCrud(savedUser);
    } else {
      showLogin();
    }
  } catch (error) {
    showLogin();
  }
})();
