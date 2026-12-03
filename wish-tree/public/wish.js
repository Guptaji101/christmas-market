(function () {
  'use strict';
  var MAX = 100;
  var COLORS = { red: '#C8102E', gold: '#F2B544', green: '#2E8B57', silver: '#C9D1D9', blue: '#2F6FD6' };
  var form = document.getElementById('wish-form');
  var wish = document.getElementById('wish');
  var counter = document.getElementById('counter');
  var errorBox = document.getElementById('error');
  var submit = document.getElementById('submit');
  var done = document.getElementById('done');
  var again = document.getElementById('again');

  // A random ID kept on this phone, so the "3 wishes per 5 minutes" limit is per phone,
  // not per Wi-Fi network (the whole campus may share one).
  function deviceId() {
    try {
      var id = localStorage.getItem('wt-device');
      if (!id) {
        id = (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
        localStorage.setItem('wt-device', id);
      }
      return id;
    } catch (e) { return ''; }
  }

  function length(s) { return Array.from(s).length; }

  function updateCounter() {
    var n = length(wish.value);
    counter.textContent = n + ' / ' + MAX;
    counter.classList.toggle('near', n >= MAX - 10);
  }

  function showError(en, ko) {
    errorBox.textContent = '';
    errorBox.appendChild(document.createTextNode(en));
    if (ko) {
      errorBox.appendChild(document.createElement('br'));
      var span = document.createElement('span');
      span.lang = 'ko';
      span.textContent = ko;
      errorBox.appendChild(span);
    }
    errorBox.hidden = false;
  }

  wish.addEventListener('input', function () {
    // Trim to 100 real characters (emoji count as one).
    var chars = Array.from(wish.value);
    if (chars.length > MAX) wish.value = chars.slice(0, MAX).join('');
    updateCounter();
    if (!errorBox.hidden) errorBox.hidden = true;
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var text = wish.value.trim();
    if (!text) { showError('Please write your wish first.', '소원을 먼저 적어 주세요.'); wish.focus(); return; }
    var color = (form.querySelector('input[name="color"]:checked') || {}).value || 'red';
    var payload = {
      name: document.getElementById('name').value,
      text: text,
      color: color,
      website: document.getElementById('website').value,
      device: deviceId(),
    };
    submit.disabled = true;
    errorBox.hidden = true;
    fetch('/wt/api/wishes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) {
        if (!res.ok) { showError(data.error || 'Something went wrong. Please try again.', data.error_ko || '다시 시도해 주세요.'); return; }
        document.getElementById('done-ornament').style.setProperty('--orn', COLORS[color] || COLORS.red);
        form.hidden = true;
        done.hidden = false;
        done.focus();
        window.scrollTo(0, 0);
      });
    }).catch(function () {
      showError('No connection. Please check your internet and try again.', '인터넷 연결을 확인하고 다시 시도해 주세요.');
    }).then(function () { submit.disabled = false; });
  });

  again.addEventListener('click', function () {
    wish.value = '';
    updateCounter();
    done.hidden = true;
    form.hidden = false;
    wish.focus();
  });

  updateCounter();
})();
