/* Trang thông tin: ghi nhận "Không có nhu cầu đăng ký" */
(function () {
  var C = window.SDX_CONFIG || {}, $ = function (i) { return document.getElementById(i); };
  var btn = $('noBtn'), form = $('noForm'), msg = $('noMsg'), sub = $('noSubmit');
  if (!btn || !form) return;
  btn.addEventListener('click', function () { form.hidden = false; btn.hidden = true; form.name.focus(); });
  $('noCancel').addEventListener('click', function () { form.hidden = true; btn.hidden = false; msg.textContent = ''; });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var name = form.name.value.trim(), email = form.email.value.trim();
    if (!name || !form.email.checkValidity()) { msg.style.color = '#B91C1C'; msg.textContent = 'Vui lòng nhập họ tên và email hợp lệ.'; return; }
    sub.disabled = true; sub.textContent = 'Đang gửi…'; msg.textContent = '';
    var payload = { kind: 'NONE', hp: form.hp.value, data: { name: name.toUpperCase(), emp: form.emp.value.trim(), email: email } };
    fetch(C.SCRIPT_URL, { method: 'POST', body: JSON.stringify(payload), redirect: 'follow' })
      .then(function (r) { return r.json(); })
      .then(function (r) {
        if (!r || !r.ok) throw new Error(r && r.error || 'Lỗi không xác định');
        form.hidden = true; $('noDone').hidden = false;
      })
      .catch(function (err) {
        msg.style.color = '#B91C1C';
        msg.textContent = 'Chưa gửi được (' + err.message + '). Vui lòng thử lại hoặc báo Phòng Nhân sự: ' + (C.HR_EMAIL || 'hr@sondaxtravel.com') + '.';
      })
      .then(function () { sub.disabled = false; sub.textContent = 'Xác nhận'; });
  });
})();
