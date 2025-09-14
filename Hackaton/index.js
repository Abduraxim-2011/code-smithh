document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById('form');
  const nameInput = document.getElementById('name');
  const contactInput = document.getElementById('phone');
  const serviceInput = document.getElementById('textarea');
  const submitBtn = document.getElementById('sendBtn');

  const DAILY_LIMIT = 3;
  const SUPABASE_URL = 'https://cmrasetallkakcsmaicz.supabase.co';
  const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNtcmFzZXRhbGxrYWtjc21haWN6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTAyNDM1NjEsImV4cCI6MjA2NTgxOTU2MX0.ikI89sVYpRPn1hS3i-Wt6QYYMpCjtnUcVaro2nrDqbc';

  function getTodayDate() {
    return new Date().toISOString().split('T')[0];
  }

  function getSendCount() {
    const today = getTodayDate();
    const data = JSON.parse(localStorage.getItem('sendCount')) || {};
    return data[today] || 0;
  }

  function increaseSendCount() {
    const today = getTodayDate();
    const data = JSON.parse(localStorage.getItem('sendCount')) || {};
    data[today] = (data[today] || 0) + 1;
    localStorage.setItem('sendCount', JSON.stringify(data));
  }

  function checkInputs() {
    const isValid =
      nameInput.value.trim() !== '' &&
      contactInput.value.trim() !== '' &&
      serviceInput.value.trim() !== '';
    submitBtn.disabled = !isValid;
  }

  [nameInput, contactInput, serviceInput].forEach(input =>
    input.addEventListener('input', checkInputs)
  );

  function showNotification(text, isError = false) {
    const notif = document.createElement('div');
    notif.textContent = text;
    notif.style.position = 'fixed';
    notif.style.top = '50%';
    notif.style.left = '50%';
    notif.style.transform = 'translate(-50%, -50%)';
    notif.style.padding = '12px 20px';
    notif.style.backgroundColor = isError ? '#f44336' : '#4CAF50';
    notif.style.color = 'white';
    notif.style.borderRadius = '8px';
    notif.style.boxShadow = '0 2px 6px rgba(0,0,0,0.2)';
    notif.style.zIndex = 9999;
    document.body.appendChild(notif);
    setTimeout(() => notif.remove(), 4000);
  }

  async function sendMessage(name, contact, service) {
    if (getSendCount() >= DAILY_LIMIT) {
      showNotification('Bugungi limitingiz tugadi ❌', true);
      return;
    }

    try {
      // 1️⃣ Supabase jadvaliga yozish
      const res = await fetch(`${SUPABASE_URL}/rest/v1/appointments`, {
        method: 'POST',
        headers: {
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          name: name,
          phone: contact,
          service: service,
          created_at: new Date().toISOString()
        })
      });

      if (!res.ok) throw new Error('Supabase ga yozishda xatolik');

      // 2️⃣ Telegram botga yuborish uchun Supabase Function
      await fetch(`${SUPABASE_URL}/functions/v1/send_to_telegram`, {
        method: 'POST',
        headers: {
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ name, phone: contact, service })
      });

      increaseSendCount();
      showNotification('Xabar yuborildi ✅');
      form.reset();
      checkInputs();

    } catch (err) {
      showNotification('Xatolik yuz berdi: ' + err.message, true);
    }
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    sendMessage(
      nameInput.value.trim(),
      contactInput.value.trim(),
      serviceInput.value.trim()
    );
  });

  checkInputs();
});
