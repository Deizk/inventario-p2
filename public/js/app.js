(function () {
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
    const hint = document.getElementById('stock-hint');

    function updateStockHint() {
      if (!productSelect || !hint) return;
      const option = productSelect.options[productSelect.selectedIndex];
      const stock = option ? option.dataset.stock : '';
      hint.textContent = stock !== undefined && stock !== '' ? 'Stock actual: ' + stock + ' unidades' : '';
    }

    if (productSelect) productSelect.addEventListener('change', updateStockHint);
    if (typeSelect) typeSelect.addEventListener('change', updateStockHint);
    updateStockHint();
  }
})();
