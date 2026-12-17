/* Sondax – thư viện dùng chung cho 2 form: mẫu văn bản, in PDF, xuất Word, gửi hồ sơ */
window.SDX = (function () {
  var C = window.SDX_CONFIG;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var today = function () { var d = new Date(); return d.getDate() + ' tháng ' + (d.getMonth() + 1) + ' năm ' + d.getFullYear(); };
  var dmy = function (x) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(x || ''); return m ? m[3] + '/' + m[2] + '/' + m[1] : (x || ''); };
  var mmyy = function (x) { var v = String(x || '').replace(/\D/g, '').slice(0, 6); return v.length > 2 ? v.slice(0, 2) + '/' + v.slice(2) : v; };
  var DOTS = '........................................';

  /* ---------- Khung văn bản (dùng bảng để hiển thị giống nhau trên web, bản in và Word) ---------- */
  var DOC_CSS =
    '.doc{font-family:"Times New Roman",Tinos,serif;font-size:13pt;line-height:1.3;color:#000}' +
    '.doc p{margin:0}.doc p.b{margin:6pt 0 0;text-indent:1cm;text-align:justify}' +
    '.doc p,.doc td,.doc th,.doc span,.doc b,.doc i{font-family:"Times New Roman",Tinos,serif}' +
    '.doc table.t{border-collapse:collapse;width:100%;table-layout:fixed}' +
    '.doc table.t th,.doc table.t td{border:1px solid #000;padding:3pt;vertical-align:middle;text-align:center;font-size:10pt;line-height:1.2;overflow-wrap:anywhere;word-break:break-word}' +
    '.doc table.l{border-collapse:collapse;width:100%}.doc table.l td{border:none;vertical-align:top;padding:0}';
  var WORD_CSS = 'body{font-family:"Times New Roman";font-size:13pt;color:#000;line-height:130%}' +
    'p{margin:0;font-family:"Times New Roman";font-size:13pt}p.b{margin:6pt 0 0;text-indent:1cm;text-align:justify}' +
    'td,th,span,b,i{font-family:"Times New Roman"}' +
    'table.t{border-collapse:collapse;width:100%}table.t th,table.t td{border:1px solid #000;padding:3pt;vertical-align:middle;text-align:center;font-size:10pt;line-height:120%}' +
    'table.l{border-collapse:collapse;width:100%}table.l td{border:none;vertical-align:top;padding:0}';
  function formHead(code) {
    return '<table class="l" width="100%" style="width:100%"><tr><td width="58%" style="width:58%"></td><td width="42%" style="text-align:center"><table border="1" cellspacing="0" cellpadding="4" width="100%" style="border-collapse:collapse;width:100%"><tr><td style="border:1px solid #000;padding:4pt 8pt;text-align:center;font-size:11pt;line-height:1.3">Mẫu số: <b>' + code + '</b><br><i>(Kèm theo Thông tư số 90/2026/TT-BTC ngày 30 tháng 6 năm 2026 của Bộ trưởng Bộ Tài chính)</i></td></tr></table></td></tr></table>' +
      '<p style="text-align:center;margin-top:12pt;font-weight:bold;font-size:13pt">CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</p>' +
      '<p style="text-align:center;font-weight:bold;font-size:14pt"><span style="border-bottom:1px solid #000;padding-bottom:2pt">Độc lập - Tự do - Hạnh phúc</span></p>';
  }
  function signBlock(who, note, name, date) {
    return '<table class="l" width="100%" style="margin-top:12pt;width:100%"><tr><td width="50%" style="width:50%"></td><td width="50%" style="text-align:center">' +
      '<p style="text-align:center"><i>' + esc(C.PLACE) + ', ngày ' + esc(date || today()) + '</i></p><p style="text-align:center;font-weight:bold">' + who + '</p><p style="text-align:center"><i>' + note + '</i></p>' +
      '<p style="height:70pt">&nbsp;</p><p style="text-align:center;font-weight:bold">' + esc(name || '') + '</p></td></tr></table>';
  }
  function row(cells, leftFirst) {
    return '<tr>' + cells.map(function (c, k) {
      var st = (leftFirst && k === 0 ? 'text-align:left;' : '') + (/^[0-9\-]{10,}$|@/.test(String(c || '')) ? 'font-size:9pt;word-break:break-all;' : '');
      return '<td' + (st ? ' style="' + st + '"' : '') + '>' + esc(c) + '</td>';
    }).join('') + '</tr>';
  }

  /* Giấy ủy quyền 41/UQ-ĐKT (TT 90/2026) – phần người phụ thuộc */
  function uqBody(d) {
    var A = d.rowsA || [], B = d.rowsB || [], Cc = d.rowsC || [];
    var docs = d.docs && d.docs.length ? d.docs : [DOTS + DOTS, DOTS + DOTS];
    var h = formHead('41/UQ-ĐKT') +
      '<p style="text-align:center;font-weight:bold;font-size:14pt;margin-top:18pt">GIẤY ỦY QUYỀN ĐĂNG KÝ THUẾ</p>' +
      '<p class="b" style="margin-top:12pt">Tên tôi là: <b>' + esc(d.name || DOTS) + '</b></p>' +
      '<p class="b" style="margin-top:0">Mã số thuế đã được cấp: <b>' + esc(d.mst || DOTS) + '</b></p>';
    var ctx = 'Căn cứ Thông tư số 90/2026/TT-BTC, nay tôi ủy quyền cho <b>' + esc(C.COMPANY_LEGAL) + '</b>, mã số thuế <b>' + esc(C.COMPANY_MST) + '</b> ';
    if (A.length + B.length) {
      h += '<p class="b" style="font-weight:bold;font-style:italic">1. Đối với đăng ký thuế lần đầu của người nộp thuế, người phụ thuộc:</p>' +
        '<p class="b">' + ctx + 'đăng ký thuế cho người phụ thuộc của tôi với các thông tin như sau:</p>';
      if (A.length) h += '<p class="b"><i>a) Đối với cá nhân/người phụ thuộc là người có quốc tịch Việt Nam có thông tin trong Cơ sở dữ liệu quốc gia về dân cư:</i></p>' +
        '<table class="t" style="margin-top:4pt"><tr><th>Họ và tên</th><th>Ngày, tháng, năm sinh</th><th>Số định danh cá nhân</th><th>Điện thoại liên hệ</th><th>Email</th><th>Quan hệ của người phụ thuộc với cá nhân</th><th>Thời điểm bắt đầu tính giảm trừ (tháng/năm)</th><th>Thời điểm kết thúc tính giảm trừ (tháng/năm)</th></tr>' +
        A.map(function (r) { return row([r.name, r.dob, r.id, r.phone, r.email, r.rel, r.from, r.to], true); }).join('') + '</table>';
      if (B.length) h += '<p class="b"><i>b) Đối với cá nhân/người phụ thuộc là người có quốc tịch nước ngoài hoặc người có quốc tịch Việt Nam sinh sống tại nước ngoài:</i></p>' +
        '<table class="t" style="margin-top:4pt"><tr><th rowspan="2">Họ và tên</th><th rowspan="2">Ngày, tháng, năm sinh</th><th rowspan="2">Quốc tịch</th><th colspan="3">Thông tin Hộ chiếu</th><th rowspan="2">Địa chỉ nơi thường trú</th><th rowspan="2">Địa chỉ hiện tại</th><th rowspan="2">Điện thoại liên hệ</th><th rowspan="2">Email</th><th rowspan="2">Quan hệ của người phụ thuộc với cá nhân</th><th rowspan="2">Thời điểm bắt đầu tính giảm trừ (tháng/năm)</th><th rowspan="2">Thời điểm kết thúc tính giảm trừ (tháng/năm)</th></tr><tr><th>Số</th><th>Ngày cấp</th><th>Nơi cấp</th></tr>' +
        B.map(function (r) { return row([r.name, r.dob, r.nat, r.pp, r.ppDate, r.ppPlace, r.addr, r.curr, r.phone, r.email, r.rel, r.from, r.to], true); }).join('') + '</table>';
    }
    if (Cc.length) h += '<p class="b" style="font-weight:bold;font-style:italic">2. Đối với thay đổi thông tin đăng ký thuế của người nộp thuế, người phụ thuộc:</p>' +
      '<p class="b">' + ctx + 'đăng ký thay đổi thông tin đăng ký thuế cho người phụ thuộc của tôi với các thông tin như sau:</p>' +
      '<table class="t" style="margin-top:4pt"><tr><th>Họ và tên</th><th>Mã số thuế</th><th>Chỉ tiêu</th><th>Thông tin đăng ký cũ</th><th>Thông tin đăng ký mới</th></tr>' +
      Cc.map(function (r) { return row([r.name, r.mst, r.field, r.old, r.neu], true); }).join('') + '</table>';
    h += '<p class="b" style="font-weight:bold">Hồ sơ, tài liệu đính kèm:</p>' +
      docs.map(function (t, k) { return '<p class="b" style="margin-top:0">' + (k + 1) + '. ' + esc(t) + '</p>'; }).join('') +
      '<p class="b">Tôi hoàn toàn chịu trách nhiệm trước pháp luật về thông tin đăng ký thuế, đăng ký giảm trừ gia cảnh của người phụ thuộc của tôi trên giấy ủy quyền này./.</p>' +
      signBlock('NGƯỜI ỦY QUYỀN', '(Ký, ghi rõ họ tên)', d.name, d.date);
    return h;
  }

  /* Bảng kê 07/XN-NPT-TNCN (TT 90/2026) */
  function bkBody(d) {
    var docs = d.docs && d.docs.length ? d.docs : [DOTS + DOTS, DOTS + DOTS];
    return formHead('07/XN-NPT-TNCN') +
      '<p style="text-align:center;font-weight:bold;font-size:14pt;margin-top:18pt">BẢNG KÊ KHAI VỀ NGƯỜI PHẢI TRỰC TIẾP NUÔI DƯỠNG</p>' +
      '<p class="b" style="font-weight:bold">I. Thông tin chung</p>' +
      '<p class="b">[1] Họ và tên người nộp thuế: <b>' + esc(d.name || DOTS) + '</b></p>' +
      '<p class="b" style="margin-top:0">[2] Mã số thuế: <b>' + esc(d.mst || DOTS) + '</b></p>' +
      '<p class="b" style="margin-top:0">[3] Nơi cấp: <b>' + esc(d.noiCap || DOTS) + '</b></p>' +
      '<p class="b" style="margin-top:0">[4] Nơi ở hiện tại: <b>' + esc(d.noiO || DOTS) + '</b></p>' +
      '<p class="b">Tôi kê khai những người phụ thuộc sau đây đang sống cùng tôi và tôi có nghĩa vụ nuôi dưỡng theo quy định tại điểm đ khoản 2 Điều 47 Nghị định số 253/2026/NĐ-CP quy định chi tiết một số điều và biện pháp để tổ chức, hướng dẫn thi hành Luật Thuế thu nhập cá nhân:</p>' +
      '<table class="t" style="margin-top:6pt"><tr><th>STT</th><th>Họ và tên người phụ thuộc</th><th>Ngày, tháng, năm sinh</th><th>Số định danh cá nhân/ Mã số thuế/ Hộ chiếu</th><th>Quan hệ với người nộp thuế</th><th>Nơi ở hiện tại của người phụ thuộc</th><th>Tỷ lệ suy giảm khả năng lao động (%)</th><th>Thu nhập bình quân tháng trong năm (đồng)</th></tr>' +
      '<tr><td>[5]</td><td>[6]</td><td>[7]</td><td>[8]</td><td>[9]</td><td>[10]</td><td>[11]</td><td>[12]</td></tr>' +
      (d.rows || []).map(function (r, k) { return row([k + 1, r.name, r.dob, r.id, r.rel, r.curr, r.tl, r.inc]); }).join('') + '</table>' +
      '<p class="b" style="font-weight:bold">II. Hồ sơ, tài liệu đính kèm (nếu có)</p>' +
      docs.map(function (t, k) { return '<p class="b" style="margin-top:0">' + (k + 1) + '. ' + esc(t) + '</p>'; }).join('') +
      '<p class="b">Tôi cam đoan những nội dung kê khai trên là đúng sự thật và chịu trách nhiệm trước pháp luật về những nội dung đã khai./.</p>' +
      signBlock('NGƯỜI LÀM ĐƠN', '(Ký, ghi rõ họ tên/ xác nhận điện tử)', d.name, d.date);
  }

  /* Trang A4 để xem trên màn hình */
  function fitPapers(root) {
    (root || document).querySelectorAll('.paper').forEach(function (p) {
      var a = p.querySelector('.a4'); if (!a) return; a.style.zoom = '';
      var k = Math.min(1, (p.clientWidth - 2) / a.offsetWidth); a.style.zoom = k < 1 ? String(k) : '';
    });
  }
  window.addEventListener('resize', function () { fitPapers(); });
  function sheet(body) { return '<div class="a4 doc">' + body + '</div>'; }

  /* Đưa định dạng vào thẳng từng thẻ để Word/LibreOffice hiển thị đúng chuẩn */
  function wordify(body) {
    var CELL = 'border:1px solid #000;padding:3pt;vertical-align:middle;text-align:center;font-family:\'Times New Roman\';font-size:10pt;line-height:120%;';
    var merge = function (tag, extra) {
      return function (m, attrs) {
        if (/style="/.test(attrs)) return '<' + tag + attrs.replace(/style="/, 'style="' + extra);
        return '<' + tag + ' style="' + extra + '"' + attrs;
      };
    };
    body = body.replace(/<table class="t"[\s\S]*?<\/table>/g, function (t) {
      return t.replace(/^<table class="t"/, '<table class="t" border="1" cellspacing="0" cellpadding="3" width="100%" style="border-collapse:collapse;width:100%"')
        .replace(/<td([^>]*)>/g, function (m, a) { return merge('td', CELL)(m, a) + '>'; })
        .replace(/<th([^>]*)>/g, function (m, a) { return merge('th', CELL + 'font-weight:bold;')(m, a) + '>'; });
    });
    body = body.replace(/<p class="b"([^>]*)>/g, function (m, a) { return merge('p', 'margin:6pt 0 0 0;text-indent:1cm;text-align:justify;font-family:\'Times New Roman\';font-size:13pt;')(m, a) + '>'; });
    body = body.replace(/<p(?![^>]*class="b")([^>]*)>/g, function (m, a) { return merge('p', 'margin:0;font-family:\'Times New Roman\';font-size:13pt;')(m, a) + '>'; });
    return body;
  }

  /* Bản Word (.doc) – Times New Roman 13, lề trên/dưới 20mm, trái 30mm, phải 15mm */
  function wordDoc(title, body, landscape) {
    var size = landscape ? 'size:841.9pt 595.3pt;mso-page-orientation:landscape;' : 'size:595.3pt 841.9pt;';
    var pg = '@page{' + size.replace('mso-page-orientation:landscape;', '') + 'margin:20mm 15mm 20mm 30mm}';
    return '﻿<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"><title>' + esc(title) + '</title>' +
      '<style>' + pg + '@page WordSection1{' + size + 'margin:20mm 15mm 20mm 30mm;}div.WordSection1{page:WordSection1;}' + WORD_CSS + '</style></head>' +
      '<body><div class="WordSection1">' + wordify(body) + '</div></body></html>';
  }

  /* In ra PDF: chỉ in văn bản được chọn */
  function printDoc(body) {
    var root = document.getElementById('print-root');
    if (!root) { root = document.createElement('div'); root.id = 'print-root'; document.body.appendChild(root); }
    root.innerHTML = '<div class="doc">' + body + '</div>';
    document.body.classList.add('printing');
    var done = function () { document.body.classList.remove('printing'); window.removeEventListener('afterprint', done); };
    window.addEventListener('afterprint', done);
    setTimeout(function () { try { window.print(); } catch (e) {} setTimeout(done, 1500); }, 60);
  }

  /* Tải file trực tiếp (không mở hộp thoại in) */
  function slug(s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').replace(/[^A-Za-z0-9 _.-]+/g, ' ').replace(/\s+/g, ' ').trim(); }
  function saveBlob(blob, name) {
    var a = document.createElement('a'), url = URL.createObjectURL(blob);
    a.href = url; a.download = name; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 2000);
  }
  function downloadWord(title, body, file) { saveBlob(new Blob([wordDoc(title, body, false)], { type: 'application/msword' }), slug(file) + '.doc'); }
  var libP = null;
  function loadPdfLib() {
    if (window.html2pdf) return Promise.resolve(window.html2pdf);
    if (!libP) libP = new Promise(function (res, rej) {
      var s = document.createElement('script'); s.src = 'assets/vendor/html2pdf.bundle.min.js';
      s.onload = function () { window.html2pdf ? res(window.html2pdf) : rej(new Error('pdf')); }; s.onerror = function () { libP = null; rej(new Error('pdf')); };
      document.head.appendChild(s);
    });
    return libP;
  }
  function downloadPdf(body, file) {
    var holder = document.createElement('div');
    holder.setAttribute('style', 'position:fixed;left:0;top:0;z-index:-1000;width:165mm;background:#fff;pointer-events:none');
    holder.innerHTML = '<div class="doc" style="width:165mm;background:#fff">' + body + '</div>';
    document.body.appendChild(holder);
    var fontsReady = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    return Promise.all([loadPdfLib(), fontsReady]).then(function (r) {
      return r[0]().set({
        margin: [20, 15, 20, 30], filename: slug(file) + '.pdf',
        image: { type: 'jpeg', quality: 0.95 }, html2canvas: { scale: 2.5, backgroundColor: '#ffffff', useCORS: true, scrollY: 0 },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }, pagebreak: { mode: ['css', 'legacy'], avoid: ['tr', 'p'] }
      }).from(holder.firstChild).toPdf().get('pdf').then(function (pdf) {
        var n = pdf.internal.getNumberOfPages();
        for (var i = 2; i <= n; i++) { pdf.setPage(i); pdf.setFont('times', 'normal'); pdf.setFontSize(13); pdf.setTextColor(0); pdf.text(String(i), 105, 12, { align: 'center' }); }
      }).save();
    }).then(function () { holder.remove(); }, function (e) { holder.remove(); printDoc(body); });
  }

  /* Đọc và nén file tải lên */
  var MAX_FILE = 10 * 1024 * 1024;
  function toB64(buf) { var b = new Uint8Array(buf), s = '', n = 0x8000; for (var i = 0; i < b.length; i += n) s += String.fromCharCode.apply(null, b.subarray(i, i + n)); return btoa(s); }
  function shrinkImage(file) {
    return new Promise(function (res) {
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        var max = 1800, k = Math.min(1, max / Math.max(img.width, img.height));
        var c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
        c.toBlob(function (b) { res(b && b.size < file.size ? b : file); }, 'image/jpeg', 0.85);
      };
      img.onerror = function () { URL.revokeObjectURL(url); res(file); };
      img.src = url;
    });
  }
  function readFile(file, tag) {
    var isImg = /^image\/(jpeg|png|webp)$/.test(file.type);
    return (isImg ? shrinkImage(file) : Promise.resolve(file)).then(function (blob) {
      if (blob.size > MAX_FILE) throw new Error('Tệp "' + file.name + '" lớn hơn 10 MB. Vui lòng chụp lại hoặc nén tệp.');
      return blob.arrayBuffer().then(function (buf) {
        var name = isImg && blob !== file ? file.name.replace(/\.[^.]+$/, '') + '.jpg' : file.name;
        return { tag: tag || '', name: name, mimeType: blob.type || file.type || 'application/octet-stream', data: toB64(buf) };
      });
    });
  }
  function readFiles(groups) { // groups: [{tag, files:[File]}]
    var jobs = [];
    groups.forEach(function (g) { (g.files || []).forEach(function (f) { jobs.push(readFile(f, g.tag)); }); });
    return Promise.all(jobs);
  }

  /* Gửi hồ sơ tới Google Apps Script */
  function submit(payload) {
    if (!C.SCRIPT_URL || C.SCRIPT_URL.indexOf('PASTE_') === 0) return Promise.reject(new Error('Cổng chưa được kết nối nơi nhận hồ sơ (thiếu SCRIPT_URL trong assets/config.js).'));
    return fetch(C.SCRIPT_URL, { method: 'POST', body: JSON.stringify(payload), redirect: 'follow' })
      .then(function (r) { return r.json(); })
      .then(function (j) { if (!j || !j.ok) throw new Error((j && j.error) || 'Máy chủ không phản hồi.'); return j; });
  }

  /* ---------- Trợ giúp dựng form ---------- */
  var star = function (req) { return req ? ' <span class="r" aria-hidden="true">*</span>' : ''; };
  function fld(label, key, val, o) {
    o = o || {};
    var attrs = ' data-f="' + key + '"' + (o.req ? ' required' : '') + (o.ph ? ' placeholder="' + esc(o.ph) + '"' : '') + (o.im ? ' inputmode="' + o.im + '"' : '') +
      (o.pattern ? ' pattern="' + o.pattern + '" title="' + esc(o.title || '') + '"' : '') + (o.max ? ' maxlength="' + o.max + '"' : '') + (o.dis ? ' disabled' : '') + (o.fmt ? ' data-fmt="' + o.fmt + '"' : '') + (o.rr ? ' data-rr="1"' : '');
    var ctl;
    if (o.opts) ctl = '<select' + attrs + '>' + o.opts.map(function (p) { return '<option value="' + esc(p[0]) + '"' + (String(val) === String(p[0]) ? ' selected' : '') + '>' + esc(p[1]) + '</option>'; }).join('') + '</select>';
    else ctl = '<input type="' + (o.type || 'text') + '"' + attrs + ' value="' + esc(val) + '"' + (o.type === 'date' ? ' max="' + new Date().toISOString().slice(0, 10) + '"' : '') + '>';
    return '<label class="f"><span>' + label + star(o.req) + '</span>' + ctl + (o.help ? '<small class="hint">' + o.help + '</small>' : '') + '</label>';
  }
  function box(title, inner, style) { return '<div class="box"' + (style ? ' style="' + style + '"' : '') + '>' + (title ? '<h2>' + title + '</h2>' : '') + '<div class="grid">' + inner + '</div></div>'; }
  function check(key, checked, html, req) { return '<label class="ck"><input type="checkbox" data-c="' + key + '"' + (checked ? ' checked' : '') + (req ? ' required' : '') + '><span>' + html + star(req) + '</span></label>'; }
  function fileField(label, key, files, req) {
    var list = files && files.length ? '<ul class="files">' + files.map(function (f, k) { return '<li>' + esc(f.name) + ' <button type="button" class="lnk" data-act="rmfile" data-key="' + key + '" data-k="' + k + '">Xóa</button></li>'; }).join('') + '</ul>' : '';
    return '<div class="f filebox"><span>' + label + star(req) + '</span><input type="file" multiple accept="image/*,application/pdf" data-file="' + key + '"' + (req ? ' data-req="1"' : '') + ' data-has="' + (files && files.length ? '1' : '') + '">' + list +
      '<small>Ảnh chụp (JPG, PNG) hoặc PDF, tối đa 10 MB mỗi tệp.</small></div>';
  }
  function stepsNav(labels, i) {
    return labels.map(function (l, j) {
      return '<button type="button" class="st' + (j === i ? ' on' : '') + '" data-act="go" data-j="' + j + '"' + (j < i ? '' : ' tabindex="-1"') + '><span class="dot ' + (i > j ? 'ok' : j === i ? 'cur' : '') + '">' + (i > j ? '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>' : j + 1) + '</span><span>' + l + '</span></button>';
    }).join('');
  }
  /* Kiểm tra trường bắt buộc trong vùng main */
  function validate(root) {
    var bad = Array.prototype.slice.call(root.querySelectorAll('input,select')).filter(function (x) {
      if (x.disabled) return false;
      if (x.type === 'file') return x.getAttribute('data-req') && !x.getAttribute('data-has');
      if (x.required && (x.type === 'checkbox' ? !x.checked : !String(x.value || '').trim())) return true;
      if (x.type === 'email' && x.value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x.value)) return true;
      return !!(x.validity && x.validity.patternMismatch);
    });
    root.querySelectorAll('.bad').forEach(function (x) { x.classList.remove('bad'); });
    bad.forEach(function (x) { x.classList.add('bad'); });
    if (bad[0]) { bad[0].focus(); bad[0].scrollIntoView({ block: 'center', behavior: 'smooth' }); }
    return !bad.length;
  }

  try { var st = document.createElement('style'); st.textContent = DOC_CSS; document.head.appendChild(st); } catch (e) {}

  return { C: C, esc: esc, today: today, dmy: dmy, mmyy: mmyy, uqBody: uqBody, bkBody: bkBody, sheet: sheet, fitPapers: fitPapers, slug: slug, downloadPdf: downloadPdf, downloadWord: downloadWord, wordDoc: wordDoc, printDoc: printDoc,
    readFiles: readFiles, submit: submit, fld: fld, box: box, check: check, fileField: fileField, stepsNav: stepsNav, validate: validate, DOC_CSS: DOC_CSS };
})();
