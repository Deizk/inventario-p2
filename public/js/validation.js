(function () {
  const TEXT_TYPES = ['text', 'email', 'search', 'tel', 'password', 'url'];

  function isTextControl(field) {
    if (field.tagName === 'TEXTAREA') return true;
    return field.tagName === 'INPUT' && TEXT_TYPES.indexOf(field.type) !== -1;
  }

  function getFieldLabel(field) {
    return (
      field.dataset.fieldLabel ||
      field.getAttribute('aria-label') ||
      field.name ||
      'campo'
    );
  }

  function getErrorElement(field) {
    if (!field.id) return null;
    return document.getElementById(field.id + '-error');
  }

  function updateDescribedBy(field, errorId, add) {
    const current = (field.getAttribute('aria-describedby') || '')
      .split(/\s+/)
      .filter(Boolean);

    if (add) {
      if (current.indexOf(errorId) === -1) current.push(errorId);
    } else {
      const index = current.indexOf(errorId);
      if (index !== -1) current.splice(index, 1);
    }

    if (current.length) {
      field.setAttribute('aria-describedby', current.join(' '));
    } else {
      field.removeAttribute('aria-describedby');
    }
  }

  function setFieldError(field, message) {
    field.setAttribute('aria-invalid', 'true');
    field.classList.add('field-invalid');

    const errorElement = getErrorElement(field);
    if (!errorElement) return;

    errorElement.textContent = message;
    errorElement.classList.remove('hidden');
    if (errorElement.id) updateDescribedBy(field, errorElement.id, true);
  }

  function clearFieldError(field) {
    field.removeAttribute('aria-invalid');
    field.classList.remove('field-invalid');

    const errorElement = getErrorElement(field);
    if (!errorElement) return;

    errorElement.textContent = '';
    errorElement.classList.add('hidden');
    if (errorElement.id) updateDescribedBy(field, errorElement.id, false);
  }

  function getMessage(field) {
    if (
      !field ||
      field.disabled ||
      field.type === 'hidden' ||
      field.type === 'submit' ||
      field.type === 'button' ||
      field.type === 'reset' ||
      field.type === 'file' ||
      field.hasAttribute('data-skip-validation')
    ) {
      return '';
    }

    const label = getFieldLabel(field);
    const value = field.value == null ? '' : String(field.value);

    if (field.type === 'checkbox' || field.type === 'radio') {
      if (field.required && !field.checked) {
        return field.dataset.requiredMessage || 'Debes marcar ' + label + '.';
      }
      return '';
    }

    const empty = field.tagName === 'SELECT' ? value === '' : value.trim() === '';

    if (field.required && (empty || (isTextControl(field) && value.trim() === ''))) {
      if (field.dataset.requiredMessage) return field.dataset.requiredMessage;
      if (field.tagName === 'SELECT') {
        return 'Selecciona una opcion en ' + label + '.';
      }
      return 'Completa el campo ' + label + '.';
    }

    if (field.tagName === 'INPUT' && field.type === 'number') {
      if (field.validity && field.validity.badInput) {
        return field.dataset.numberMessage || 'Ingresa un valor numerico valido.';
      }
      if (value === '') return '';
    }

    if (isTextControl(field) && value.trim() === '') return '';

    const maxLength = Number(field.getAttribute('maxlength'));
    if (Number.isFinite(maxLength) && maxLength > 0 && value.length > maxLength) {
      return field.dataset.maxlengthMessage || 'No puede superar ' + maxLength + ' caracteres.';
    }

    const validity = field.validity || {};

    if (validity.badInput) {
      return field.dataset.numberMessage || 'Ingresa un valor numerico valido.';
    }

    if (validity.typeMismatch) {
      if (field.type === 'email') {
        return field.dataset.typeMessage || 'Ingresa un correo electronico valido.';
      }
      return field.dataset.typeMessage || 'El formato de ' + label + ' no es valido.';
    }

    if (validity.tooShort) {
      return (
        field.dataset.minlengthMessage ||
        'Debe tener al menos ' + field.getAttribute('minlength') + ' caracteres.'
      );
    }

    if (validity.tooLong) {
      return field.dataset.maxlengthMessage || 'No puede superar ' + maxLength + ' caracteres.';
    }

    if (validity.rangeUnderflow) {
      return field.dataset.minMessage || 'El valor minimo es ' + field.min + '.';
    }

    if (validity.rangeOverflow) {
      return field.dataset.maxMessage || 'El valor maximo es ' + field.max + '.';
    }

    if (validity.stepMismatch) {
      if (Number(field.getAttribute('step')) === 1) {
        return field.dataset.stepMessage || 'Ingresa un numero entero valido.';
      }
      return field.dataset.stepMessage || 'Ingresa un valor numerico valido.';
    }

    if (validity.patternMismatch) {
      return field.dataset.patternMessage || 'El formato de ' + label + ' no es valido.';
    }

    if (field.dataset.validate === 'phone' && value.trim() !== '') {
      const phone = value.trim();
      const digits = phone.replace(/\D/g, '');
      const formatValid = /^\+?[0-9()\-\s]+$/.test(phone);

      if (!formatValid || phone.length > 30 || digits.length < 7 || digits.length > 15) {
        return (
          field.dataset.phoneMessage ||
          'Ingresa un telefono valido de 7 a 15 digitos. Solo se permiten numeros, espacios, +, - y parentesis.'
        );
      }
    }

    return '';
  }

  function validateField(field, options) {
    const showError = !options || options.showError !== false;
    const message = getMessage(field);

    if (!showError) return message;

    if (message) {
      setFieldError(field, message);
    } else {
      clearFieldError(field);
    }

    return message;
  }

  function getSummary(form) {
    let summary = form.querySelector('[data-form-errors]');
    if (!summary) {
      summary = document.createElement('div');
      summary.setAttribute('data-form-errors', '');
      summary.setAttribute('role', 'alert');
      summary.setAttribute('tabindex', '-1');
      summary.className =
        'mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-700';
      const title = document.createElement('p');
      title.className = 'font-semibold';
      title.textContent = 'Revisa la informacion ingresada:';
      const list = document.createElement('ul');
      list.setAttribute('data-form-errors-list', '');
      list.className = 'mt-1 list-disc space-y-0.5 pl-5';
      summary.appendChild(title);
      summary.appendChild(list);
      form.prepend(summary);
    }

    if (!summary.querySelector('[data-form-errors-list]')) {
      const list = document.createElement('ul');
      list.setAttribute('data-form-errors-list', '');
      list.className = 'mt-1 list-disc space-y-0.5 pl-5';
      summary.appendChild(list);
    }

    return summary;
  }

  function setSummary(form, messages) {
    const summary = getSummary(form);
    const list = summary.querySelector('[data-form-errors-list]');

    list.replaceChildren();
    if (!messages.length) {
      summary.classList.add('hidden');
      return;
    }

    messages.forEach(function (message) {
      const item = document.createElement('li');
      item.textContent = message;
      list.appendChild(item);
    });
    summary.classList.remove('hidden');
  }

  function formControls(form) {
    return Array.prototype.slice.call(form.elements).filter(function (field) {
      return field.matches('input, select, textarea');
    });
  }

  function refreshSummaryAfterCorrection(form) {
    const summary = form.querySelector('[data-form-errors]');
    if (!summary || summary.classList.contains('hidden')) return;

    const hasInvalid = formControls(form).some(function (field) {
      return field.getAttribute('aria-invalid') === 'true';
    });

    if (!hasInvalid) setSummary(form, []);
  }

  function validateForm(form) {
    const controls = formControls(form);
    const errors = [];
    let firstInvalid = null;

    controls.forEach(function (field) {
      const message = validateField(field);
      if (message) {
        errors.push(message);
        if (!firstInvalid) firstInvalid = field;
      }
    });

    setSummary(form, errors);
    return { valid: errors.length === 0, errors: errors, firstInvalid: firstInvalid };
  }

  function initCounters() {
    document.querySelectorAll('[data-counter-for]').forEach(function (counter) {
      const field = document.getElementById(counter.dataset.counterFor);
      if (!field) return;

      const max = field.getAttribute('maxlength');
      function update() {
        counter.textContent = field.value.length + (max ? '/' + max : '');
      }

      field.addEventListener('input', update);
      update();
    });
  }

  function resetSubmitState(form) {
    delete form.dataset.submitting;
    const button = form.querySelector('[data-submit-button], button[type="submit"], input[type="submit"]');
    if (!button) return;

    if (button.tagName === 'BUTTON' && typeof button.dataset.originalHtml === 'string') {
      button.innerHTML = button.dataset.originalHtml;
      delete button.dataset.originalHtml;
    }
    button.disabled = false;
  }

  function setLoadingState(form, submitter) {
    const button =
      submitter ||
      form.querySelector('[data-submit-button], button[type="submit"], input[type="submit"]');

    if (!button) return;

    const loadingText =
      form.dataset.loadingText ||
      (button.dataset && button.dataset.loadingText) ||
      'Guardando...';

    if (button.tagName === 'BUTTON') {
      button.dataset.originalHtml = button.innerHTML;
      button.disabled = true;
      button.innerHTML = '';

      const spinner = document.createElement('span');
      spinner.className = 'btn-spinner';
      spinner.setAttribute('aria-hidden', 'true');
      button.appendChild(spinner);
      button.appendChild(document.createTextNode(loadingText));
    } else {
      button.disabled = true;
    }
  }

  function initForm(form) {
    form.noValidate = true;

    formControls(form).forEach(function (field) {
      const eventName =
        field.tagName === 'SELECT' || field.type === 'checkbox' || field.type === 'radio'
          ? 'change'
          : 'input';

      field.addEventListener(eventName, function () {
        if (form.dataset.submitting === 'true') return;

        if (field.getAttribute('aria-invalid') === 'true') {
          validateField(field);
          refreshSummaryAfterCorrection(form);
        }
      });

      field.addEventListener('blur', function () {
        if (form.dataset.submitting === 'true') return;
        if (
          field.getAttribute('aria-invalid') === 'true' ||
          (field.value && field.value.trim() !== '')
        ) {
          validateField(field);
          refreshSummaryAfterCorrection(form);
        }
      });
    });

    form.addEventListener('submit', function (event) {
      if (form.dataset.submitting === 'true') {
        event.preventDefault();
        return;
      }

      const result = validateForm(form);
      if (!result.valid) {
        event.preventDefault();
        if (result.firstInvalid) {
          result.firstInvalid.focus({ preventScroll: true });
          if (typeof result.firstInvalid.scrollIntoView === 'function') {
            result.firstInvalid.scrollIntoView({ block: 'center', behavior: 'smooth' });
          }
        }
        return;
      }

      form.dataset.submitting = 'true';
      setLoadingState(form, event.submitter);
    });
  }

  function init() {
    initCounters();
    document.querySelectorAll('form[data-validate]').forEach(initForm);
  }

  window.addEventListener('pageshow', function () {
    document.querySelectorAll('form[data-validate]').forEach(resetSubmitState);
  });

  window.InventarioValidation = {
    getMessage: getMessage,
    validateField: validateField,
    setFieldError: setFieldError,
    clearFieldError: clearFieldError,
    validateForm: validateForm
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
