(() => {
  const year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();

  // Quote form (only on the main page)
  const form = document.getElementById('quoteForm');
  if (!form) return;

  const steps = [...form.querySelectorAll('.step')];
  const bars = [...form.querySelectorAll('.progress span')];
  const next = document.getElementById('nextBtn');
  const back = document.getElementById('backBtn');
  const actions = document.getElementById('formActions');
  const hint = document.getElementById('formHint');
  let current = 1;
  const answers = {};

  function showStep(n) {
    current = n;
    steps.forEach(step => step.classList.toggle('active', step.dataset.step === String(n)));
    bars.forEach((bar, i) => bar.classList.toggle('active', i < n));
    back.hidden = n === 1 || n === 'done';
    actions.hidden = n === 'done';
    hint.hidden = n === 'done';
    next.textContent = n === 5 ? 'Prepare enquiry' : 'Continue';
    // Enable Continue when required selection is made
    if (n === 1) next.disabled = !answers.serviceType;
    else if (n === 2) next.disabled = !answers.poolTypes || answers.poolTypes.length === 0;
    else next.disabled = false;
  }

  // Service choice buttons (step 1)
  form.querySelectorAll('[data-field="serviceType"]').forEach(button => {
    button.addEventListener('click', () => {
      answers.serviceType = button.dataset.value;
      button.parentElement.querySelectorAll('.choice').forEach(choice => choice.classList.toggle('selected', choice === button));
      next.disabled = false;
      setTimeout(() => showStep(2), 180);
    });
  });

  // Pool type multi-select with per-type quantity
  const poolTypeList = document.getElementById('poolTypeList');
  function updatePoolSelection() {
    const selected = [];
    poolTypeList.querySelectorAll('.pool-type-row').forEach(row => {
      const check = row.querySelector('.pool-type-check');
      const qty = row.querySelector('.pool-qty');
      if (check.checked) {
        qty.disabled = false;
        selected.push(`${qty.value} × ${check.value}`);
      } else {
        qty.disabled = true;
      }
    });
    answers.poolTypes = selected;
    if (current === 2) next.disabled = selected.length === 0;
  }
  poolTypeList.querySelectorAll('.pool-type-check, .pool-qty').forEach(el => {
    el.addEventListener('change', updatePoolSelection);
  });

  // Arriving from a service page (index.html?service=...#contact): pre-select that service
  const requested = new URLSearchParams(window.location.search).get('service');
  if (requested) {
    const match = [...form.querySelectorAll('[data-field="serviceType"]')].find(btn => btn.dataset.value === requested);
    if (match) {
      answers.serviceType = requested;
      match.classList.add('selected');
    }
  }

  function validateCurrent() {
    if (current === 1 && !answers.serviceType) return false;
    if (current === 2 && (!answers.poolTypes || answers.poolTypes.length === 0)) return false;
    if (current === 3) {
      const required = [...form.querySelectorAll('[data-step="3"] [required]')];
      const missing = required.find(field => !field.value.trim());
      if (missing) { missing.focus(); missing.reportValidity(); return false; }
    }
    if (current === 5) {
      const required = [...form.querySelectorAll('[data-step="5"] [required]')];
      const missing = required.find(field => !field.value.trim() || (field.type === 'email' && !field.checkValidity()));
      if (missing) { missing.focus(); missing.reportValidity(); return false; }
    }
    return true;
  }

  next.addEventListener('click', () => {
    if (!validateCurrent()) return;
    if (current < 5) { showStep(current + 1); return; }
    const data = new FormData(form);
    const extras = data.getAll('extras');
    const lines = [
      'CALYPSO POOL CARE — QUOTE ENQUIRY',
      '',
      `Service: ${answers.serviceType || '—'}`,
      `Pools: ${(answers.poolTypes && answers.poolTypes.join(', ')) || '—'}`,
      `Pool size: ${data.get('poolSize') || '—'}`,
      `Pool surface: ${data.get('surface') || '—'}`,
      `Frequency: ${data.get('frequency') || '—'}`,
      `Suburb: ${data.get('suburb') || '—'}`,
      `Requested services: ${extras.join(', ') || 'Not specified'}`,
      `Notes: ${data.get('notes') || '—'}`,
      '',
      `Name: ${data.get('name') || '—'}`,
      `Email: ${data.get('email') || '—'}`,
      `Phone: ${data.get('phone') || '—'}`
    ];
    answers.enquiry = lines.join('\n');
    showStep('done');
  });

  back.addEventListener('click', () => { if (current > 1) showStep(current - 1); });
  document.getElementById('copyEnquiry').addEventListener('click', async () => {
    const button = document.getElementById('copyEnquiry');
    try {
      await navigator.clipboard.writeText(answers.enquiry || '');
      button.textContent = 'Copied';
      document.getElementById('formMessage').textContent = 'Your enquiry details have been copied. You can now paste them into an email.';
    } catch {
      document.getElementById('formMessage').textContent = answers.enquiry || 'Please try copying your details again.';
    }
  });
  showStep(1);
})();