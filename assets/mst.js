/* Form đăng ký / thay đổi thông tin mã số thuế cá nhân – dữ liệu cho tờ khai 05-ĐK-TH-TCT */
(function () {
  var X = SDX, esc = X.esc, fld = X.fld;
  var LBL = ['Loại đăng ký', 'Thông tin đăng ký thuế', 'Giấy tờ & xác nhận', 'Xem lại'];
  var S = { i: 0, err: '', t: 'new', f: { nat: 'vn', a5: 'Việt Nam' }, ck: {}, files: { cccd: [], chg: [] }, busy: false, code: '' };
  var app = document.getElementById('app'), stepsEl = document.getElementById('steps');
  var V = function (k) { return S.f[k] == null ? '' : S.f[k]; };

  function viewType() {
    var T = [['new', 'Đăng ký thuế lần đầu', 'Chưa có mã số thuế khi tra cứu'], ['change', 'Thay đổi thông tin đăng ký thuế', 'Đã có mã số thuế, thông tin chưa chính xác']];
    return '<h1>Loại đăng ký</h1><p class="lead">Tra cứu tại <a href="https://tracuunnt.gdt.gov.vn/tcnnt/mstcn.jsp" target="_blank" rel="noopener">tracuunnt.gdt.gov.vn</a> hoặc VNeID (Ví giấy tờ → Thông tin thuế) để xác định trường hợp của bạn.</p>' +
      '<div class="opts">' + T.map(function (o) { return '<button type="button" class="opt' + (S.t === o[0] ? ' on' : '') + '" data-act="type" data-v="' + o[0] + '" aria-pressed="' + (S.t === o[0]) + '"><b>' + o[1] + '</b><span>' + o[2] + '</span></button>'; }).join('') + '</div>';
  }

  function viewMe() {
    var isNew = S.t === 'new', isF = V('nat') === 'nn', same = !!S.ck.same;
    var h = '<h1>Thông tin đăng ký thuế</h1><p class="lead">' + (isNew ? 'Kê khai đúng như trên CCCD hoặc hộ chiếu.' : 'Ghi mã số thuế đang sử dụng và họ tên. Các mục khác chỉ điền thông tin có thay đổi, mục không thay đổi để trống.') + '</p>';
    if (!isNew) h += X.box('Mã số thuế đang sử dụng', fld('Mã số thuế đã cấp, hoặc số định danh đã được thông báo dùng thay mã số thuế', 'mstOld', V('mstOld'), { req: 1, im: 'numeric', ph: '10 hoặc 12 số', pattern: '[0-9]{10}|[0-9]{12}|[0-9]{10}-[0-9]{3}', title: '10 hoặc 12 chữ số' }), 'background:#FFFBEB;border-color:#FDE68A');
    h += X.box('Thông tin cá nhân',
      fld('Họ và tên (chữ in hoa)', 'name', V('name'), { req: 1, ph: 'NGUYỄN VĂN A', fmt: 'upper' }) +
      fld('Ngày, tháng, năm sinh', 'dob', V('dob'), { req: isNew, type: 'date' }) +
      fld('Giới tính', 'sex', V('sex'), { req: isNew, opts: [['', 'Chọn'], ['Nam', 'Nam'], ['Nữ', 'Nữ']] }) +
      fld('Quốc tịch', 'nat', V('nat'), { req: isNew, rr: 1, opts: [['vn', 'Việt Nam'], ['nn', 'Nước ngoài']] }) +
      (isF ? fld('Tên quốc tịch', 'natName', V('natName'), { req: isNew, ph: 'Ví dụ: Hàn Quốc' }) : '') +
      fld('Số định danh cá nhân (12 số)', 'id', V('id'), { req: isNew && !isF, im: 'numeric', ph: '0xx xxx xxx xxx', pattern: '[0-9]{12}', title: '12 chữ số', max: 12 }));
    if (isF) h += X.box('Hộ chiếu',
      fld('Số hộ chiếu', 'pp', V('pp'), { req: isNew }) + fld('Ngày cấp', 'ppDate', V('ppDate'), { req: isNew, type: 'date' }) + fld('Nơi cấp', 'ppPlace', V('ppPlace'), { req: isNew }));
    h += '<p class="info">Ghi địa chỉ nơi thường trú và địa chỉ hiện tại theo đơn vị hành chính sau sáp nhập: số nhà, đường phố; xã, phường; tỉnh, thành phố mới.</p>';
    h += X.box('Địa chỉ nơi thường trú',
      fld('Số nhà, đường phố', 'a1', V('a1'), { req: isNew }) + fld('Xã, phường', 'a2', V('a2'), { req: isNew }) +
      fld('Tỉnh, thành phố', 'a4', V('a4'), { req: isNew }) + fld('Quốc gia', 'a5', V('a5'), { req: isNew, ph: 'Việt Nam' }));
    h += '<div class="box"><h2>Địa chỉ hiện tại</h2>' + X.check('same', same, 'Giống địa chỉ nơi thường trú') + '<div class="grid">' +
      fld('Số nhà, đường phố', 'b1', same ? V('a1') : V('b1'), { req: isNew && !same, dis: same }) + fld('Xã, phường', 'b2', same ? V('a2') : V('b2'), { req: isNew && !same, dis: same }) +
      fld('Tỉnh, thành phố', 'b4', same ? V('a4') : V('b4'), { req: isNew && !same, dis: same }) + '</div></div>';
    h += X.box('Thông tin liên hệ', fld('Điện thoại liên hệ', 'phone', V('phone'), { req: isNew, type: 'tel', ph: '09xx xxx xxx' }) + fld('Email', 'email', V('email'), { req: isNew, type: 'email', ph: 'ten@sondaxtravel.com' }));
    h += X.box('Thông tin nội bộ', fld('Mã nhân viên', 'emp', V('emp'), { ph: 'NV0123' }) + fld('Phòng ban', 'dept', V('dept'), { ph: 'Điều hành tour' }));
    return h;
  }

  function viewDocs() {
    var act = S.t === 'new' ? 'đăng ký thuế' : 'thay đổi thông tin đăng ký thuế';
    return '<h1>Giấy tờ &amp; xác nhận</h1><p class="lead">Bản chụp giấy tờ để Phòng Nhân sự đối chiếu trước khi lập tờ khai.</p>' +
      '<div style="margin-top:20px;display:flex;flex-direction:column;gap:12px">' +
      X.fileField('CCCD hai mặt (người nước ngoài: hộ chiếu)', 'cccd', S.files.cccd, true) +
      (S.t === 'change' ? X.fileField('Giấy tờ thể hiện thông tin thay đổi (CCCD mới, quyết định thay đổi họ tên…)', 'chg', S.files.chg, true) : '') + '</div>' +
      '<div style="margin-top:20px;display:flex;flex-direction:column;gap:4px">' +
      X.check('c1', S.ck.c1, 'Tôi đề nghị ' + X.C.COMPANY_LEGAL + ' thực hiện ' + act + ' cho tôi với cơ quan thuế theo thông tin đã kê khai', true) +
      X.check('c2', S.ck.c2, 'Tôi cam kết thông tin kê khai là đúng sự thật và chịu trách nhiệm về thông tin này', true) +
      X.check('c3', S.ck.c3, 'Tôi đồng ý để ' + X.C.COMPANY_LEGAL + ' thu thập và sử dụng thông tin cá nhân, giấy tờ đã cung cấp chỉ cho mục đích đăng ký thuế với cơ quan thuế', true) + '</div>' +
      '<label class="hp" aria-hidden="true">Website<input tabindex="-1" autocomplete="off" data-f="website" value=""></label>';
  }

  function data() {
    var f = S.f, isF = f.nat === 'nn', same = !!S.ck.same;
    return {
      type: S.t, typeTitle: S.t === 'new' ? 'Đăng ký thuế lần đầu' : 'Thay đổi thông tin đăng ký thuế',
      mstOld: S.t === 'change' ? (f.mstOld || '') : '', name: (f.name || '').trim().toUpperCase(), dob: X.dmy(f.dob), sex: f.sex || '',
      nat: isF ? (f.natName || 'Nước ngoài') : (S.t === 'change' && !f.natChanged ? '' : 'Việt Nam'),
      id: isF ? '' : (f.id || ''), pp: isF ? (f.pp || '') : '', ppDate: isF ? X.dmy(f.ppDate) : '', ppPlace: isF ? (f.ppPlace || '') : '',
      a1: f.a1 || '', a2: f.a2 || '', a4: f.a4 || '', a5: (f.a1 || f.a2 || f.a4) ? (f.a5 || 'Việt Nam') : '',
      b1: same ? (f.a1 || '') : (f.b1 || ''), b2: same ? (f.a2 || '') : (f.b2 || ''), b4: same ? (f.a4 || '') : (f.b4 || ''),
      phone: f.phone || '', email: f.email || '', emp: f.emp || '', dept: f.dept || ''
    };
  }

  function viewReview() {
    var d = data();
    var R = [['Thủ tục', d.typeTitle], ['Mã số thuế đang sử dụng', d.mstOld], ['Họ và tên', d.name], ['Ngày sinh', d.dob], ['Giới tính', d.sex], ['Quốc tịch', d.nat],
      ['Số định danh cá nhân', d.id], ['Hộ chiếu', [d.pp, d.ppDate, d.ppPlace].filter(Boolean).join(' · ')],
      ['Địa chỉ thường trú', [d.a1, d.a2, d.a4, d.a5].filter(Boolean).join(', ')], ['Địa chỉ hiện tại', [d.b1, d.b2, d.b4].filter(Boolean).join(', ')],
      ['Điện thoại', d.phone], ['Email', d.email], ['Mã nhân viên', d.emp], ['Phòng ban', d.dept],
      ['Giấy tờ đính kèm', S.files.cccd.concat(S.files.chg).map(function (x) { return x.name; }).join(', ')]];
    return '<h1>Xem lại</h1><div class="sum"><table>' + R.filter(function (r) { return r[1]; }).map(function (r) { return '<tr><td>' + r[0] + '</td><td><strong>' + esc(r[1]) + '</strong></td></tr>'; }).join('') + '</table></div>' +
      '<p class="lead">Phòng Nhân sự lập tờ khai 05-ĐK-TH-TCT từ thông tin trên và nộp cơ quan thuế. Kiểm tra lại họ tên, ngày sinh, số định danh và thông tin liên hệ trước khi gửi. Sau khi gửi, mọi điều chỉnh vui lòng liên hệ Phòng Nhân sự.</p>';
  }

  function viewDone() {
    return '<div class="done"><svg aria-hidden="true" width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="#15803D" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="m8 12 3 3 5-6"/></svg>' +
      '<h1>Hoàn tất kê khai</h1><p>Phòng Nhân sự đã nhận thông tin, mã hồ sơ <strong style="color:#14213D">' + esc(S.code) + '</strong>. Sau khi hồ sơ được xử lý, bạn có thể tra cứu mã số thuế trên <a href="https://tracuunnt.gdt.gov.vn/tcnnt/mstcn.jsp" target="_blank" rel="noopener">tracuunnt.gdt.gov.vn</a> hoặc VNeID.</p>' +
      '<a class="btn ghost" style="margin-top:24px" href="ma-so-thue.html">Về trang hướng dẫn</a></div>';
  }

  function render() {
    var views = [viewType, viewMe, viewDocs, viewReview, viewDone];
    var last = 4, i = S.i;
    stepsEl.innerHTML = X.stepsNav(LBL, i);
    var h = (i < last ? '<p class="req-note">Trường có dấu <span class="r">*</span> là bắt buộc.</p>' : '') + views[i]();
    if (i < last) {
      if (S.err) h += '<p class="err" role="alert">' + esc(S.err) + '</p>';
      h += '<div class="navb"><button type="button" class="btn ghost" data-act="back"' + (i === 0 ? ' style="visibility:hidden"' : '') + '>Quay lại</button>' +
        '<button type="button" class="btn" data-act="next"' + (S.busy ? ' disabled' : '') + '>' + (S.busy ? '<span class="spin"></span>Đang gửi…' : i === 3 ? 'Gửi hồ sơ' : 'Tiếp tục') + '</button></div>';
    }
    app.innerHTML = h;
  }
  function go(i) { S.i = i; S.err = ''; render(); window.scrollTo({ top: 0, behavior: 'smooth' }); }

  function send() {
    S.busy = true; S.err = ''; render();
    X.readFiles([{ tag: 'CCCD-HoChieu', files: S.files.cccd }, { tag: 'GiayTo-ThayDoi', files: S.t === 'change' ? S.files.chg : [] }])
      .then(function (files) { return X.submit({ kind: 'MST', hp: S.f.website || '', date: X.today(), data: data(), files: files }); })
      .then(function (r) { S.busy = false; S.code = r.id; go(4); })
      .catch(function (e) { S.busy = false; S.err = 'Chưa gửi được hồ sơ: ' + (e && e.message ? e.message : e) + ' Vui lòng thử lại, hoặc liên hệ Phòng Nhân sự (' + X.C.HR_CONTACT + ').'; render(); });
  }

  app.addEventListener('click', function (e) {
    var b = e.target.closest('[data-act]'); if (!b) return;
    var a = b.getAttribute('data-act');
    if (a === 'type') { S.t = b.getAttribute('data-v'); render(); }
    else if (a === 'back') go(Math.max(0, S.i - 1));
    else if (a === 'next') {
      if (S.busy) return;
      if (!X.validate(app)) { S.err = 'Vui lòng điền đầy đủ và đúng định dạng các trường bắt buộc (*) được đánh dấu đỏ.'; render(); X.validate(app); return; }
      if (S.i === 3) send(); else go(S.i + 1);
    }
    else if (a === 'rmfile') { S.files[b.getAttribute('data-key')].splice(+b.getAttribute('data-k'), 1); render(); }
  });
  stepsEl.addEventListener('click', function (e) { var b = e.target.closest('[data-act="go"]'); if (b && +b.getAttribute('data-j') < S.i && S.i < 4) go(+b.getAttribute('data-j')); });
  function onField(e, isChange) {
    var t = e.target;
    if (t.hasAttribute('data-f')) {
      var k = t.getAttribute('data-f'), v = t.value;
      if (isChange && t.getAttribute('data-fmt') === 'upper') { v = v.toUpperCase(); t.value = v; }
      S.f[k] = v; if (k === 'nat') S.f.natChanged = true;
      if (isChange && t.hasAttribute('data-rr')) render();
    } else if (t.hasAttribute('data-c') && isChange) {
      S.ck[t.getAttribute('data-c')] = t.checked; if (t.getAttribute('data-c') === 'same') render();
    } else if (t.hasAttribute('data-file') && isChange) {
      var key = t.getAttribute('data-file'); S.files[key] = S.files[key].concat(Array.prototype.slice.call(t.files || [])); render();
    }
  }
  app.addEventListener('input', function (e) { onField(e, false); });
  app.addEventListener('change', function (e) { onField(e, true); });
  window.addEventListener('beforeunload', function (e) { if (S.i > 0 && S.i < 4) { e.preventDefault(); e.returnValue = ''; } });
  render();
})();
