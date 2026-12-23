(function () {
  const validationApi = window.InventarioValidation || null;
  const sidebar = document.getElementById('sidebar');
  const backdrop = document.getElementById('sidebar-backdrop');
  const toggle = document.getElementById('sidebar-toggle');

  function closeSidebar() {
    if (!sidebar || !backdrop) return;
    sidebar.classList.add('-translate-x-full');
    backdrop.classList.add('hidden');
  }

  if (toggle && sidebar && backdrop) {
    toggle.addEventListener('click', function () {
      sidebar.classList.toggle('-translate-x-full');
      backdrop.classList.toggle('hidden');
    });
    backdrop.addEventListener('click', closeSidebar);
  }

  document.querySelectorAll('[data-flash]').forEach(function (flash) {
    const close = flash.querySelector('[data-flash-close]');
    if (close) {
      close.addEventListener('click', function () {
        flash.remove();
      });
    }
    window.setTimeout(function () {
      flash.remove();
    }, 5000);
  });

  const dialog = document.getElementById('confirm-dialog');
  let pendingForm = null;

  if (dialog) {
    const title = dialog.querySelector('#confirm-title');
    const message = dialog.querySelector('#confirm-message');
    const accept = dialog.querySelector('[data-confirm-accept]');
    const cancel = dialog.querySelector('[data-confirm-cancel]');

    document.querySelectorAll('form[data-confirm]').forEach(function (form) {
      form.addEventListener('submit', function (event) {
        if (form.dataset.confirmed === 'true') return;

        event.preventDefault();
        pendingForm = form;
        if (title) title.textContent = form.dataset.confirmTitle || 'Confirmar accion';
        if (message) message.textContent = form.dataset.confirm || '¿Deseas continuar?';
        dialog.showModal();
      });
    });

    if (cancel) {
      cancel.addEventListener('click', function () {
        pendingForm = null;
        dialog.close();
      });
    }

    if (accept) {
      accept.addEventListener('click', function () {
        if (pendingForm) {
          pendingForm.dataset.confirmed = 'true';
          pendingForm.submit();
        }
        dialog.close();
      });
    }

    dialog.addEventListener('cancel', function () {
      pendingForm = null;
    });
  }

  const movementForm = document.getElementById('movement-form');
  if (movementForm) {
    const productSelect = movementForm.querySelector('[name="product"]');
    const typeSelect = movementForm.querySelector('[name="type"]');
    const quantityInput = movementForm.querySelector('[name="quantity"]');
    const hint = document.getElementById('stock-hint');

    function updateStockHint() {
      if (productSelect && hint) {
        const option = productSelect.options[productSelect.selectedIndex];
        const stock = option ? option.dataset.stock : '';
        hint.textContent =
          stock !== undefined && stock !== '' ? 'Stock actual: ' + stock + ' unidades' : '';
      }

      if (quantityInput && typeSelect) {
        quantityInput.min = typeSelect.value === 'ajuste' ? '0' : '1';
        if (
          validationApi &&
          quantityInput.getAttribute('aria-invalid') === 'true'
        ) {
          validationApi.validateField(quantityInput);
        }
      }
    }

    if (productSelect) productSelect.addEventListener('change', updateStockHint);
    if (typeSelect) typeSelect.addEventListener('change', updateStockHint);
    updateStockHint();
  }

  const messagePanel = document.getElementById('message-panel');
  if (messagePanel) {
    const panelTitle = document.getElementById('message-panel-title');
    const panelPhone = document.getElementById('message-panel-phone');
    const messageForm = document.getElementById('message-form');
    const messageText = document.getElementById('message-text');
    const messageCount = document.getElementById('message-count');
    const messageError = document.getElementById('message-error');
    const messageSuccess = document.getElementById('message-success');
    const messageFallback = document.getElementById('message-whatsapp-fallback');
    const messageWhatsappLink = document.getElementById('message-whatsapp-link');
    const sendButton = document.getElementById('message-send');
    const copyButton = document.getElementById('message-copy');
    const historyContainer = document.getElementById('message-history');
    const historyCount = document.getElementById('message-history-count');
    const closeButtons = messagePanel.querySelectorAll('[data-message-close]');
    const templateButtons = messagePanel.querySelectorAll('[data-message-template]');
    const templateLabels = {
      pedido: 'Pedido',
      cotizacion: 'Cotizacion',
      recordatorio: 'Recordatorio',
      personalizado: 'Personalizado'
    };

    let currentSupplier = null;
    let selectedTemplate = 'personalizado';
    let historyRequest = 0;

    function clearFeedback() {
      messageError.textContent = '';
      messageError.classList.add('hidden');
      messageSuccess.textContent = '';
      messageSuccess.classList.add('hidden');
      messageFallback.classList.add('hidden');
      messageWhatsappLink.href = '#';
    }

    function showError(text) {
      clearFeedback();
      messageError.textContent = text;
      messageError.classList.remove('hidden');
    }

    function showSuccess(text) {
      messageError.textContent = '';
      messageError.classList.add('hidden');
      messageSuccess.textContent = text;
      messageSuccess.classList.remove('hidden');
    }

    function updateCount() {
      messageCount.textContent = String(messageText.value.length);
    }

    function setTemplateButtons(activeTemplate) {
      templateButtons.forEach(function (button) {
        button.setAttribute('aria-pressed', String(button.dataset.messageTemplate === activeTemplate));
      });
    }

    function buildTemplateMessage(template, supplierName, contactName) {
      const greeting = contactName ? 'Hola ' + contactName + ',' : 'Hola,';
      if (template === 'pedido') {
        return greeting + ' somos del inventario. Queremos realizar un pedido a ' + supplierName + '. ¿Nos puedes confirmar disponibilidad y precios?';
      }
      if (template === 'cotizacion') {
        return greeting + ' necesitamos una cotizacion de productos con ' + supplierName + '. ¿Nos puedes enviar precios y tiempos de entrega?';
      }
      if (template === 'recordatorio') {
        return greeting + ' escribimos de parte del inventario para dar seguimiento a nuestro pedido con ' + supplierName + '.';
      }
      return '';
    }

    function buildWhatsAppUrl(phone, message) {
      var digits = String(phone || '').replace(/\D/g, '');
      if (!digits) return '';
      if (digits.length === 10) digits = '57' + digits;
      return 'https://wa.me/' + digits + '?text=' + encodeURIComponent(message);
    }

    function formatMessageDate(value) {
      var date = new Date(value);
      if (Number.isNaN(date.getTime())) return '';
      return date.toLocaleString('es-CO', { dateStyle: 'short', timeStyle: 'short' });
    }

    function createHistoryItem(entry) {
      var article = document.createElement('article');
      article.className = 'rounded-lg border border-slate-200 bg-slate-50 p-2.5';

      var meta = document.createElement('div');
      meta.className = 'mb-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-slate-500';

      var badge = document.createElement('span');
      badge.className = 'badge badge-indigo';
      badge.textContent = templateLabels[entry.template] || 'Personalizado';

      var date = document.createElement('span');
      date.textContent = formatMessageDate(entry.createdAt);

      var user = document.createElement('span');
      user.textContent = '· ' + ((entry.user && entry.user.name) || 'Usuario');

      meta.appendChild(badge);
      meta.appendChild(date);
      meta.appendChild(user);

      var body = document.createElement('p');
      body.className = 'whitespace-pre-wrap break-words text-xs leading-relaxed text-slate-700';
      body.textContent = entry.message;

      article.appendChild(meta);
      article.appendChild(body);
      return article;
    }

    function renderHistoryMessage(text, className) {
      var paragraph = document.createElement('p');
      paragraph.className = className;
      paragraph.textContent = text;
      historyContainer.replaceChildren(paragraph);
    }

    async function loadHistory(supplierId) {
      var requestId = ++historyRequest;
      renderHistoryMessage('Cargando historial...', 'text-xs text-slate-400');

      try {
        var response = await fetch('/proveedores/' + encodeURIComponent(supplierId) + '/mensajes', {
          headers: { Accept: 'application/json' }
        });
        var data = await response.json().catch(function () {
          return {};
        });
        if (!response.ok) throw new Error(data.error || 'No se pudo cargar el historial.');
        if (requestId !== historyRequest) return;

        var messages = Array.isArray(data.messages) ? data.messages : [];
        historyCount.textContent = String(messages.length);
        historyCount.classList.toggle('hidden', messages.length === 0);

        if (!messages.length) {
          renderHistoryMessage('Aun no hay mensajes enviados a este proveedor.', 'text-xs text-slate-400');
          return;
        }

        historyContainer.replaceChildren.apply(historyContainer, messages.map(createHistoryItem));
      } catch (error) {
        if (requestId !== historyRequest) return;
        historyCount.classList.add('hidden');
        renderHistoryMessage(error.message || 'No se pudo cargar el historial.', 'text-xs text-rose-600');
      }
    }

    function openMessagePanel(button) {
      currentSupplier = {
        id: button.dataset.supplierId,
        name: button.dataset.supplierName,
        contactName: button.dataset.contactName || '',
        phone: button.dataset.supplierPhone || ''
      };

      panelTitle.textContent = currentSupplier.name;
      panelPhone.textContent = currentSupplier.phone
        ? 'Telefono: ' + currentSupplier.phone
        : 'Sin telefono registrado';

      messageText.value = '';
      selectedTemplate = 'personalizado';
      setTemplateButtons('');
      updateCount();
      clearFeedback();
      if (validationApi) validationApi.clearFieldError(messageText);
      sendButton.disabled = false;
      sendButton.textContent = 'Enviar por WhatsApp';
      historyCount.classList.add('hidden');
      renderHistoryMessage('Cargando historial...', 'text-xs text-slate-400');

      messagePanel.showModal();
      messageText.focus();
      loadHistory(currentSupplier.id);
    }

    document.querySelectorAll('[data-message-open]').forEach(function (button) {
      button.addEventListener('click', function () {
        openMessagePanel(button);
      });
    });

    closeButtons.forEach(function (button) {
      button.addEventListener('click', function () {
        messagePanel.close();
      });
    });

    messagePanel.addEventListener('click', function (event) {
      if (event.target === messagePanel) messagePanel.close();
    });

    messagePanel.addEventListener('close', function () {
      historyRequest += 1;
      currentSupplier = null;
      clearFeedback();
    });

    templateButtons.forEach(function (button) {
      button.addEventListener('click', function () {
        if (!currentSupplier) return;
        selectedTemplate = button.dataset.messageTemplate;
        messageText.value = buildTemplateMessage(
          selectedTemplate,
          currentSupplier.name,
          currentSupplier.contactName
        );
        setTemplateButtons(selectedTemplate);
        updateCount();
        clearFeedback();
        if (validationApi) validationApi.clearFieldError(messageText);
        messageText.focus();
        messageText.setSelectionRange(messageText.value.length, messageText.value.length);
      });
    });

    messageText.addEventListener('input', function () {
      selectedTemplate = 'personalizado';
      setTemplateButtons('');
      updateCount();
      messageError.classList.add('hidden');
      messageSuccess.classList.add('hidden');
      messageFallback.classList.add('hidden');
      if (validationApi) validationApi.clearFieldError(messageText);
    });

    copyButton.addEventListener('click', async function () {
      var text = messageText.value.trim();
      if (!text) {
        showError('Escribe o selecciona un mensaje para copiar.');
        messageText.focus();
        return;
      }

      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(text);
        } else {
          messageText.select();
          document.execCommand('copy');
        }
        showSuccess('Mensaje copiado al portapapeles.');
      } catch (error) {
        showError('No se pudo copiar el mensaje.');
      }
    });

    messageForm.addEventListener('submit', async function (event) {
      event.preventDefault();
      if (!currentSupplier) return;

      clearFeedback();

      var validationMessage = validationApi
        ? validationApi.getMessage(messageText)
        : (!messageText.value.trim()
            ? 'El mensaje es obligatorio.'
            : messageText.value.trim().length > 1000
              ? 'El mensaje no puede superar 1000 caracteres.'
              : '');

      if (validationMessage) {
        showError(validationMessage);
        if (validationApi) validationApi.setFieldError(messageText, validationMessage);
        messageText.focus();
        return;
      }

      if (validationApi) validationApi.clearFieldError(messageText);

      var text = messageText.value.trim();

      if (!String(currentSupplier.phone || '').replace(/\D/g, '')) {
        showError('El proveedor no tiene telefono registrado.');
        return;
      }

      var supplierId = currentSupplier.id;
      var popup = window.open('', '_blank');
      sendButton.disabled = true;
      sendButton.textContent = 'Guardando...';

      try {
        var response = await fetch('/proveedores/' + encodeURIComponent(currentSupplier.id) + '/mensajes', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ message: text, template: selectedTemplate })
        });
        var data = await response.json().catch(function () {
          return {};
        });
        if (!response.ok) throw new Error(data.error || 'No se pudo guardar el mensaje.');

        var whatsappUrl = data.whatsappUrl || buildWhatsAppUrl(currentSupplier.phone, text);
        if (popup && !popup.closed) {
          popup.opener = null;
          popup.location.href = whatsappUrl;
          showSuccess('Mensaje guardado en el historial. Se abrio WhatsApp en una pestaña nueva.');
        } else {
          messageWhatsappLink.href = whatsappUrl;
          messageFallback.classList.remove('hidden');
          showSuccess('Mensaje guardado en el historial.');
        }

        messageText.value = '';
        selectedTemplate = 'personalizado';
        setTemplateButtons('');
        updateCount();
        await loadHistory(supplierId);
      } catch (error) {
        if (popup && !popup.closed) popup.close();
        showError(error.message || 'No se pudo guardar el mensaje.');
      } finally {
        sendButton.disabled = false;
        sendButton.textContent = 'Enviar por WhatsApp';
      }
    });
  }
})();
